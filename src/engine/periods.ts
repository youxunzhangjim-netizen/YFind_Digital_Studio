import {z} from 'zod';
import type {Company} from './research';
import {filingLink} from './radarPulse';
import {accounts} from './evidence';
import annualSnapshot from './europeAnnual.2026-12.json';

// These are reviewed comparative columns from issuer PDFs, separate from live ESEF observations.
const issuerOrigins: Record<string,string>={
  'MRK.DE':'www.reports.emdgroup.com','BAYN.DE':'reports.bayer.com',
  'UCB.BR':'www.ucb.com','IPN.PA':'www.ipsen.com','SOBI.ST':'www.sobi.com'
};
const annualData=z.object({
  end:z.iso.date(),previousEnd:z.iso.date(),asOf:z.iso.date(),
  reports:z.array(z.object({
    ticker:z.string(),link:z.url(),sha256:z.string().regex(/^[a-f0-9]{64}$/),
    unit:z.enum(['EUR','SEK']),line:z.enum(['Net sales','Revenue','Total revenue']),current:z.int().nonnegative(),previous:z.int().nonnegative()
  }).refine(r=>/^https:\/\/[a-z.]+\/[\w./-]+\.pdf#page=[1-9]\d*$/.test(r.link)&&
    !r.link.includes('..')&&new URL(r.link).host===issuerOrigins[r.ticker]&&r.unit===(r.ticker==='SOBI.ST'?'SEK':'EUR'))),
  comparisonPrecision:z.array(z.object({
    ticker:z.string(),period:z.iso.date(),presentedIn:z.iso.date(),decimals:z.int().min(-6).max(0)
  }))
}).refine(a=>a.asOf>=a.end && a.previousEnd===String(Number(a.end.slice(0,4))-1)+a.end.slice(4) &&
  new Set(a.reports.map(r=>r.ticker)).size===a.reports.length).parse(annualSnapshot);


const safeOrigins={
  OpenDART:/^https:\/\/dart\.fss\.or\.kr\/dsaf001\/main\.do\?rcpNo=\d{14}$/,
  EDINET:/^https:\/\/disclosure2dl\.edinet-fsa\.go\.jp\/searchdocument\/pdf\/S[A-Z0-9]{7}\.pdf$/,
  ESEF:/^https:\/\/filings\.xbrl\.org\/[A-Z0-9]{20}\/[\w./-]+\.json$/
};
const observation=z.object({
  ticker:z.string().regex(/^[A-Z0-9.]{1,14}$/),end:z.iso.date(),filed:z.iso.date(),
  currency:z.enum(['JPY','KRW','EUR','SEK','DKK']),basis:z.enum(['IFRS','Japan GAAP','K-IFRS OFS','K-IFRS CFS']),
  sales:z.int().nonnegative(),months:z.int().min(3).max(12).multipleOf(3),
  source:z.enum(['EDINET','OpenDART','ESEF']),link:z.string()
}).refine(x=>x.filed>=x.end && safeOrigins[x.source].test(x.link) && !x.link.includes('..') &&
  (x.source==='EDINET'?x.currency==='JPY'&&x.ticker.endsWith('.T')&&[6,12].includes(x.months):
    x.source==='OpenDART'?x.currency==='KRW'&&x.ticker.endsWith('.KS')&&[3,12].includes(x.months):
      x.months===12&&['EUR','SEK','DKK'].includes(x.currency)));
export const supplements=z.object({
  statements:z.object({asOf:z.iso.date(),rows:z.array(observation)}).refine(d=>
    d.rows.every(p=>p.filed<=d.asOf)&&new Set(d.rows.map(p=>p.ticker+p.end+p.months)).size===d.rows.length).optional(),
  accounts:z.object({history:z.array(accounts).optional()}).optional()
});
type Extra=z.infer<typeof supplements>;
export interface PeriodRow {
  end:string; months:number; currency:string; sales:number|null; source:string; basis:string;
  link:string; derived?:boolean; priorSales?:number; date?:string;
}
export function revenueSeries(c:Company,extra:Extra):PeriodRow[]{
  const out:PeriodRow[]=[];
  // Keep each accounting source separate, including the SEC record of a dual listing.
  for(const q of c.reports)if(c.cik){
    out.push({end:q.period,months:q.form==='10-Q'?3:12,currency:q.unit??'USD',
      sales:q.revenue,source:'SEC',basis:q.basis??'unknown',date:q.filed,link:filingLink({...q,cik:c.cik,results:false})});
  }
  const taiwan=[...(extra.accounts?.history??[]).flatMap(p=>p.rows.filter(r=>r.code===c.ticker)),...(c.accounts?[c.accounts]:[])];
  for(const row of taiwan){
    const m=Number(row.end.slice(5,7));
    const previous=taiwan.filter(x=>x.market===row.market&&x.end.slice(0,4)===row.end.slice(0,4)&&Number(x.end.slice(5,7))===m-3);
    const link=row.market==='TWSE'?'https://openapi.twse.com.tw/v1/opendata/t187ap06_L_ci':'https://www.tpex.org.tw/openapi/v1/mopsfin_t187ap06_O_ci';
    const point={end:row.end,date:row.issued,months:m,currency:'TWD',basis:'TW IFRS',source:row.market,
      sales:row.sales===null?null:row.sales*1000,link};
    out.push(point);
    if(previous.length===1&&previous[0].sales!==null&&row.sales!==null&&previous[0].issued<=row.issued){
      out.push({...point,months:3,derived:true,sales:(row.sales-previous[0].sales)*1000,priorSales:previous[0].sales*1000});
    }
  }
  const r=c.local,v=c.review;
  for(const item of extra.statements?.rows??[])if(item.ticker===c.ticker)out.push({...item,date:item.filed});
  if(r||v){
    const source=r?.source??(v!.market==='JP'?'EDINET':v!.market==='KR'?'OpenDART':'Issuer');
    const basis=r?.market==='KR'?'K-IFRS '+(r.scope==='group'?'CFS':'OFS'):r?.basis??(v?.market==='KR'?'K-IFRS CFS':v?.market==='JP'?'IFRS':'issuer '+v?.topLine);
    const curr=r?.latest.end??v!.end,months=r?(r.form==='FY'?12:r.form==='H1'?6:3):v!.months;
    const links=(r??v)!.links;
    const prev=r?.previous.end??String(Number(curr.slice(0,4))-1)+curr.slice(4);
    for(const [i,end] of [curr,prev].entries()){
      const value=r?(i?r.previous:r.latest).sales:(i?v!.previous:v!.latest).revenue;
      const matching=out.find(x=>x.end===end&&x.months===months&&x.source===source);
      if(matching){
        // A comparative column may be rounded more coarsely than the original year's filing.
        // Only accept rounding documented for this specific issuer, filing and fiscal period.
        const precision=source==='ESEF'&&i===1&&r?annualData.comparisonPrecision.find(x=>
          x.ticker===c.ticker&&x.period===end&&x.presentedIn===r.latest.end):undefined;
        const unit=precision?10**(-precision.decimals):1;
        if(value!==null&&matching.sales!==null&&Math.round(matching.sales/unit)*unit!==value)matching.sales=null;
        continue;
      }
      const link=links[i===1&&(v?.market==='KR'||r?.market==='KR')?1:0]??links[0];
      out.push({source,basis,end,months,sales:value,currency:(r??v)!.unit,link});
    }
  }
  const issuer=v?.market==='EU'?annualData.reports.find(a=>a.ticker===c.ticker):undefined;
  if(issuer){
    // Don't splice an interim sales line or a different source into an annual revenue comparison.
    const pair=[[annualData.end,issuer.current],[annualData.previousEnd,issuer.previous]] as const;
    const covered=pair.every(([end,sales])=>out.some(p=>p.source==='ESEF'&&p.end===end&&
      p.months===12&&p.currency===issuer.unit&&p.sales===sales));
    if(!covered)for(const [end,sales] of pair){
      out.push({end,months:12,currency:issuer.unit,sales,source:'Annual report',
        basis:'IFRS · '+issuer.line,link:issuer.link});
    }
  }
  return out.sort((a,b)=>b.end.localeCompare(a.end)||a.months-b.months);
}
export const sameBasis=(a:PeriodRow,b:PeriodRow)=>a.currency===b.currency&&a.basis===b.basis&&a.months===b.months&&
  (a.source===b.source||a.basis==='TW IFRS'&&b.basis==='TW IFRS');
export function annualGrowth(rows:PeriodRow[],a:PeriodRow){
  const prior=rows.filter(b=>{
    const diff=(Date.parse(a.end)-Date.parse(b.end))/86400000;
    return sameBasis(a,b)&&diff>=350&&diff<=380;
  });
  const old=prior[0]?.sales;
  if(prior.length!==1||old==null||old<=0||a.sales===null)return null;
  return (a.sales/old-1)*100;
}
export type ProfileSeries={company:Company;rows:PeriodRow[];market:string};
export function peers(base:ProfileSeries,all:ProfileSeries[],at:PeriodRow){
  if(base.company.archive||at.basis==='unknown'||at.sales===null)return [];
  return all.flatMap(o=>{
    if(o.market!==base.market||o.company.ticker===base.company.ticker||o.company.archive)return [];
    const match=o.rows.filter(p=>p.end===at.end&&sameBasis(at,p));
    if(match.length!==1||match[0].sales===null)return [];
    return [{company:o.company,point:match[0],growth:o.company.review?.revised?null:annualGrowth(o.rows,match[0])}];
  }).sort((a,b)=>b.point.sales!-a.point.sales!);
}
