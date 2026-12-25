import {describe,expect,it} from 'vitest';
import {flowSplit,changes,direction,observations,parseSnapshot,pct,scale,type Snapshot} from './radarTrends';

function fixture() {
  const months=Array.from({length:24},(_,i)=>String(2024+Math.floor(i/12))+"-"+String(1+i%12).padStart(2,'0'));
  const data:Snapshot={kind:'semi',names:{},credit:'source',source:'https://api.census.gov/',version:null,
    hashes:{},fetched:'2026-01-04T00:00:00+00:00',series:{}};
  months.forEach((month,i)=>{data.series[month]={exports:{ALL:100,A:i+1,B:99-i},imports:{ALL:10,A:10},equipmentIn:{ALL:10,A:10},chipsOut:{ALL:10,A:10}}});
  return {months,data};
}
describe('Country snapshots',()=>{
  it('derives like periods from the original units and preserves zero denominators',()=>{
    const {data}=fixture();
    const {months}=parseSnapshot(data,'semi');
    const [world,row]=observations(data,months,'exports');
    const c=changes(row,world,23);
    expect(c.value).toBe(24);expect(c.share).toBe(24);expect(c.yoy).toBe(100);
    expect(c.mom).toBeCloseTo(100/23);expect(c.quarter).toBe(15);
    expect(changes(row,world,11).yoy).toBeNull();
    expect([pct(10,0),pct(null,2),pct(0,10)]).toEqual([null,null,-100]);
    expect(direction([world,row],23)).toEqual({up:1,down:0,flat:0,unknown:0});
  });
  it('keeps gaps in customs values and in rolling totals and indexes',()=>{
    const {months,data}=fixture();
    delete data.series[months[22]].exports.A;
    const [world,row]=observations(data,months,'exports');
    expect(changes(row,world,23).quarter).toBeNull();
    expect(scale([0,12],true)).toEqual([null,null]);
    expect(scale([20,null,30],true)).toEqual([100,null,150]);
    expect(scale([20,null,30],false)).toEqual([20,null,30]);
  });
  it('rejects invalid series and mismatched market scope',()=>{
    const {months,data}=fixture();
    expect(()=>parseSnapshot(data,'bio')).toThrow();
    data.series[months[0]].imports.A=5;
    expect(()=>parseSnapshot(data,'semi')).toThrow();
    delete data.series[months[0]];
    expect(()=>parseSnapshot(data,'semi')).toThrow();
  });
  it('does not add up overlapping site countries or drop observed zero months',()=>{
    const {months,data}=fixture();data.kind="bio";
    for(const m of months)data.series[m]={all:{ALL:3,A:2,B:2},interventional:{ALL:2,A:2,B:1}};
    delete data.series[months[23]].all.B;
    parseSnapshot(data,"bio");
    const [global,a,b]=observations(data,months,"all");
    expect(global.values[0]).toBe(3);
    expect(changes(a,global,23).share).toBeCloseTo(200/3);
    expect(b.values[23]).toBe(0);
  });
});

it("splits trade into distinct partners and a residual without imputing withheld values",()=>{
  const rows=[{id:"ALL",values:[100]},{id:"A",values:[65]},{id:"B",values:[30]},{id:"C",values:[null]}];
  expect(flowSplit(rows,0)).toEqual([{id:"A",value:65,share:0.65},{id:"B",value:30,share:0.3},{id:"REST",value:5,share:0.05}]);
  expect(flowSplit(rows,0,1)[1].value).toBe(35);
  expect(()=>flowSplit(rows.slice(1),0)).toThrow();
});
it("keeps regional aggregates out of country breadth",()=>{
  expect(direction([{id:"EU27",values:[2,3]},{id:"France",values:[2,3]}],1).up).toBe(1);
  const {data}=fixture();data.kind="eu";data.series["2024-01"].imports.A=9;
  expect(parseSnapshot(data,"eu").metrics.length).toBe(4);
  data.series["2024-01"].imports.A=12;expect(()=>parseSnapshot(data,"eu")).toThrow();
});
