import {z} from 'zod';
import snapshot from './regional.2026-12.json';

const period=z.object({end:z.iso.date(),sales:z.int().positive(),cost:z.int().nonnegative(),inventory:z.int().nonnegative().nullable()});
const origins={
  EDINET:/^https:\/\/disclosure2dl\.edinet-fsa\.go\.jp\/searchdocument\/pdf\/S[A-Z0-9]{7}\.pdf$/,
  OpenDART:/^https:\/\/dart\.fss\.or\.kr\/dsaf001\/main\.do\?rcpNo=\d{14}$/,
  ESEF:/^https:\/\/filings\.xbrl\.org\/[A-Z0-9]{20}\/[\w./-]+\.json$/,
  'Annual report':/^https:\/\/www\.(?:infineon|siltronic)\.com\/[\w./-]+\.pdf#page=\d+$/
};
const report=z.object({
  ticker:z.string().regex(/^[A-Z0-9]+\.(T|KS|DE|AS)$/),name:z.string().min(1),
  identifier:z.string().regex(/^[A-Z0-9]{6,20}$/),market:z.enum(['JP','KR','EU']),
  source:z.enum(['EDINET','OpenDART','ESEF','Annual report']),unit:z.enum(['JPY','KRW','EUR']),
  basis:z.enum(['IFRS','Japan GAAP','K-IFRS']),form:z.enum(['Q3','H1','FY']),
  scope:z.enum(['group','separate']),inventoryBasis:z.enum(['total','components','wip-materials']),
  links:z.array(z.string()).min(1).max(2),released:z.iso.date().nullable(),latest:period,previous:period
}).refine(r=>{
  const gap=(Date.parse(r.latest.end)-Date.parse(r.previous.end))/86400000;
  if(gap<350||gap>380||r.released&&r.released<r.latest.end||!r.links.every(s=>origins[r.source].test(s)))return false;
  if(r.market==='JP')return r.source==='EDINET'&&r.ticker.endsWith('.T')&&r.unit==='JPY'&&r.form!=='Q3'&&r.basis!=='K-IFRS'&&r.scope==='group';
  if(r.market==='KR')return r.source==='OpenDART'&&r.ticker.endsWith('.KS')&&r.unit==='KRW'&&r.form==='Q3'&&r.basis==='K-IFRS'&&r.links.length===2;
  return r.unit==='EUR'&&r.form==='FY'&&r.basis==='IFRS'&&r.scope==='group'&&
    (r.source==='ESEF'?r.ticker.endsWith('.AS')&&r.links[0].includes('/'+r.identifier+'/'):
      r.source==='Annual report'&&r.ticker.endsWith('.DE'));
});
export type Regional=z.infer<typeof report>;
export function parseRegional(raw:unknown){
  return z.object({asOf:z.iso.date(),rows:z.array(report).nonempty()}).refine(({asOf,rows})=>
    new Set(rows.map(r=>r.ticker)).size===rows.length && rows.every(r=>(r.released??r.latest.end)<=asOf)
  ).parse(raw);
}
export const regional=parseRegional(snapshot);
export const grossMargin=(p:Regional['latest'])=>100*(p.sales-p.cost)/p.sales;
