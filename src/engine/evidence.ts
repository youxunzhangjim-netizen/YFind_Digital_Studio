import {z} from 'zod';
import snapshot from './bio.2026-12.json';

const amount=z.int().nullable();
const values=z.object({revenue:amount, cash:amount, flow:amount, rd:amount});
const reports:Record<string,readonly [string,string,number]>={
  'UCB.BR':['www.ucb.com','EUR',6], 'ROG.SW':['assets.roche.com','CHF',6],
  'ZEAL.CO':['www.zealandpharma.com','DKK',9], 'IPN.PA':['www.ipsen.com','EUR',6],
  'BAYN.DE':['reports.bayer.com','EUR',9], 'MRK.DE':['www.emdgroup.com','EUR',9],
  'SOBI.ST':['www.sobi.com','SEK',3]
};
const review=z.object({
  name:z.string().min(1),ticker:z.string().regex(/^[A-Z0-9]+\.[A-Z]{1,2}$/),
  identifier:z.string(),market:z.enum(['EU','JP','KR']),topLine:z.enum(['sales','net','revenue']),
  months:z.union([z.literal(3),z.literal(6),z.literal(9)]),
  unit:z.enum(['CHF','EUR','DKK','SEK','JPY','KRW']),
  links:z.array(z.url()).min(1).max(4),end:z.iso.date(),filed:z.iso.date().nullable(),
  revised:z.boolean().optional(), latest:values,previous:values
}).refine(r=>{
  if((r.filed&&r.end>r.filed)||!Object.values(r.latest).some(x=>x!==null))return false;
  if(r.revised&&(r.market!=='KR'||r.previous.cash!==null))return false;
  if(r.market==='JP')return /^\d{4}\.T$/.test(r.ticker)&&/^E\d{5}$/.test(r.identifier)&&r.months===6&&
    r.unit==='JPY'&&r.links.length===1&&/^https:\/\/disclosure2dl\.edinet-fsa\.go\.jp\/searchdocument\/pdf\/S[A-Z0-9]{7}\.pdf$/.test(r.links[0]);
  if(r.market==='KR')return /^\d{6}\.KS$/.test(r.ticker)&&/^\d{8}$/.test(r.identifier)&&r.months===9&&
    r.unit==='KRW'&&r.links.length===2&&r.links.every((s,i)=>
      /^https:\/\/dart\.fss\.or\.kr\/dsaf001\/main\.do\?rcpNo=\d{14}$/.test(s)&&s.split('=')[1].startsWith(String(+r.end.slice(0,4)-i)));
  const p=reports[r.ticker];
  return !!p&&r.unit===p[1]&&r.months===p[2]&&r.links.every(s=>{
    const url=new URL(s);
    return url.protocol==='https:'&&url.host===p[0]&&!url.username&&!url.password;
  });
});
export type Review=z.infer<typeof review>;
export const reviews=z.array(review).refine(rows=>new Set(rows.map(r=>r.ticker)).size===rows.length&&
  rows.every(r=>(r.filed??r.end)<=snapshot.asOf));
export const bioReports=reviews.parse(snapshot.rows);
export const reviewedOn=z.iso.date().parse(snapshot.asOf);

export const accounts=z.object({
  asOf:z.iso.date(),rows:z.array(z.object({
    code:z.string().regex(/^\d{4}$/),market:z.enum(['TWSE','TPEx']),end:z.iso.date(),issued:z.iso.date(),
    sales:amount,gross:amount,operating:amount,net:amount,assets:amount,liabilities:amount,equity:amount
  }).refine(r=>r.end<=r.issued&&/-(03-31|06-30|09-30|12-31)$/.test(r.end)&&
    (r.assets===null||r.equity===null||r.liabilities===null||Math.abs(r.assets-r.equity-r.liabilities)<=1)))
}).refine(a=>new Set(a.rows.map(r=>r.code)).size===a.rows.length&&a.rows.every(r=>r.issued>=a.asOf));
export type Accounts=z.infer<typeof accounts>['rows'][number];

export function operatingMonths(cash:number|null,flow:number|null,months:Review['months']){
  if(cash===null||cash<0||flow===null||flow>=0)return null;
  return cash/(-flow/months);
}
export function compareAmount(a:number|null,b:number|null){
  if(a===null||b===null||b<=0||a<0)return null;
  return 100*(a-b)/b;
}
