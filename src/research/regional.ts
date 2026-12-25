import {el,link,num,t,change} from './edition';
import {regional,grossMargin,type Regional} from '../engine/regional';
import {pct} from '../engine/radarTrends';

export const blockLabel=(r:Regional)=>r.form==='FY'?t('Full year','全年'):r.form==='H1'?t('First half','上半年'):t('Third quarter','第三季');
export function evidence(r:Regional){
  const links=r.links.map((url,i)=>{
    const text=r.source==='Annual report'?t(i?'Balance sheet':'Income statement',i?'資產負債表':'損益表'):
      r.source+' · '+(i?r.previous.end:r.latest.end);
    return link(text+' ↗',url);
  });
  if(r.ticker==='ASM.AS'&&r.latest.end==='2025-12-31'){
    links.unshift(link(t('Issuer report (PDF) ↗','公司年報 (PDF) ↗'),
      'https://www.asm.com/media/3skhiimk/asm-2025-annual-report.pdf'));
  }
  return links;
}

export function regionalPage(r:Regional){
  const box=el('section','','company-block');
  const scope=r.scope==='separate'?t('Separate financial statements','個體財報'):t('Consolidated','合併財報');
  const unit=t(r.unit+' millions','百萬 '+r.unit);
  const headline=el('div','','row-head');
  headline.append(el('h2',t('Financial comparison','財報比較')),el('span',blockLabel(r)+' · '+r.basis+' · '+scope,'quiet'));
  const dates=el('p','','local-dates quiet');
  dates.append(el('span',unit),el('span',t('Period ended ','財期末 ')+r.latest.end));
  if(r.released)dates.append(el('span',t('Filed ','申報 ')+r.released));
  box.append(headline,dates);
  const frame=el('div','','table-scroll'),table=el('table','','metrics');
  const top=table.createTHead().insertRow(),body=table.createTBody();
  for(const header of [t('Measure','項目'),r.latest.end,r.previous.end,t('Change','年變化')])top.append(el('th',header));
  const inventoryLabel=r.inventoryBasis==='wip-materials'?t('Work in process and materials','在製品及原材料'):t('Inventory','存貨');
  const rows=[
    [t('Revenue','營收'),r.latest.sales,r.previous.sales],
    [t('Cost of sales','銷貨成本'),r.latest.cost,r.previous.cost],
    [t('Gross margin','毛利率'),grossMargin(r.latest),grossMargin(r.previous)],
    [inventoryLabel,r.latest.inventory,r.previous.inventory]
  ] as const;
  rows.forEach(([title,a,b],i)=>{
    const format=(v:number|null)=>v===null?'—':i===2?num(v)+'%':num(v/1e6,2);
    const delta=a===null||b===null?'—':i===2?change(a-b,t(' pp',' 個百分點')):change(pct(a,b));
    const label=el('th',title);label.scope='row';label.append(el('small',t('YoY ','年變化 ')+delta,'mobile-diff'));
    body.insertRow().append(label,el('td',format(a)),el('td',format(b)),el('td',delta));
  });
  frame.append(table);frame.tabIndex=0;
  const refs=el('div','','refs');refs.append(...evidence(r));
  const methods=el('details','','methods');
  methods.append(el('summary',t('Sources and calculations','來源與計算方式')),
    el('p',r.source+' · '+r.identifier+' · '+t('Reviewed ','覆核日 ')+regional.asOf),
    el('p',t('Change compares the same fiscal period a year earlier. Gross margin = (revenue − cost of sales) ÷ revenue. Source rounding can affect the last digit.',
    '比較去年相同財期。毛利率 =（營收 − 銷貨成本）÷ 營收。原始報表的四捨五入可能造成尾數差異。')));
  if(r.scope==='separate')methods.append(el('p',t('These figures cover the reporting company alone. Subsidiaries are not consolidated.','僅列發行人個體數字，子公司未合併。')));
  if(r.inventoryBasis==='components')methods.append(el('p',t('Inventory sums merchandise and finished goods, work in process, raw materials and supplies.','存貨加總商品及製成品、在製品、原材料及貯藏品。')));
  if(r.inventoryBasis==='wip-materials')methods.append(el('p',t('Only work in process and raw materials and supplies are summed. No total inventory is inferred.','僅加總在製品與原材料及貯藏品，不推定為存貨總額。')));
  if(r.source==='ESEF')methods.append(el('p',t('Source: XBRL International Open ESEF Filings Repository. The ESEF link opens structured financial data.','來源為 XBRL International 的 ESEF 公開申報庫，ESEF 連結提供結構化資料。')));
  if(r.source==='OpenDART')methods.append(el('p',t('OpenDART · Financial Supervisory Service, Korea. Income figures cover July–September only.','韓國金融監督院 OpenDART。損益表採七月至九月的單季數字。')));
  if(r.source==='EDINET')methods.append(el('p',t('Source: Financial Services Agency of Japan, EDINET. Tables and comparisons prepared by YFind Digital Studio.','資料來源為日本金融廳 EDINET，由又尋數位工作室整理及計算。')));
  box.append(frame,refs,el('p',t('Dated snapshot · reviewed ','資料覆核日 · ')+regional.asOf,'quiet'),methods);
  return box;
}
