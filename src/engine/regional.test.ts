import {it,expect} from 'vitest';
import {regional,parseRegional,grossMargin} from './regional';
import {regionalChanges} from './research';

it('keeps home reporting periods and units, including separate accounts',()=>{
  const find=(ticker:string)=>regional.rows.find(r=>r.ticker===ticker)!;
  expect(regional.rows).toHaveLength(23);
  expect(regional.rows.filter(r=>r.scope==='separate').map(r=>r.ticker)).toEqual(['058470.KS','403870.KS']);
  expect(find('8035.T').latest).toMatchObject({end:'2026-09-30',sales:1667455000000,cost:877352000000});
  expect(find('8035.T').form).toBe('H1');
  expect(find('005930.KS').latest.sales).toBe(195253209000000);
  expect(find('005930.KS').unit).toBe('KRW');
  expect(find('WAF.DE').latest.sales).toBe(1346700000);
  expect(grossMargin(find('IFX.DE').latest)).toBeCloseTo(100*6609/16353,8);
  expect(find('ASM.AS').latest.inventory).toBe(552100000);
  expect(find('6920.T').inventoryBasis).toBe('wip-materials');
});
it('rejects invalid periods, currency, duplicate identities and untrusted links',()=>{
  const row=regional.rows[0];
  for(const invalid of [
    {...row,previous:row.latest},{...row,unit:'EUR'},{...row,links:['https://example.org']},
    {...row,latest:{...row.latest,sales:0}}
  ])expect(()=>parseRegional({...regional,rows:[invalid]})).toThrow();
  expect(()=>parseRegional({...regional,rows:[row,row]})).toThrow();
});
it('does not manufacture release dates or infer filing alerts from undated accounts',()=>{
  const r=regional.rows.find(r=>r.ticker==='005930.KS')!;
  expect(regionalChanges(r,regional.asOf).some(x=>x.rule==='margin')).toBe(true);
  expect(regionalChanges({...r,released:null},regional.asOf)).toEqual([]);
  expect(regionalChanges(r,'2027-07-31')).toEqual([]);
});
