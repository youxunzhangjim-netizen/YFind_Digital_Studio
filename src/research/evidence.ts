import {el,link,num,t,change} from './edition';
import {compareAmount,operatingMonths,reviewedOn,type Accounts,type Review} from '../engine/evidence';

const missing=t('No comparable figure','無可比數據');
export function cell(text:string){
  const node=el('td',text==='—'?'':text);
  if(!node.textContent)node.setAttribute('aria-label',missing);
  return node;
}
export function reviewLinks(r:Review){
  return r.links.map((s,i)=>{
    const page=new URL(s).hash.split('=')[1];
    const text=r.market==='JP'?'EDINET':r.market==='KR'?'OpenDART · '+(+r.end.slice(0,4)-i):
      page?t('Report p. '+page,'財報第 '+page+' 頁'):t('Results release','業績公告');
    return link(text+' ↗',s);
  });
}
export function clinicalAccounts(r:Review){
  const box=el('section','','company-block reviewed');
  const group=el('div','','row-head');
  const span=r.months===9?t('First nine months','前三季累計'):r.months===6?t('First half','上半年'):t('Third quarter','第三季');
  group.append(el('h2',t('Financial comparison','財報比較')),el('span',span+' · '+r.unit+t(' millions',' 百萬'),'quiet'));
  const dates=el('p','','local-dates quiet');
  dates.append(el('span',t('Period ended ','財期末 ')+r.end));
  if(r.filed)dates.append(el('span',t('Filed ','申報日 ')+r.filed));
  dates.append(el('span',t('Reviewed ','覆核日 ')+reviewedOn));
  box.append(group,dates);
  const frame=el('div','','table-scroll'),table=el('table','','metrics');
  const head=table.createTHead().insertRow(),body=table.createTBody();
  const prior=String(+r.end.slice(0,4)-1)+r.end.slice(4);
  for(const label of [t('Measure','項目'),r.end,prior,t('Change','年變化')])head.append(el('th',label));
  const {latest:a,previous:b}=r;
  const sales=r.topLine==='net'?t('Net sales','銷售淨額'):r.topLine==='sales'?t('Sales','銷售額'):t('Revenue','營收');
  function add(label:string,x:number|null,y:number|null,months=false){
    const format=(v:number|null)=>v===null?'':months?num(v):num(v/1e6,2);
    const diff=x===null||y===null?null:months?x-y:compareAmount(x,y);
    const text=diff===null?'':change(diff,months?t(' mo',' 個月'):'%');
    const th=el('th',label);th.scope='row';
    if(text)th.append(el('small',t('YoY ','年變化 ')+text,'mobile-diff'));
    body.insertRow().append(th,cell(format(x)),cell(format(y)),cell(text));
  }
  add(sales,a.revenue,b.revenue);
  add(t('Cash & equivalents','現金及約當現金'),a.cash,b.cash);
  add(t('Operating cash flow','營業現金流'),a.flow,b.flow);
  add(t('R&D expense','研發費用'),a.rd,b.rd);
  if((a.flow!==null&&a.flow<0)||(b.flow!==null&&b.flow<0))add(t('Cash runway (months)','可支應月數'),operatingMonths(a.cash,a.flow,r.months),operatingMonths(b.cash,b.flow,r.months),true);
  frame.append(table);frame.tabIndex=0;
  const refs=el('div','','refs');refs.append(...reviewLinks(r));
  const details=el('details','','methods');
  details.append(el('summary',t('Period and sources','財期與來源')),
    el('p',r.identifier+' · '+(r.market==='JP'?t('Japan FSA · EDINET, consolidated IFRS','日本金融廳 EDINET，合併 IFRS'):
      r.market==='KR'?t('Korean FSS · OpenDART, consolidated K-IFRS','韓國金融監督院 OpenDART，合併 K-IFRS'):
        t('Company interim results','公司公布期中業績'))),
    el('p',t('Cash is the closing balance. R&D is shown as an expense amount. Changes use the prior-year period. A missing value, negative amount or zero base leaves the percentage blank.',
      '現金取期末餘額，研發費用以支出額列示。年變化比較去年同期。資料不足、金額為負或基期為零時不列百分比。')),
    el('p',t('For negative operating cash flow, runway equals closing cash divided by average monthly cash used over the reported period. This historical ratio excludes financing.',
    '僅在營業現金流為負時，以期末現金除以該財期月均營運消耗。此歷史比率不含融資。')));
  box.append(frame,refs);
  if(r.revised)box.append(el('p',t('The company revised prior-year revenue. We use its revised comparison and omit the prior cash balance and cash alerts.','公司重列去年同期營收。此處採重列數，略去前期現金及現金異動警示。')));
  box.append(el('p',t('Blank cells indicate unavailable or incomparable figures.','空白表示資料不足或口徑不同。'),'quiet'),details);
  return box;
}

export function exchangeAccounts(a:Accounts){
  const section=el('section','','company-block tw-accounts');
  const months=Number(a.end.slice(5,7));
  section.append(el('h2',t('Taiwan financial statements','台灣財務報表')),
    el('p',t(months+' months ended '+a.end+' · TWD millions','截至 '+a.end+' 累計 '+months+' 個月 · 新台幣百萬元'),'quiet'));
  const list=el('dl','','account-lines');
  for(const [key,label] of [
    ['sales',t('Revenue','營收')],['gross',t('Gross profit, net','營業毛利淨額')],
    ['operating',t('Operating income','營業利益')],['net',t('Net income','本期淨利')],
    ['assets',t('Total assets','資產總計')],['liabilities',t('Total liabilities','負債總計')],['equity',t('Total equity','權益總計')]
  ] as const){
    const v=a[key],dd=el('dd',v===null?'':num(v/1000,3));
    if(v===null)dd.setAttribute('aria-label',missing);
    list.append(el('dt',label),dd);
  }
  const refs=el('div','','refs');
  for(const [code,label] of [['06',t('Income statement','損益表')],['07',t('Balance sheet','資產負債表')]]){
    refs.append(link(a.market+' · '+label+' ↗',a.market==='TWSE'?'https://openapi.twse.com.tw/v1/opendata/t187ap'+code+'_L_ci':
      'https://www.tpex.org.tw/openapi/v1/mopsfin_t187ap'+code+'_O_ci'));
  }
  section.append(list,refs,el('p',t('Assets, liabilities and equity are period-end balances. Exchange tables update in place. Snapshot ','資產、負債與權益為期末餘額。交易所連結會隨新報表更新。本次出表日 ')+a.issued,'quiet'));
  return section;
}
