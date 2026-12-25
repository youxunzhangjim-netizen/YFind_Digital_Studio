import {z} from 'zod';
import {regional,grossMargin,type Regional} from './regional';
import bioSnapshot from './bio.2026-12.json';
import {accounts,bioReports,operatingMonths,reviewedOn,type Accounts,type Review} from './evidence';
import registry from './watchlist.2026-12.json';
import {type Pulse} from './radarPulse';
import {pct,type Point} from './radarTrends';

export const rules = {
  version:'2026.12', inventorySpread:10, dioDays:15, investmentSpread:20, commitmentGrowth:25,
  grossMarginPoints:3, cashDrop:20, runwayDrop:3, rdGrowth:25, salesChange:10,
  oldFilingDays:120, yearGap:[350,380], quarterGap:[75,105], peerDays:45, minPeers:3, tradeMove:25, minPartnerShare:2
} as const;
const date=z.iso.date(), nullable=z.int().nullable(), number=z.int().optional();
const statement=z.object({
  unit:z.enum(['TWD','EUR','JPY','DKK','GBP']).optional(),basis:z.enum(['ifrs-full','us-gaap']).optional(),
  filed:date, period:date, form:z.enum(['10-Q','10-K','20-F','40-F']),
  accession:z.string().regex(/^\d{10}-\d{2}-\d{6}$/), revenue:nullable, balance:nullable,
  start:date.nullable(), cost:number,costStart:date.optional(),gross:number,grossStart:date.optional(),
  cashFlow:number,cashFlowStart:date.optional(),capex:number,capexStart:date.optional(),
  rd:number,rdStart:date.optional(),purchases:number,tags:z.record(z.string(),z.string())
}).refine(r=>r.filed>=r.period && (r.start===null)===(r.revenue===null) &&
  [r.start,r.rdStart,r.costStart,r.grossStart,r.cashFlowStart,r.capexStart].every(s=>!s||s<=r.period));
const archive=z.array(z.object({
  ticker:z.string().regex(/^[A-Z]+$/),name:z.string().min(1),cik:z.string().regex(/^\d{10}$/),
  exitDate:date,exitId:z.string().regex(/^\d{10}-\d{2}-\d{6}$/),reports:z.array(statement).nonempty()
}).refine(a=>a.exitDate<=reviewedOn&&a.reports.every(r=>r.filed<=a.exitDate))).parse(bioSnapshot.archive);
type Archive=typeof archive[number];
const former=z.record(z.string().regex(/^\d{10}$/),z.object({
  ticker:z.string(),exitDate:date,exitId:z.string().regex(/^\d{10}-\d{2}-\d{6}$/)
})).parse(registry.historicalFilers);
const trialState=z.object({posted:date,status:z.string(),measure:z.string().nullable(),
  completion:z.union([date,z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/)]).nullable()});
const trial=trialState.extend({id:z.string().regex(/^NCT\d{8}$/),first:date,phase:z.string(),
  sponsor:z.string(), ticker:z.string(),previous:trialState.optional()});
const sales=z.object({code:z.string(),month:z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),amount:z.int(),year:nullable});
const regulator=z.object({
  asOf:date,rows:z.array(z.object({ticker:z.string(),holder:z.string().min(1),date,label:z.string().min(1),
    url:z.string().regex(/^https:\/\/(www\.ema\.europa\.eu\/en\/medicines\/human\/|api\.fda\.gov\/drug\/drugsfda\.json\?)[^\s]+$/)}))
}).refine(x=>x.rows.every(r=>r.date<=x.asOf));
export type Decision=z.infer<typeof regulator>['rows'][number]&{source:string};
const feed=z.object({
  accounts:accounts.optional(),ema:regulator.optional(),fda:regulator.optional(),
  sec:z.object({history:z.record(z.string(),z.array(statement))}),
  studies:z.object({asOf:date,rows:z.array(trial)}).optional(),
  tw:z.object({history:z.record(z.string(),z.array(sales)).optional()})
});
export type Report=z.infer<typeof statement>;
export type Study=z.infer<typeof trial>;

type Sale=Pulse['tw']['rows'][number];
type Values=ReturnType<typeof calculate>;
export type Metric=keyof Values;
export interface Company {
  local?:Regional; review?:Review; accounts?:Accounts; archive?:Pick<Archive,'exitDate'|'exitId'>;
  id:string; name:string; decisions:Decision[]; studyDate?:string; symbol:string; ticker:string; cik?:string; reports:Report[]; studies:Study[];
  sale?:Sale; values:Values[]; prior:number; changes:Change[];
}
export type Rule='inventory'|'days'|'capex'|'purchases'|'margin'|'cash'|'runway'|'research'|'turn'|'sales'|'slower'|'delay'|'recruitment'|'endpoint';
export type Change={
  rule:Rule; date:string; metric:Metric|'sale'|'trial'; from:number|string; to:number|string;
  delta:number|null; study?:Study; reference?:string; other?:number;
};
const elapsed=(a:string,b:string)=>(Date.parse(a)-Date.parse(b))/86400000;
const inRange=(days:number,range:readonly [number,number])=>days>=range[0]&&days<=range[1];
const full=(r:Report)=>r.form!=='10-Q';
const positive=(x:number|null)=>x!==null&&x>0;
const growth=(a:number|null,b:number|null)=>positive(b)?pct(a,b):null;

export function comparable(a:Report,b:Report){
  return a.form===b.form&&a.unit===b.unit&&a.basis===b.basis&&
    (a.basis!==undefined||a.form==='10-Q'||a.form==='10-K');
}

export function cashBasis(r:Report,records:Report[],metric:'capex'|'cashFlow'){
  const key=metric==='capex'?'capexStart':'cashFlowStart';
  const start=r[key],amount=r[metric];
  if(!start||amount==null||!r.tags[metric])return null;
  if(inRange(elapsed(r.period,start)+1,full(r)?rules.yearGap:rules.quarterGap))return {amount};
  if(full(r))return null;
  const previous=records.filter(q=>comparable(r,q)&&q[key]===start&&q.filed<=r.filed&&
    q.tags[metric]===r.tags[metric]&&inRange(elapsed(r.period,q.period),rules.quarterGap));
  const base=previous.length===1?previous[0][metric]:null;
  return base==null?null:{amount:amount-base,previous:previous[0]};
}

export function calculate(r:Report,records:Report[],bio:boolean){
  const cashFlow=cashBasis(r,records,'cashFlow')?.amount??null, capex=cashBasis(r,records,'capex')?.amount??null;
  const revenue=r.revenue,balance=r.balance;
  const gross=r.gross!=null&&r.grossStart===r.start?r.gross:
    revenue!=null&&r.cost!=null&&r.costStart===r.start?revenue-r.cost:null;
  const margin=gross!=null&&revenue!=null&&revenue>0?100*gross/revenue:null;
  const useReported=r.cost!==undefined&&r.costStart&&(!r.start||r.costStart===r.start);
  const cost=useReported?r.cost:(revenue!=null&&gross!=null?revenue-gross:null);
  const start=useReported?r.costStart:r.start;
  const days=!bio&&balance!=null&&cost!=null&&cost>0&&start?balance*(elapsed(r.period,start)+1)/cost:null;
  const burn=bio&&cashFlow!=null&&cashFlow<0?-cashFlow/(full(r)?12:3):null;
  return {revenue,balance,margin,days,cashFlow,capex,free:cashFlow!=null&&capex!=null?cashFlow-capex:null,
    purchases:r.purchases??null,rd:r.rd??null,burn,runway:burn&&balance!=null?balance/burn:null};
}

// Display only. No earlier period can become a current signal or a peer observation.
export function visibleStatement(c:Company){
  const index=c.values.findIndex(row=>Object.values(row).some(v=>v!==null));
  const selected=index<0?0:index;
  const offset=yearIndex(c.reports.slice(selected));
  return {selected,previous:offset<0?-1:selected+offset};
}

export function yearIndex(records:Report[]){
  const [r]=records;
  if(!r)return -1;
  const matches=records.filter(q=>comparable(r,q)&&q.filed<=r.filed&&inRange(elapsed(r.period,q.period),rules.yearGap));
  return matches.length===1?records.indexOf(matches[0]):-1;
}

export function changesFor(c:Company,bio:boolean,asOf:string,salesHistory:Record<string,z.infer<typeof sales>[]>) {
  if(c.archive)return [];
  const hits:Change[]=[];
  const [v]=c.values, b=c.values[c.prior], r=c.reports[0];
  if(v&&b&&elapsed(asOf,r.filed)>=0&&elapsed(asOf,r.filed)<=rules.oldFilingDays){
    const sales=growth(v.revenue,b.revenue);
    function add(rule:Rule,metric:Metric,threshold:number,mode:'gap'|'increase'|'decrease'|'absolute'|'fall'|'rise'){
      const to=v[metric],from=b[metric];
      if(to===null||from===null)return;
      const d=['absolute','fall','rise'].includes(mode)?to-from:growth(to,from);
      if(d===null)return;
      const pass=mode==='gap'?sales!==null&&d>0&&d-sales>=threshold:
        mode==='absolute'?Math.abs(d)>=threshold:mode==='fall'||mode==='decrease'?d<=-threshold:d>=threshold;
      if(pass)hits.push({rule,date:r.filed,metric,from,to,delta:d,other:mode==='gap'?sales??undefined:undefined});
    }
    if(bio){
      add('cash','balance',rules.cashDrop,'decrease');
      add('runway','runway',rules.runwayDrop,'fall');
      add('research','rd',rules.rdGrowth,'increase');
    }else{
      add('inventory','balance',rules.inventorySpread,'gap');
      add('days','days',rules.dioDays,'rise');
      add('capex','capex',rules.investmentSpread,'gap');
      add('purchases','purchases',rules.commitmentGrowth,'increase');
      add('margin','margin',rules.grossMarginPoints,'absolute');
    }
  }
  const s=c.sale;
  if(s&&s.last!==null&&s.last>0){
    const delta=growth(s.amount,s.last)!,yoy=growth(s.amount,s.year);
    const flipped=yoy!==null&&delta*yoy<0;
    if(flipped||Math.abs(delta)>=rules.salesChange)hits.push({rule:flipped?'turn':'sales',date:s.issued,
      metric:'sale',from:s.last,to:s.amount,delta,other:yoy??undefined});
    const rates=[0,1,2,3].map(offset=>{
      const stamp=new Date(Date.UTC(+s.month.slice(0,4),+s.month.slice(5)-1-offset,1)).toISOString().slice(0,7);
      const month=offset?salesHistory[stamp]?.find(row=>row.code===s.code&&row.month===stamp):s;
      return month?growth(month.amount,month.year):null;
    });
    if(rates.every((n,i)=>n!==null&&(!i||n>rates[i-1]!)))hits.push({rule:'slower',metric:'sale',
      date:s.issued,from:rates[3]!,to:rates[0]!,delta:rates[0]!-rates[3]!});
  }
  for(const study of c.studies){
    const old=study.previous;
    if(!old||old.posted>=study.posted)continue;
    const base={date:study.posted,study,metric:'trial' as const,delta:null};
    if(old.status!==study.status)hits.push({...base,rule:'recruitment',from:old.status,to:study.status});
    if(old.completion&&study.completion&&old.completion.length===study.completion.length&&study.completion>old.completion)
      hits.push({...base,rule:'delay',from:old.completion,to:study.completion});
    if(old.measure&&study.measure&&old.measure!==study.measure)
      hits.push({...base,rule:'endpoint',from:old.posted,to:study.posted});
  }
  return hits.sort((a,b)=>b.date.localeCompare(a.date));
}

const lists=z.array(z.object({group:z.enum(['US','TW','EU','JP','KR']),target:z.int().positive(),
  published:z.array(z.string().min(1))})).length(5).refine(list=>{
    const ids=list.flatMap(r=>r.published);
    return new Set(ids).size===ids.length && new Set(list.map(r=>r.group)).size===list.length &&
      list.every(r=>r.target>=r.published.length);
  });
export function marketGroups(bio:boolean){
  return lists.parse(bio?registry.bio:registry.semi);
}

export function coverage(data:Pulse,bio:boolean){
  const groups=marketGroups(bio);
  const filings=new Set(Object.values(data.sec.names).map(n=>n.ticker));
  const taiwan=new Set(data.tw.rows.map(r=>r.code));
  const other=bio?[...archive,...bioReports].map(r=>r.ticker).filter(t=>!filings.has(t)):regional.rows.map(r=>r.ticker);
  const active=new Set([...filings,...taiwan,...other]);
  const markets=groups.map(g=>({group:g.group,total:g.target,shown:g.published.filter(x=>active.has(x)).length}));
  return {historical:(bio?archive.length:0)+Object.keys(data.sec.names).filter(cik=>former[cik]).length,filers:filings.size,taiwan:taiwan.size,shared:filings.size+taiwan.size+other.length-active.size,regional:other.length,
    count:active.size,total:groups.reduce((n,g)=>n+g.target,0),markets,
    classified:markets.reduce((n,g)=>n+g.shown,0)===active.size};
}

export function companies(raw:unknown,data:Pulse,bio:boolean){
  const source=feed.parse(raw), all:Company[]=[];
  if(source.accounts?.rows.some(a=>!data.tw.rows.some(r=>r.code===a.code&&r.market===a.market)))
    throw Error('Statement does not match exchange');
  const studies=source.studies?.rows??[];
  const decisions=['ema','fda'].flatMap(id=>(id==='ema'?source.ema:source.fda)?.rows
    .map(row=>({...row,source:id==='ema'?'EMA':'FDA'}))??[]).sort((a,b)=>b.date.localeCompare(a.date));
  if(new Set(studies.map(s=>s.id)).size!==studies.length || studies.some(s=>s.posted>source.studies!.asOf))throw Error('Invalid trial history');
  const build=(id:string,ticker:string,symbol:string,name:string,cik?:string,sale?:Sale,archived?:Archive)=>{
    const reports=(archived?.reports.slice()??(cik?source.sec.history[cik]??[]:[])).sort((a,b)=>b.period.localeCompare(a.period));
    if(reports.some(r=>r.filed>data.sec.asOf)||new Set(reports.map(r=>r.period)).size!==reports.length)
      throw Error('Ambiguous statement periods');
    if(all.some(c=>c.ticker===ticker||c.id===id||cik&&cik===c.cik))throw Error('Duplicate issuer');
    const c:Company={archive:archived,accounts:source.accounts?.rows.find(r=>r.code===ticker),id,ticker,symbol,name,cik,sale,reports,prior:yearIndex(reports),changes:[],
      decisions:decisions.filter(r=>r.ticker===ticker), studyDate:source.studies?.asOf,
      studies:studies.filter(s=>s.ticker===ticker).sort((a,b)=>b.posted.localeCompare(a.posted)),
      values:reports.map(r=>calculate(r,reports,bio))};
    c.changes=changesFor(c,bio,data.sec.asOf,source.tw.history??{});
    all.push(c);return c;
  };
  for(const [cik,n] of Object.entries(data.sec.names)){
    const issuer=build(n.symbol,n.ticker,n.symbol,n.name,cik,data.tw.rows.find(r=>r.code===n.ticker));
    const exit=former[cik];
    if(exit){
      if(exit.ticker!==n.ticker||issuer.reports.some(r=>r.filed>exit.exitDate))throw Error('Review filing status');
      issuer.archive=exit;issuer.changes=[];
    }
  }
  for(const r of data.tw.rows)if(!all.some(c=>c.ticker===r.code))build(r.code,r.code,r.code,r.name,undefined,r);
  if(bio){
    for(const entry of archive)build(entry.ticker,entry.ticker,entry.ticker,entry.name,entry.cik,undefined,entry);
    for(const r of bioReports){
      const c=all.find(o=>o.ticker===r.ticker)??build(r.ticker,r.ticker,r.ticker,r.name);
      c.review=r;
      c.changes.push(...reviewChanges(r,data.sec.asOf));
    }
  }
  if(!bio)for(const local of regional.rows){
    if(all.some(c=>c.ticker===local.ticker))throw Error('Duplicate local issuer');
    build(local.ticker,local.ticker,local.ticker,local.name);
    const c=all[all.length-1];
    c.local=local;
    c.changes=regionalChanges(local,data.sec.asOf);
  }
  return all.sort((a,b)=>a.symbol.localeCompare(b.symbol));
}

// National statements retain their own native units, filing dates and accounting scope.
export function regionalChanges(r:Regional,asOf:string):Change[]{
  const hits:Change[]=[];
  const {latest:a,previous:b,released:date}=r;
  if(!date||date>asOf||elapsed(asOf,date)>rules.oldFilingDays)return hits;
  const sales=growth(a.sales,b.sales),inventory=growth(a.inventory,b.inventory);
  if(r.inventoryBasis!=='wip-materials'&&sales!==null&&inventory!==null&&inventory>0&&inventory-sales>=rules.inventorySpread&&a.inventory!==null&&b.inventory!==null)
    hits.push({date,rule:'inventory',metric:'balance',delta:inventory,other:sales,from:b.inventory,to:a.inventory});
  const from=grossMargin(b),to=grossMargin(a);
  if(Math.abs(to-from)>=rules.grossMarginPoints)
    hits.push({date,rule:'margin',metric:'margin',delta:to-from,from,to});
  return hits;
}

export function reviewChanges(r:Review,asOf:string):Change[]{
  const date=r.filed??'';
  if(!date||date>asOf||r.revised||elapsed(asOf,date)>rules.oldFilingDays)return [];
  const {latest:a,previous:b}=r;
  const hits:Change[]=[];
  function check(rule:'cash'|'research'|'runway',metric:Metric,from:number|null,to:number|null,limit:number){
    if(from===null||to===null)return;
    const delta=rule==='runway'?to-from:growth(to,from);
    if(delta!==null&&(rule==='research'?delta>=limit:delta<=-limit))
      hits.push({rule,metric,from,to,delta,date,reference:'review'});
  }
  check('cash','balance',b.cash,a.cash,rules.cashDrop);
  check('research','rd',b.rd,a.rd,rules.rdGrowth);
  check('runway','runway',operatingMonths(b.cash,b.flow,r.months),operatingMonths(a.cash,a.flow,r.months),rules.runwayDrop);
  return hits;
}

export function tradeChanges(points:Point[],end:number){
  const world=points.find(row=>row.id==='ALL')?.values[end];
  if(!world || end<1)return [];
  return points.flatMap(row=>{
    const v=row.values[end],prev=row.values[end-1];
    if(row.id==='ALL'||v==null||!prev||prev<0||v*100/world<rules.minPartnerShare)return [];
    const move=pct(v,prev)!;
    return Math.abs(move)>=rules.tradeMove?[{id:row.id,move,previous:prev,current:v}]:[];
  }).sort((a,b)=>Math.abs(b.current-b.previous)-Math.abs(a.current-a.previous));
}

export function benchmark(c:Company,all:Company[],metric:Metric){
  const r=c.reports[0];
  if(!r||c.archive)return null;
  const values=all.filter(o=>o.id!==c.id&&!o.archive&&o.reports[0]&&comparable(r,o.reports[0])&&
    Math.abs(elapsed(r.period,o.reports[0].period))<=rules.peerDays)
    .map(o=>o.values[0][metric]).filter((n):n is number=>n!==null).sort((a,b)=>a-b);
  const n=values.length;
  return n<rules.minPeers?null:{n,median:(values[Math.floor((n-1)/2)]+values[Math.floor(n/2)])/2};
}
