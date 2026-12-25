import { z } from "zod";

const amounts = z.record(z.string().min(1), z.number().int().nonnegative().safe().nullable());
const hash = z.string().regex(/^[\da-f]{64}$/);
const snapshot = z.object({
  kind: z.enum(["semi", "bio","eu"]),
  fetched: z.string().datetime({offset:true}),
  version: z.string().nullable(),
  source: z.string().url(),
  credit: z.string().min(1),
  hashes: z.record(z.string(), z.union([hash, z.array(hash).nonempty()])),
  names: z.record(z.string(), z.string()),
  series: z.record(z.string().regex(/^20\d\d-(0[1-9]|1[0-2])$/), z.record(z.string(), amounts)),
});
export type Snapshot = z.infer<typeof snapshot>;
export type Amount = number | null;
export type Point = { id: string, values: Amount[] };
export function parseSnapshot(input: unknown, kind: string) {
  const data = snapshot.parse(input);
  const months = Object.keys(data.series).sort();
  const metrics = data.kind === "bio" ? ["all","interventional"] : ["exports","imports","equipmentIn","chipsOut"];
  if (months.length !== 24 || data.kind !== kind) throw Error("Missing observation window");
  let previous: number | undefined;
  for (const month of months) {
    const [y,m] = month.split("-").map(Number);
    const current = y*12+m;
    if (previous !== undefined && previous+1 !== current) throw Error("Discontinuous periods");
    previous = current;
    for (const metric of metrics) {
      const totals = data.series[month][metric];
      if (!totals?.ALL) throw Error("Missing total");
      const partners = Object.entries(totals).filter(([id])=>id !== "ALL");
      const sumKnown=partners.reduce((sum,[,v])=>v===null ? sum : sum+v,0);
      if ((data.kind === "semi" && sumKnown !== totals.ALL) || (data.kind==="eu" && sumKnown>totals.ALL))
        throw Error("Partner reconciliation failed");
      if (partners.some(([,v])=> v!==null && v>totals.ALL!)) throw Error("Invalid share");
    }
  }
  return { data, months, metrics };
}

export function observations(data: Snapshot, months: string[], metric: string): Point[] {
  const sets = months.map(month=>data.series[month][metric]);
  const ids = new Set(sets.flatMap(row=>Object.keys(row)));
  return Array.from(ids, id=>({id, values:sets.map(row=>Object.hasOwn(row,id) ? row[id] : data.kind==="bio" ? 0 : null)}));
}

export function pct(value: Amount | undefined, base: Amount | undefined): Amount {
  return value == null || base == null || base === 0 ? null : (value-base)*100/base;
}
function sum3(values: Amount[], i: number): Amount {
  if (i<2 || i>=values.length) return null;
  const group=values.slice(i-2,i+1);
  if (group.includes(null)) return null;
  return group.reduce<number>((total,v)=>total+Number(v),0);
}
export function changes(row: Point, world: Point, i: number) {
  const v=row.values, value=v[i];
  return {value, mom:pct(value,v[i-1]), yoy:pct(value,v[i-12]),
    quarter:pct(sum3(v,i),sum3(v,i-3)), share:value==null || !world.values[i] ? null : value*100/world.values[i]!};
}
export function scale(values: Amount[], indexed: boolean): Amount[] {
  if (!indexed) return values;
  const base = values[0];
  return values.map(v=>!base || v==null ? null : 100*v/base);
}
export function direction(rows: Point[], i: number) {
  let up=0,down=0,flat=0,unknown=0;
  for (const {id,values} of rows) {
    if (id==="ALL" || id==="EU27") continue;
    const v=values[i], p=values[i-1];
    if(v==null || p==null || (v===0 && p===0)) unknown++;
    else if(v>p) up++;
    else if(v<p) down++;
    else flat++;
  }
  return {up,down,flat,unknown};
}

// The residual includes unnamed partners in the official aggregate. It is not
// an estimate of a suppressed country, or a sum of the opposite direction.
export function flowSplit(rows:Point[],i:number,limit=5) {
  const total=rows.find(r=>r.id==="ALL")?.values[i];
  if(!total || !Number.isInteger(limit) || limit<1)throw Error("Missing control total");
  const amounts=rows.flatMap(({id,values})=>{
    const value=values[i];
    return id==="ALL" || id==="EU27" || value==null || value<=0 ? [] : [{id,value}];
  }).sort((a,b)=>b.value-a.value || a.id.localeCompare(b.id));
  const lead=amounts.slice(0,limit);
  const remainder=total-lead.reduce((s,p)=>s+p.value,0);
  if(remainder<0 || !lead.length) throw Error("Invalid trade distribution");
  if(remainder>0)lead.push({id:"REST",value:remainder});
  return lead.map(x=>({...x,share:x.value/total}));
}
