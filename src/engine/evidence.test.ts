import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {accounts,bioReports,compareAmount,operatingMonths,reviews} from './evidence';
import {benchmark,visibleStatement,companies,comparable,coverage,reviewChanges,yearIndex} from './research';
import {parsePulse} from './radarPulse';

function sample(bio:boolean){
  const file=readFileSync('public/research/'+(bio?'bio':'semi')+'-pulse.js','utf8').trim();
  const raw=JSON.parse(file.slice(file.indexOf('=')+1,-1));
  const data=parsePulse(raw,bio);
  return {data,raw,all:companies(raw,data,bio)};
}
it('validates the coverage of both directories against individual evidence',()=>{
  for(const bio of [true,false]){
    const {all,data}=sample(bio);
    expect(all).toHaveLength(100);
    expect(new Set(all.map(c=>c.ticker)).size).toBe(100);
    const count=coverage(data,bio);
    expect(count.markets.every(m=>m.shown===m.total)).toBe(true);
    expect(all.filter(c=>c.archive)).toHaveLength(bio?7:1);
    expect(all.filter(c=>c.accounts)).toHaveLength(bio?7:35);
    for(const c of all){
      expect(Boolean(c.local||c.review||c.accounts||c.values.some(r=>Object.values(r).some(x=>x!==null))),c.symbol).toBe(true);
      if(c.archive){
        expect(benchmark(c,all,'balance')).toBeNull();
        expect(c.changes).toEqual([]);
      }
    }
  }
});
it('preserves true zeros, missing comparators and incomparable signs',()=>{
  expect(compareAmount(null,40)).toBeNull();
  expect(compareAmount(0,40)).toBe(-100);
  expect(compareAmount(10,0)).toBeNull();
  expect(compareAmount(-1,12)).toBeNull();
  expect(operatingMonths(300,-90,9)).toBe(30);
  expect(operatingMonths(null,-90,9)).toBeNull();
  expect(operatingMonths(0,-90,9)).toBe(0);
  expect(operatingMonths(50,0,6)).toBeNull();
  expect(operatingMonths(60,10,3)).toBeNull();
});
it('validates reviewed periods, currencies and original sources',()=>{
  const r=bioReports.find(x=>x.ticker==='207940.KS')!;
  expect(r.previous.revenue).toBe(3271265917174);
  expect(r.previous.cash).toBeNull();
  expect(reviewChanges(r,'2026-12-25')).toEqual([]);
  expect(bioReports.find(x=>x.ticker==='SOBI.ST')!.latest.cash).toBeNull();
  expect(bioReports.find(x=>x.ticker==='4523.T')!.latest.revenue).toBe(469961000000);
  for(const row of [{...r,unit:'EUR'},{...r,filed:'2024-03-02'},{...r,links:['javascript:bad']},
    {...r,previous:{...r.previous,cash:0}}])expect(()=>reviews.parse([row])).toThrow();
  expect(()=>reviews.parse([r,r])).toThrow();
  const kr={...r,revised:false,previous:{...r.previous,cash:100},latest:{...r.latest,cash:70}};
  expect(reviewChanges(kr,'2026-12-25').some(c=>c.rule==='cash')).toBe(true);
  expect(reviewChanges(kr,'2027-06-01')).toEqual([]);
  expect(reviewChanges({...kr,filed:null},'2026-12-25')).toEqual([]);
});
it('rejects duplicate, inconsistent or unbalanced Taiwan filings',()=>{
  const {raw,data}=sample(false);
  const a=raw.accounts.rows[0];
  expect(()=>accounts.parse({...raw.accounts,rows:[a,a]})).toThrow();
  expect(()=>accounts.parse({...raw.accounts,rows:[{...a,assets:1}]})).toThrow();
  expect(()=>accounts.parse({...raw.accounts,rows:[{...a,end:'2026-09-29'}]})).toThrow();
  a.market=a.market==='TWSE'?'TPEx':'TWSE';
  expect(()=>companies(raw,data,false)).toThrow();
});
it('separates issuer identity, standards and reporting units',()=>{
  const {all}=sample(false);
  const q=all.find(c=>c.symbol==='QRVO')!;
  const empty={...q.reports[0],revenue:null,balance:null,start:null};
  const fixture={...q,reports:[empty,...q.reports],values:[Object.fromEntries(Object.keys(q.values[0]).map(k=>[k,null])) as typeof q.values[number],...q.values]};
  expect(visibleStatement(fixture).selected).toBeGreaterThan(0);
  expect(benchmark(q,all,'revenue')).toBeNull();
  const [a,b]=all.find(c=>c.ticker==='ASML')!.reports;
  expect(a.unit).toBe('EUR');
  expect(comparable(a,b)).toBe(true);
  expect(yearIndex([a,{...b,unit:'GBP'}])).toBe(-1);
  expect(yearIndex([a,{...b,basis:'ifrs-full'}])).toBe(-1);
  const tak=sample(true).all.filter(c=>c.ticker==='4502.T');
  expect(tak).toHaveLength(1);
  expect(tak[0].review?.identifier).toBe('E00919');
});
