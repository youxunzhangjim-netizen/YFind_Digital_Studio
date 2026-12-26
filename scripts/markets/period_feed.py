"""Refresh native-currency revenue from EDINET, OpenDART and ESEF.
Do not mix these snapshots into the manually reviewed metrics.
Provider credentials are accepted through the environment only.
"""
from pathlib import Path
from itertools import groupby
import argparse
import zlib
import esef_io
from datetime import date, timedelta
import os,json,re,sys,time,zipfile,csv,io
import httpx
from pydantic import BaseModel, Field, TypeAdapter,model_validator
from regional import Line,Document,one
from bio_profiles import Period

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[1]
PULSE=ROOT/'public/research'
SCHEMA=ROOT/'src/engine'
def load(p):
    return json.loads(p.read_text(encoding='utf-8-sig'))
def names():
    return [(k,row) for k,file in [('semi','regional'),('bio','bio')] for row in load(SCHEMA/(file+'.2026-12.json'))['rows']]
def credentials():
    return {k:os.environ.get(k,'') for k in ('OPENDART_API_KEY','EDINET_API_KEY')}

class Point(BaseModel):
    ticker: str = Field(pattern=r'^[A-Z0-9.]{1,14}$')
    end: date
    filed: date
    basis: str
    currency: str
    months: int = Field(ge=3,le=12,multiple_of=3)
    sales: int = Field(ge=0,le=2**53-1,strict=True)
    link: str = Field(pattern=r'^https://')
    source: str

    @model_validator(mode="after")
    def provenance(self):
        sources={
            "OpenDART": (r"https://dart\.fss\.or\.kr/dsaf001/main\.do\?rcpNo=\d{14}", ("KRW",), (3,12)),
            "EDINET": (r"https://disclosure2dl\.edinet-fsa\.go\.jp/searchdocument/pdf/S[A-Z0-9]{7}\.pdf", ("JPY",), (6,12)),
            "ESEF": (r"https://filings\.xbrl\.org/[A-Z0-9]{20}/[A-Za-z0-9_./-]+\.json", ("EUR","DKK","SEK"), (12,)),
        }
        if self.source not in sources:raise ValueError("Unexpected source")
        pattern,currencies,months=sources[self.source]
        if not re.fullmatch(pattern,self.link) or self.currency not in currencies or self.months not in months or self.filed<self.end:
            raise ValueError("Unexpected statement provenance")
        return self

def request(client,url,params,cache=None):
    if cache and cache.exists():return cache.read_bytes()
    time.sleep(.5)
    response=client.get(url,params=params)
    response.raise_for_status()
    if len(response.content)>40_000_000:raise ValueError('Oversize response')
    raw=response.content
    if cache and (raw.startswith(b'PK') or raw.lstrip().startswith(b'{') and json.loads(raw).get('status','000')=='000'):
        cache.parent.mkdir(exist_ok=True,parents=True)
        cache.write_bytes(raw)
    return raw

def cachefile(cache,file):
    return cache/file if cache else None

KR_CODES={3:'11013',6:'11012',9:'11014',12:'11011'}
def korea(client,key,r,year,m,cache=None):
    stock,company=r['ticker'][:6],r['identifier']
    scope='OFS' if r.get('scope')=='separate' else 'CFS'
    def query(all_lines):
        params=dict(crtfc_key=key,corp_code=company,bsns_year=str(year),reprt_code=KR_CODES[m])
        if all_lines:params['fs_div']=scope
        api='fnlttSinglAcntAll' if all_lines else 'fnlttSinglAcnt'
        raw=request(client,'https://opendart.fss.or.kr/api/'+api+'.json',params,
                    cachefile(cache,f'{stock}-{year}-{m}-{api}.json'))
        d=TypeAdapter(dict).validate_json(raw)
        if d.get('status')=='013':return []
        if d.get('status')!='000':raise ValueError('DART response rejected')
        return d['list']
    rows=TypeAdapter(list[Line]).validate_python(query(True))
    if not rows:return None
    if any((x.corp_code,x.bsns_year,x.reprt_code)!=(company,str(year),KR_CODES[m]) for x in rows):
        raise ValueError('Issuer mismatch')
    receipt=one(x.rcept_no for x in rows)
    end=date(year,m,30 if m in (6,9) else 31)
    meta=TypeAdapter(list[Period]).validate_python(query(False))
    times={(a.sj_div,a.thstrm_dt) for a in meta if (a.stock_code,a.corp_code,a.rcept_no,a.fs_div)==(stock,company,receipt,scope)}
    stamp=end.strftime('%Y.%m.%d')
    if ('BS',stamp+' 현재') not in times or ('IS',f'{year}.01.01 ~ '+stamp) not in times:raise ValueError('Period mismatch')
    # OpenDART reports a standalone 3-month revenue for interim income statements, including H1.
    sales=one(int(x.thstrm_amount) for x in rows if x.currency=='KRW' and x.sj_div in ('IS','CIS')
              and x.account_id=='ifrs-full_Revenue' and x.thstrm_amount)
    return Point(ticker=r['ticker'],end=end,months=12 if m==12 else 3,filed=date.fromisoformat(receipt[:8]),
                 sales=sales,currency='KRW',basis='K-IFRS '+scope,source='OpenDART',
                 link='https://dart.fss.or.kr/dsaf001/main.do?rcpNo='+receipt)

JP='https://api.edinet-fsa.go.jp/api/v2/'
def read_jp(raw,doc_id,targets):
    if not re.fullmatch(r'S[A-Z0-9]{7}',doc_id):raise ValueError('Unexpected document')
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        item=one(x for x in archive.namelist() if Path(x).name.startswith('jpcrp') and x.endswith('.csv'))
        if archive.getinfo(item).file_size>32_000_000:raise ValueError('Oversize EDINET CSV')
        rows=list(csv.reader(io.StringIO(archive.read(item).decode('utf-16')),delimiter='\t'))
    if any(len(row)!=9 for row in rows):raise ValueError('Invalid EDINET layout')
    def get(tag):
        return one(x[-1] for x in rows if x[0]==tag)
    def dei(name):
        return get('jpdei_cor:'+name+'DEI')
    ticker=dei('SecurityCode')[:4]+'.T'
    if ticker not in targets:return None
    if (dei('SecurityCode'),dei('EDINETCode'),dei('WhetherConsolidatedFinancialStatementsArePrepared'))!=(ticker[:4]+'0',targets[ticker],'true'):
        raise ValueError('EDINET identity mismatch')
    basis=dei('AccountingStandards')
    if basis not in ('Japan GAAP','IFRS'):raise ValueError('Unexpected GAAP')
    filed=date.fromisoformat(get('jpcrp_cor:FilingDateCoverPage'))
    months={'半期報告書':6,'有価証券報告書':12}[get('jpcrp_cor:DocumentTitleCoverPage')]
    end=date.fromisoformat(dei('CurrentPeriodEndDate'))
    start=date.fromisoformat(dei('CurrentFiscalYearStartDate'))
    if not 29*months<=(end-start).days+1<=32*months:raise ValueError('Unexpected period')
    tags={'jppfs_cor:NetSales','jpigp_cor:RevenueIFRS','jpigp_cor:NetSalesIFRS',
          'jpcrp_cor:RevenueIFRSSummaryOfBusinessResults','jpcrp_cor:NetSalesSummaryOfBusinessResults'}
    period='CurrentYearDuration' if months==12 else ('CurrentQuarterDuration' if end.isoformat()=='2025-06-30' and not any(x[2]=='InterimDuration' and x[0] in tags for x in rows) else 'InterimDuration')
    sales=one(int(x[-1]) for x in rows if x[0] in tags and x[2]==period and x[6]=='JPY'
              and x[4] in ('連結','その他') and x[-1].strip())
    return Point(ticker=ticker,end=end,months=months,filed=filed,sales=sales,currency='JPY',basis=basis,
                 source='EDINET',link='https://disclosure2dl.edinet-fsa.go.jp/searchdocument/pdf/'+doc_id+'.pdf')

def japan(client,key,targets,today,days,cache=None):
    for i in range(days):
        day=today-timedelta(days=i)
        path=cachefile(cache,'ed-'+str(day)+'.json')
        try:
            raw=request(client,JP+'documents.json',{'date':str(day),'type':2,'Subscription-Key':key},path)
            data=TypeAdapter(dict).validate_json(raw)
            if str(data['metadata']['status'])!='200':raise ValueError('EDINET unavailable')
            for r in data['results']:
                if r.get('edinetCode') not in targets.values() or r.get('docTypeCode') not in ('120','160'):continue
                item=Document.model_validate(r)
                if item.disclosureStatus!='0' or item.withdrawalStatus!='0' or r.get('csvFlag')!='1':continue
                content=request(client,JP+'documents/'+item.docID,{'type':5,'Subscription-Key':key},cachefile(cache,item.docID+'.zip'))
                point=read_jp(content,item.docID,targets)
                if not point or point.filed!=item.submitDateTime.date() or item.edinetCode!=targets[point.ticker]:
                    raise ValueError('EDINET identity mismatch')
                yield point
        except Exception as exc:
            print(f'::warning::EDINET {day} {type(exc).__name__}. Existing records retained.',flush=True)
            if isinstance(exc,httpx.HTTPStatusError) and exc.response.status_code in (401,403,429):break

# Reviewed exchange identifiers. Swiss issuer reports have no ESEF feed here.
EU_LEI={'BAYN.DE':'549300J4U55H3WP1XT59','IPN.PA':'549300M6SGDPB4Z94P11',
        'MRK.DE':'529900OAREIS0MOPTW25','UCB.BR':'2138008J191VLSGY5A09',
        'SOBI.ST':'549300124Y3MQI87PT35','ZEAL.CO':'549300ITBB1ULBL4CZ12'}
# The other nine issuers in the European watchlist close in December.
EU_YEAR_END = {'IFX.DE': '09-30'}


def esef(raw,lei,r,end,link,seen):
    from decimal import Decimal
    data=TypeAdapter(dict).validate_json(raw)
    ns=data['documentInfo']['namespaces']
    if ns.get('scheme')!='http://standards.iso.org/iso/17442' or not ns.get('ifrs-full','').startswith(('https://xbrl.ifrs.org/','http://xbrl.ifrs.org/')):
        raise ValueError('Unknown XBRL namespaces')
    until=end+timedelta(1)
    since=until.replace(year=until.year-1)
    values=set()
    for x in data['facts'].values():
        d=x['dimensions']
        if d.get('concept') not in ('ifrs-full:Revenue','ifrs-full:RevenueFromContractsWithCustomers'):continue
        if d!={'concept':d['concept'],'entity':'scheme:'+lei,'unit':'iso4217:'+r['unit'],
               'period':f'{since}T00:00:00/{until}T00:00:00'}:continue
        value=Decimal(str(x['value']))
        if not value.is_finite() or value!=value.to_integral_value() or abs(value)>2**53-1:raise ValueError('Invalid XBRL amount')
        values.add(int(value))
    # The repository is checked on the retrieval day. This is not a filing timestamp.
    return Point(ticker=r['ticker'],sales=one(values),months=12,end=end,currency=r['unit'],basis='IFRS',
                 link=link,source='ESEF',filed=seen)

def _read_annual(client, filing, lei, row, day, cache):
    url = filing.url(lei)
    path = filing.location(cache, lei)
    if path.is_file():
        try:
            raw, checked = esef_io.read_cache(path, url, filing.period_end, day)
            return esef(raw, lei, row, filing.period_end, url, checked), 'cache'
        except (OSError, EOFError, zlib.error, ValueError, KeyError, TypeError, ArithmeticError):
            print(f"::warning::{row['ticker']} {filing.period_end} invalid cache, fetching again")
    raw = esef_io.download(client, url)
    point = esef(raw, lei, row, filing.period_end, url, day)
    try:
        esef_io.store(path, url, day, raw)
    except OSError as exc:
        print(f"::warning::ESEF {row['ticker']} cache write failed ({type(exc).__name__})")
    return point, 'download'


def europe(client, r, day, cache=esef_io.DEFAULT_CACHE, status=None):
    ticker = r['ticker']
    lei = EU_LEI.get(ticker, r['identifier'])
    if status is None:
        status = {}
    status.update(download=[], cache=[], skipped=[], latest=None)
    print(f"ESEF {ticker} checking index", flush=True)
    try:
        filings = esef_io.reports(client, lei, day, EU_YEAR_END.get(ticker, '12-31'))
    except esef_io.NoAnnualReports as exc:
        status['skipped'].append(str(exc))
        print(f"ESEF {ticker} {exc}, previous reports retained.", flush=True)
        return
    status['latest'] = filings[0].period_end
    # Validate each revision independently. Never pick arbitrarily between conflicting amounts.
    for end, group in groupby(filings, key=lambda f: f.period_end):
        checked = []
        for filing in group:
            try:
                checked.append(_read_annual(client, filing, lei, r, day, cache))
            except (httpx.HTTPError, ValueError, KeyError, TypeError, ArithmeticError, OverflowError) as exc:
                status['skipped'].append(f"{end} {type(exc).__name__}")
                print(f"::warning::ESEF {ticker} {end} {type(exc).__name__}, keeping prior observations.", flush=True)
        if not checked:
            continue
        if len({p.sales for p, _ in checked}) != 1:
            status['skipped'].append(f"{end} conflict")
            print(f"::warning::ESEF {ticker} {end} conflicting filings, review required.")
            continue
        point, source = checked[0]
        status[source].append(end)
        print(f"ESEF {ticker} {end} {source} verified {point.currency}", flush=True)
        yield point


def summary(results, folder=PULSE):
    previous = {}
    for kind in ('semi', 'bio'):
        content = (folder / (kind+'-pulse.js')).read_text(encoding='utf8')
        data = json.loads(content.strip().removeprefix('window.radarPulse = ').removesuffix(';'))
        for p in TypeAdapter(list[Point]).validate_python(data.get('statements',{}).get('rows',[])):
            if p.source == 'ESEF':
                previous.setdefault(p.ticker, set()).add(p.end)
    # The research page can also show manually checked issuer statements.
    # Never count these as newly retrieved or as a successful ESEF call.
    pdf = {r['ticker']:date.fromisoformat(r['latest']['end']) for _,r in names()
           if r.get('source') == 'Annual report'}
    annual = load(SCHEMA / 'europeAnnual.2026-12.json')
    pdf.update({r['ticker']:date.fromisoformat(annual['end']) for r in annual['reports']})
    lines = ['### European annual reports', '',
             'An empty index means the request succeeded but there were no filings. '
             'Interim statements are excluded. Prior observations are not counted as new.', '',
             '| Company | Latest annual period in index | Downloaded | Rechecked from cache | Previously retained | Reviewed PDF on site | Issues |',
             '|---|---|---|---|---|---|---|']
    def dates(items):
        return ', '.join(map(str,sorted(items,reverse=True))) or '—'
    latest_count = 0
    for ticker, item in results.items():
        checked = set(item['download'] + item['cache'])
        latest_count += item['latest'] in checked
        retained = previous.get(ticker,set()) - checked
        lines.append(f"| {ticker} | {item['latest'] or '—'} | {dates(item['download'])} | "
                     f"{dates(item['cache'])} | {dates(retained)} | "
                     f"{pdf.get(ticker, '—')} | {', '.join(item['skipped']) or '—'} |")
    lines.append(f"\nLatest indexed annual period verified for {latest_count}/{len(results)} companies. "
                 "Cached reports keep their original retrieval dates.")
    print('\n'.join(lines),flush=True)
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"],"a",encoding="utf8") as out:
            out.write('\n'.join(lines)+'\n')
    return latest_count


def collect(client,day,keys,days=14,*,region="all",results=None,cache=esef_io.DEFAULT_CACHE):
    if results is None:results={}
    rows=names()
    if region!='eu' and keys['EDINET_API_KEY']:
        ids={r['ticker']:r['identifier'] for k,r in rows if r['market']=='JP'}
        yield from japan(client,keys['EDINET_API_KEY'],ids,day,days)
    elif region!='eu':print('::warning::EDINET key absent. Last confirmed periods retained.')
    if region!='eu' and not keys['OPENDART_API_KEY']:print('::warning::OpenDART key absent. Last confirmed periods retained.')
    for _,r in rows:
        try:
            if region!='asia' and r['market']=='EU' and r['ticker']!='ROG.SW':
                status=results.setdefault(r['ticker'],{})
                yield from europe(client,r,day,cache,status)
            if region!='eu' and r['market']=='KR' and keys['OPENDART_API_KEY']:
                for y in (day.year,day.year-1):
                    for m in reversed(KR_CODES):
                        if date(y,m,1)+timedelta(days=30)>day:continue
                        point=korea(client,keys['OPENDART_API_KEY'],r,y,m)
                        if point:yield point
        except Exception as exc:
            if r['market']=='EU':results[r['ticker']]['skipped'].append('index '+type(exc).__name__)
            print(f"::warning::{r['ticker']} {type(exc).__name__}, previous reports retained.",flush=True)

def save(points,day,folder=PULSE,*,results=None):
    from daily import publish
    lookup={r['ticker']:k for k,r in names()}
    by_kind={'semi':{},'bio':{}}
    duplicate=set()
    for p in points:
        if not p.end<=p.filed<=day:raise ValueError('Invalid source date')
        key=(p.ticker,p.end,p.months)
        index=by_kind[lookup[p.ticker]]
        if key in index and index[key]!=p:duplicate.add(key)
        index[key]=p
    for kind,index in by_kind.items():
        file=folder/(kind+'-pulse.js')
        bundle=json.loads(file.read_text(encoding='utf8').strip().removeprefix('window.radarPulse = ').removesuffix(';'))
        old=bundle.get('statements',{})
        previous=TypeAdapter(list[Point]).validate_python(old.get('rows',[]))
        retained={(p.ticker,p.end,p.months):p for p in previous}
        for key,p in index.items():
            if key in duplicate or key in retained and retained[key].sales!=p.sales:
                if results is not None and p.ticker in results:
                    status=results[p.ticker]
                    for source in ('download','cache'):
                        if p.end in status[source]:status[source].remove(p.end)
                    status['skipped'].append(f"{p.end} revision")
                print('::warning::Review revised amounts for',p.ticker,p.end)
                continue
            retained.setdefault(key,p)
        rows=[p.model_dump(mode='json') for _,p in sorted(retained.items())]
        if rows and rows!=old.get('rows'):
            publish(file,'statements',{'asOf':str(day),'rows':rows})
        print(kind,len(rows),'records',len({x['ticker'] for x in rows}),'issuers')
    return len(points)

if __name__=='__main__':
    from datetime import datetime,timezone
    today=datetime.now(timezone.utc).date()
    parser=argparse.ArgumentParser()
    parser.add_argument('--region',choices=('all','asia','eu'),default='all')
    parser.add_argument('--cache',type=Path,default=esef_io.DEFAULT_CACHE)
    args=parser.parse_args()
    results={}
    with httpx.Client(timeout=22,limits=httpx.Limits(keepalive_expiry=45),
                      headers={'User-Agent':'YFind Digital Studio youxunzhangjim@gmail.com'}) as client:
        fresh=list(collect(client,today,credentials(),region=args.region,cache=args.cache,results=results))
        save(fresh,today,results=results)
        if results:
            verified=summary(results)
            if verified<len(results):
                print(f'::warning::ESEF latest period incomplete ({verified}/{len(results)}). Check summary.')
            if not verified:
                sys.exit('No latest ESEF reports verified. Previous periods retained.')
        if not fresh:
            sys.exit('No new source responses with eligible financial data. Last verified snapshot retained.')
