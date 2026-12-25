"""Offline, reviewed release. Keep API responses and keys outside the public bundle."""
import csv
import io
import json
import sys
import zipfile
from datetime import date, datetime
from pathlib import Path
from typing import Literal

from pydantic import BaseModel, Field, TypeAdapter
import daily
from regional import Line, one, read

HERE = Path(__file__).resolve().parent
INPUTS = HERE / "bio-inputs.2026-12.json"


class Values(BaseModel):
    revenue: int | None
    cash: int | None
    flow: int | None
    rd: int | None


class European(BaseModel):
    name: str
    unit: Literal["DKK", "EUR", "CHF", "SEK"]
    months: Literal[3, 6, 9]
    topLine: Literal["net", "sales", "revenue"]
    source: str
    pages: list[int]
    latest: Values
    previous: Values


def europe(ticker, item):
    x = European.model_validate(item)
    links = [x.source + "#page=" + str(p) for p in x.pages] or [x.source]
    return dict(ticker=ticker, market="EU", identifier=ticker, links=links,
                end="2026-06-30" if x.months==6 else "2026-09-30", filed=None,
                **x.model_dump(exclude={"source", "pages"}))


def japan(folder, ticker, item):
    doc = item["doc"]
    with zipfile.ZipFile(folder/(doc+".zip")) as archive:
        f = one(s for s in archive.namelist() if Path(s).name.startswith("jpcrp") and s.endswith(".csv"))
        if archive.getinfo(f).file_size>32_000_000:
            raise ValueError("Oversize EDINET document")
        rows = list(csv.reader(io.StringIO(archive.read(f).decode("utf-16")),delimiter="\t"))
    if any(len(r)!=9 for r in rows):
        raise ValueError("Unexpected EDINET layout")

    def dei(k):
        return one(r[-1] for r in rows if r[0]=="jpdei_cor:"+k+"DEI")

    if (dei("EDINETCode"),dei("SecurityCode"),dei("AccountingStandards"),
        dei("WhetherConsolidatedFinancialStatementsArePrepared")) != (item["code"],ticker[:4]+"0","IFRS","true"):
        raise ValueError("EDINET identity or reporting basis mismatch")
    end = date.fromisoformat(dei("CurrentPeriodEndDate"))
    if end.replace(year=end.year-1).isoformat()!=dei("ComparativePeriodEndDate"):
        raise ValueError("Invalid EDINET comparative period")
    filed = one(r[-1] for r in rows if r[0]=="jpcrp_cor:FilingDateCoverPage")
    if one(r[-1] for r in rows if r[0]=="jpcrp_cor:DocumentTitleCoverPage")!="半期報告書":
        raise ValueError("Expected interim statement")

    def period(prefix):
        def pick(tag, context="Duration"):
            amounts = {int(r[-1]) for r in rows if r[0]==tag and r[2]==prefix+context
                       and r[4] in ("その他","連結") and r[6]=="JPY" and r[-1].strip()}
            return one(amounts) if amounts else None

        def summary(tag, context="Duration"):
            return pick("jpcrp_cor:"+tag+"IFRSSummaryOfBusinessResults",context)
        return dict(revenue=summary("Revenue"),cash=summary("CashAndCashEquivalents","Instant"),
                    flow=summary("CashFlowsFromUsedInOperatingActivities"),
                    rd=pick("jpigp_cor:ResearchAndDevelopmentExpenditureRecognizedAsExpenseDuringPeriodIFRS"))

    return dict(ticker=ticker, name=item["name"], market="JP", identifier=item["code"], months=6, unit="JPY",
                links=["https://disclosure2dl.edinet-fsa.go.jp/searchdocument/pdf/"+doc+".pdf"],
                topLine="revenue", filed=filed, end=str(end), latest=period("Interim"),previous=period("Prior1Interim"))


class Dart(Line):
    thstrm_add_amount: str | None = None
    frmtrm_add_amount: str | None = None


class Period(BaseModel):
    corp_code: str
    stock_code: str
    fs_div: str
    sj_div: str
    rcept_no: str
    thstrm_dt: str


def korea(folder,ticker,item):
    links = []
    comparative = {}
    def period(year):
        base = ticker[:6]+"-"+year
        a = read(folder/(base+"-CFS.json"))
        b = read(folder/(base+".period.json"))
        if a["status"]!="000" or b["status"]!="000":
            raise ValueError("Unavailable DART data")
        rows = TypeAdapter(list[Dart]).validate_python(a["list"])
        receipt = one(r.rcept_no for r in rows)
        if any((r.corp_code,r.bsns_year,r.reprt_code)!=(item["corp"],year,"11014") for r in rows):
            raise ValueError("DART company, year or report mismatch")
        meta = TypeAdapter(list[Period]).validate_python(b["list"])
        dates = {(r.sj_div,r.thstrm_dt) for r in meta if r.fs_div=="CFS" and
                 (r.stock_code,r.corp_code,r.rcept_no)==(ticker[:6],item["corp"],receipt)}
        if not {("IS",year+".01.01 ~ "+year+".09.30"),("BS",year+".09.30 현재")} <= dates:
            raise ValueError("DART consolidation or period mismatch")
        links.append("https://dart.fss.or.kr/dsaf001/main.do?rcpNo="+receipt)
        def amount(tag,section):
            # On the income statement thstrm_amount is Q3 alone. CF is already YTD.
            income = section=="income"
            candidates = (r.thstrm_add_amount if income else r.thstrm_amount for r in rows
                          if r.sj_div in (("IS","CIS") if income else (section,))
                          and r.currency=="KRW" and r.account_id=="ifrs-full_"+tag)
            values = {int(v) for v in candidates if v and v.strip() not in ("","-")}
            return one(values) if values else None
        if year=="2026":
            for tag,key in (("Revenue","revenue"),("ResearchAndDevelopmentExpense","rd")):
                options={int(r.frmtrm_add_amount) for r in rows if r.sj_div in ("IS","CIS")
                         and r.currency=="KRW" and r.account_id=="ifrs-full_"+tag and r.frmtrm_add_amount}
                comparative[key]=one(options) if options else None
        return dict(revenue=amount("Revenue","income"),cash=amount("CashAndCashEquivalents","BS"),
                    flow=amount("CashFlowsFromUsedInOperatingActivities","CF"),
                    rd=amount("ResearchAndDevelopmentExpense","income"))
    now, old = period("2026"), period("2025")
    revised = comparative["revenue"] is not None and comparative["revenue"] != old["revenue"]
    # The current filing can re-present last year's revenue on a different perimeter.
    # Keep its comparative column and suppress balance-based signals in that case.
    old.update(comparative)
    if revised:
        old["cash"] = None
    filed = datetime.strptime(links[0].split("=")[1][:8],"%Y%m%d").date()
    return dict(ticker=ticker, name=item["name"], market="KR", identifier=item["corp"], months=9, unit="KRW",
                links=links, revised=revised, topLine="revenue", filed=str(filed), end="2026-09-30", latest=now,previous=old)


def archive(folder,symbol,item,cutoff):
    cik=item["cik"]
    raw=(folder/("sub"+cik+".json")).read_bytes()
    name, records=daily.extract(raw,cik,symbol,cutoff,months=36)
    table=daily.Submission.model_validate_json(raw).filings.recent
    filed,accession=one((day,num) for form,day,num in zip(table.form,table.filingDate,table.accessionNumber)
                        if form=="15-12G" and day<=cutoff)
    facts=daily.Facts.model_validate_json((folder/("facts"+cik+".json")).read_bytes())
    reports=[]
    for r in records:
        if r.form in daily.REPORTS and r.period and r.filed<=filed:
            daily.add_amounts(facts,cik,r,"bio")
            reports.append(daily.financial_history(facts,r))
    if not reports or name.casefold()!=item["name"].casefold():
        raise ValueError("Unverified historical issuer")
    return dict(ticker=symbol,name=item["name"],cik=cik,exitDate=str(filed),exitId=accession,reports=reports)


def build(folder):
    config=read(INPUTS)
    rows=[fn(folder,t,item) for country,fn in (("JP",japan),("KR",korea)) for t,item in config[country].items()]
    rows.extend(europe(t,item) for t,item in config["EU"].items())
    history=[archive(folder,t,item,date.fromisoformat(config["asOf"])) for t,item in config["US"].items()]
    if any(not any(x is not None for x in r["latest"].values()) or
           not r["end"] <= (r["filed"] or config["asOf"]) <= config["asOf"] for r in rows):
        raise ValueError("Empty or future publication")
    return dict(asOf=config["asOf"],rows=rows,archive=history)


if __name__=="__main__":
    result=build(Path(sys.argv[1]))
    (HERE.parents[1]/"src/engine/bio.2026-12.json").write_text(
        json.dumps(result,indent=2,ensure_ascii=False)+"\n",encoding="utf8")
