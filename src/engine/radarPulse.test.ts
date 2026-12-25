import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {parsePulse, periods, comparison, filingDays, filingLink, fiscal, type Filing} from './radarPulse';

function fixture(){
  const row:Filing={cik:'0000000123',filed:'2026-11-12',period:'2026-09-30',start:null,
    form:'10-Q',revenue:null,balance:91,accession:'0000000123-26-123456',results:false};
  const sales={code:'1234',name:'Example',market:'TWSE',issued:'2026-12-11',month:'2026-11',amount:19,last:0,year:10};
  const window={end:'2026-12-02',daily:[2,1],all:{ALL:3},interventional:{ALL:1}};
  return {sec:{asOf:'2026-12-13',names:{'0000000123':{name:'Example',ticker:'EX',symbol:'EX'}},rows:[row]},
    tw:{asOf:sales.issued,rows:[sales]},trials:{asOf:window.end,windows:[window,{...window,end:'2026-11-02'}]}};
}
describe('Public daily evidence',()=>{
  it('uses the filing date and excludes amendments from counts of periodic reports',()=>{
    const {sec}=parsePulse(fixture(),true);
    const row=sec.rows[0];
    expect(periods('2027-01-01')).toEqual(['2027-01','2026-12','2026-11']);
    expect(filingDays(sec,true)[1][11]).toBe(1);
    expect(filingLink(row)).toBe('https://www.sec.gov/Archives/edgar/data/123/000000012326123456/0000000123-26-123456-index.html');
    expect(fiscal({...row,form:'10-Q/A'})).toBe(false);
    expect(fiscal({...row,form:'6-K'})).toBe(false);
  });
  it('compares equal days even after a short month',()=>{
    expect(comparison([5,1,3],[2,2])).toMatchObject({value:9,prior:4,change:50,cutoff:2});
    expect(comparison([2],[0]).change).toBeNull();
  });
  it('rejects duplicated, future or misaligned evidence',()=>{
    const x=fixture();
    x.sec.rows.push(x.sec.rows[0]);expect(()=>parsePulse(x,true)).toThrow();
    const y=fixture();
    y.sec.rows[0].filed='2026-12-20';expect(()=>parsePulse(y,true)).toThrow();
    const z=fixture();
    z.trials.windows[0].daily=[5,2];expect(()=>parsePulse(z,true)).toThrow();
    expect(()=>parsePulse(fixture(),false)).toThrow();
  });
  for(const kind of ['semi','bio'])it('validates packaged '+kind+' feed',()=>{
    const js=readFileSync('public/research/'+kind+'-pulse.js','utf8').trim();
    expect(js.startsWith('window.radarPulse = ')).toBe(true);
    parsePulse(JSON.parse(js.slice(js.indexOf('=')+1,-1)),kind==='bio');
  });
});
