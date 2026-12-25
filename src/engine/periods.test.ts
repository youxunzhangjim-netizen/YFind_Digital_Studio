import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {parsePulse} from './radarPulse';
import {companies,type Company} from './research';
import {annualGrowth,peers,revenueSeries,supplements,type PeriodRow} from './periods';

const base:Company={name:'A',ticker:'2303',id:'A',symbol:'A',reports:[],values:[],changes:[],prior:-1,decisions:[],studies:[]};
const row:PeriodRow={end:'2025-03-31',months:3,currency:'USD',basis:'us-gaap',source:'SEC',link:'',sales:200};
const now={...row,end:'2026-03-31',sales:250};
describe('revenue comparisons',()=>{
  it('requires an unambiguous positive prior year base with matching currency and duration',()=>{
    expect(annualGrowth([now,row],now)).toBe(25);
    for(const list of [[row,row],[{...row,months:12}],[{...row,currency:'JPY'}],[{...row,sales:0}],[{...row,sales:null}]]){
      expect(annualGrowth(list,now)).toBeNull();
    }
  });
  it('derives single quarters only from adjacent cumulative periods',()=>{
    const a={code:'2303',market:'TWSE' as const,issued:'2026-08-01',end:'2026-06-30',sales:100,gross:null,net:null,operating:null,assets:null,liabilities:null,equity:null};
    const company={...base,accounts:{...a,end:'2026-09-30',issued:'2026-12-01',sales:130}};
    expect(revenueSeries(company,{}).map(x=>x.months)).toEqual([9]);
    const series=revenueSeries(company,{accounts:{history:[{asOf:a.issued,rows:[a]}]}});
    expect(series[0]).toMatchObject({sales:30000,months:3,derived:true});
    expect(series[1]).toMatchObject({sales:130000,months:9});
  });
  it('excludes self, historical companies and unmatched periods',()=>{
    const a={company:base,rows:[now],market:'US'},b={...a,company:{...base,ticker:'B'}};
    const other=[{...b,market:'JP'},{...b,rows:[row]},{...b,company:{...b.company,archive:{exitDate:'2026-01-01',exitId:'x'}}}];
    expect(peers(a,[a,b,...other],now).map(p=>p.company.ticker)).toEqual(['B']);
  });
  it('rejects unsafe external evidence',()=>{
    const raw={statements:{asOf:now.end,rows:[{...now,ticker:'123456.KS',filed:now.end,source:'OpenDART',currency:'KRW',basis:'K-IFRS CFS',link:'https://example.com'}]}};
    expect(supplements.safeParse(raw).success).toBe(false);
  });
  for(const bio of [false,true])it('keeps each of 100 '+(bio?'biotech':'semiconductor')+' profiles distinct',()=>{
    const raw=JSON.parse(readFileSync('public/research/'+(bio?'bio':'semi')+'-pulse.js','utf8').split(' = ')[1].trim().slice(0,-1));
    const all=companies(raw,parsePulse(raw,bio),bio),extra=supplements.parse(raw);
    expect(all.length).toBe(100);
    expect(extra.statements?.rows.every(r=>all.some(c=>c.ticker===r.ticker))).toBe(true);
    for(const c of all)expect(revenueSeries(c,extra).every(r=>r.sales===null||Number.isSafeInteger(r.sales))).toBe(true);
  });
});
