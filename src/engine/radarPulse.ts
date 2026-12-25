import {z} from 'zod';
import {pct} from './radarTrends';

const day = z.iso.date();
const month = z.string().regex(/^20\d\d-(0[1-9]|1[0-2])$/);
const amount = z.int().nullable();
const cik = z.string().regex(/^\d{10}$/);
const symbol = z.string().regex(/^[A-Z0-9.]{1,14}$/);
const name = z.string().trim().min(1).max(180);
const counts = z.record(z.string(),z.int().nonnegative());
const postings = z.object({
  end:day, daily:z.array(z.int().nonnegative()).min(1).max(31), all:counts, interventional:counts
}).refine(w => w.daily.length === Number(w.end.slice(-2)) &&
  w.daily.reduce((a,b)=>a+b,0) === w.all.ALL && w.interventional.ALL !== undefined &&
  Object.entries(w.all).every(([,v])=>v<=w.all.ALL) &&
  Object.entries(w.interventional).every(([id,v])=>v<=w.interventional.ALL && v<=(w.all[id]??-1)));
const filing = z.object({
  cik, filed:day, period:day.nullable(), start:day.nullable(), revenue:amount, balance:amount,
  form:z.string().regex(/^(10-Q|10-K|20-F|40-F|8-K|6-K)(\/A)?$/),
  accession:z.string().regex(/^\d{10}-\d{2}-\d{6}$/), results:z.boolean()
});
const company = z.object({name,ticker:symbol,symbol});
const sales = z.object({
  name,code:z.string().regex(/^\d{4}$/),market:z.enum(['TWSE','TPEx']),month,issued:day,
  amount:z.int(),last:amount,year:amount
});
const schema = z.object({
  sec:z.object({asOf:day,names:z.record(cik,company),rows:z.array(filing)}),
  tw:z.object({asOf:day,rows:z.array(sales).min(1)}),
  trials:z.object({asOf:day,windows:z.tuple([postings,postings])}).optional()
});
export type Pulse = z.infer<typeof schema>;
export type Filing = z.infer<typeof filing>;

export function fiscal(f:Filing) {
  return ['10-Q','10-K','20-F','40-F'].includes(f.form);
}
export function periods(end:string) {
  const [y,m]=end.split('-').map(Number);
  return [0,1,2].map(i=>new Date(Date.UTC(y,m-i-1,1)).toISOString().slice(0,7));
}
export function parsePulse(raw:unknown, bio:boolean):Pulse {
  const data=schema.parse(raw);
  const {sec,tw,trials}=data;
  const months=periods(sec.asOf);
  if (Boolean(trials)!==bio || !Object.keys(sec.names).length ||
      sec.rows.some(r=>!sec.names[r.cik] || !months.includes(r.filed.slice(0,7)) ||
        r.filed>sec.asOf || (!fiscal(r)&&(r.revenue!==null||r.balance!==null)) ||
        (r.revenue===null)!==(r.start===null) || (r.start && (!r.period || r.start>r.period))) ||
      new Set(sec.rows.map(r=>r.accession)).size!==sec.rows.length ||
      new Set(tw.rows.map(r=>r.code)).size!==tw.rows.length ||
      tw.rows.some(r=>r.month!==tw.rows[0].month || r.month>=r.issued.slice(0,7) || r.issued<tw.asOf)) {
    throw Error('Inconsistent company evidence');
  }
  if(trials){
    const [now,last]=trials.windows;
    const days=new Date(Date.UTC(+now.end.slice(0,4),+now.end.slice(5,7)-1,0)).getUTCDate();
    if(now.end!==trials.asOf || !last.end.startsWith(periods(now.end)[1]) ||
       last.daily.length!==Math.min(days,now.daily.length)) throw Error('Mismatched study windows');
  }
  return data;
}

export function filingDays(sec:Pulse['sec'],reportsOnly=false) {
  const months=periods(sec.asOf);
  const [year,m,d]=sec.asOf.split('-').map(Number);
  const previousDays=new Date(Date.UTC(year,m-1,0)).getUTCDate();
  return [d,Math.min(d,previousDays)].map((days,i)=>{
    const daily=Array<number>(days).fill(0);
    for(const r of sec.rows){
      const n=Number(r.filed.slice(-2));
      if(r.filed.startsWith(months[i]) && n<=days && (!reportsOnly||fiscal(r)))daily[n-1]++;
    }
    return daily;
  });
}

export function comparison(current:number[],prior:number[]){
  function totals(seq:number[]){
    let n=0;
    return [0,...seq.map(value=>n+=value)];
  }
  const now=totals(current), last=totals(prior);
  const cutoff=Math.min(current.length,prior.length);
  return {now,last,cutoff,value:now.at(-1)!,prior:last[cutoff],change:pct(now[cutoff],last[cutoff])};
}

export function filingLink(f:Filing) {
  const path='https://www.sec.gov/Archives/edgar/data/'+Number(f.cik)+'/'+f.accession.replaceAll('-','');
  return path+'/'+f.accession+'-index.html';
}
