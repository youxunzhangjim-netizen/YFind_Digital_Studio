import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {parsePulse} from './radarPulse';
import {benchmark,calculate,changesFor,companies,coverage,tradeChanges,yearIndex,type Report,type Company,type Study} from './research';

const q:Report={period:'2026-09-30',filed:'2026-11-02',start:'2026-07-01',form:'10-Q',
  accession:'0000000001-26-000001',balance:180,revenue:500,cost:400,costStart:'2026-07-01',
  cashFlow:-90,cashFlowStart:'2026-01-01',capex:65,capexStart:'2026-01-01',tags:{cashFlow:'ops',capex:'equipment'}};
const base:Report={...q,period:'2026-06-30',filed:'2026-08-01',start:'2026-04-01',cashFlow:-30,capex:45};
const last:Report={...q,period:'2025-09-30',filed:'2025-11-01',start:'2025-07-01',
  revenue:450,balance:100,cost:300,costStart:'2025-07-01',cashFlow:-30,cashFlowStart:'2025-07-01'};
const company=(rows:Report[],bio=false):Company=>({id:'X',name:'Example',symbol:'X',ticker:'X',reports:rows,
  values:rows.map(r=>calculate(r,rows,bio)),prior:yearIndex(rows),decisions:[],studies:[],changes:[]});
const now='2026-12-24';

describe('research evidence',()=>{
  it('calculates single-quarter cash flows, margin, inventory days and operating runway',()=>{
    const rows=[q,base];
    expect(calculate(q,rows,false)).toMatchObject({free:-80,capex:20,cashFlow:-60,margin:20,days:41.4,burn:null});
    expect(calculate(q,rows,true)).toMatchObject({days:null,burn:20,runway:9});
    expect(calculate({...q,cashFlow:90},rows,true).runway).toBeNull();
    expect(calculate({...q,form:'10-K',period:'2026-12-31',cashFlow:-120},[],true).runway).toBe(18);
  });
  it('refuses mismatched, ambiguous or absent bases',()=>{
    for(const rows of [[],[base,base],[{...base,tags:{}}],[{...base,filed:'2026-11-03'}],[{...base,cashFlowStart:'2025-12-31'}]]){
      expect(calculate(q,rows,true).cashFlow).toBeNull();
    }
    expect(calculate({...q,costStart:'2026-01-01'},[],false).margin).toBeNull();
    expect(calculate({...q,revenue:0},[],false).margin).toBeNull();
    expect(yearIndex([q,last,last])).toBe(-1);
    expect(yearIndex([q,{...last,form:'10-K'}])).toBe(-1);
  });
  it('compares like periods, ages out signals and enforces the minimum peer count',()=>{
    const c=company([q,base,last]);
    expect(changesFor(c,false,now,{}).map(x=>x.rule)).toEqual(['inventory','margin']);
    expect(changesFor(c,false,'2027-04-01',{})).toEqual([]);
    const others=[50,120,200].map(balance=>({...company([{...q,balance}]),id:String(balance)}));
    expect(benchmark(c,[c,...others],'balance')).toEqual({n:3,median:120});
    expect(benchmark(c,[c,...others.slice(1)],'balance')).toBeNull();
  });
  it('does not describe a first observation or timestamp alone as a clinical change',()=>{
    const c=company([],true);
    const trial:Study={ticker:'X',id:'NCT00000001',first:'2025-04-01',posted:now,status:'COMPLETED',
      sponsor:'Example',phase:'PHASE2',completion:'2026-12',measure:'b'};
    c.studies=[trial];
    expect(changesFor(c,true,now,{})).toEqual([]);
    trial.previous={...trial,posted:'2026-12-01'};
    expect(changesFor(c,true,now,{})).toEqual([]);
    trial.previous={...trial.previous,completion:'2026-11',measure:'a',status:'RECRUITING'};
    expect(changesFor(c,true,now,{}).map(x=>x.rule)).toEqual(['recruitment','delay','endpoint']);
  });
  it('requires four consecutive comparable months to detect three slowdowns',()=>{
    const c=company([]);
    c.sale={name:'Example',code:'1234',market:'TWSE',month:'2026-11',issued:now,last:120,amount:110,year:100};
    const history=Object.fromEntries(['2026-10','2026-09','2026-08'].map((month,i)=>
      [month,[{code:'1234',month,amount:120+10*i,year:100}]]));
    expect(changesFor(c,false,now,history).map(x=>x.rule)).toEqual(['turn','slower']);
    delete history['2026-09'];
    expect(changesFor(c,false,now,history).map(x=>x.rule)).toEqual(['turn']);
  });
  it('ignores tiny trade shares and missing or zero comparisons',()=>{
    const rows=[{id:'ALL',values:[900,1000]},{id:'TW',values:[100,125]},{id:'DE',values:[2,10]},
      {id:'JP',values:[0,200]},{id:'KR',values:[null,50]}];
    expect(tradeChanges(rows,1)).toEqual([{id:'TW',move:25,previous:100,current:125}]);
    expect(tradeChanges(rows,0)).toEqual([]);
  });
  for(const sector of ['semi','bio']){
    it('loads '+sector+' snapshots, rejects unsafe references and malformed dates',()=>{
      const file=readFileSync('public/research/'+sector+'-pulse.js','utf8').trim();
      const raw=JSON.parse(file.slice(file.indexOf('=')+1,-1));
      const data=parsePulse(raw,sector==='bio');
      const load=()=>companies(raw,data,sector==='bio');
      const all=load();
      const totals=coverage(data,sector==='bio');
      expect(totals.classified).toBe(true);
      expect(totals.count).toBe(all.length);
      expect(totals.total).toBe(100);
      expect(totals.shared).toBe(sector==='bio'?0:3);
      expect(totals.filers+totals.taiwan+totals.regional-totals.shared).toBe(all.length);
      if(sector==='semi'){
        expect(totals.count).toBe(100);
        expect(totals.markets.every(g=>g.total===g.shown)).toBe(true);
      }
      expect(all.length).toBeGreaterThan(50);
      expect(new Set(all.map(x=>x.id)).size).toBe(all.length);
      expect(all.some(c=>c.prior>=0)).toBe(true);
      if(sector==='bio'){
        const link=raw.ema.rows[0].url;
        raw.ema.rows[0].url='javascript:example';
        expect(load).toThrow();
        raw.ema.rows[0].url=link;
      }
      raw.sec.history[all.find(c=>c.reports.length)!.cik!][0].period='2026-13-99';
      expect(load).toThrow();
    });
  }
});
