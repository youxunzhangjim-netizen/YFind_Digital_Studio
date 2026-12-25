import {collectPanels,coverageLine,periodPanel} from './periodPanel';
import {area,bio,english,params,t,taiwanNames,el,link,href,num,change,title} from './edition';
import {parsePulse,filingLink,type Pulse} from '../engine/radarPulse';
import {cell,reviewLinks,clinicalAccounts,exchangeAccounts} from './evidence';
import {visibleStatement,comparable,marketGroups,companies,benchmark,cashBasis,rules,type Company,type Change,type Metric,type Report,type Study,type Rule} from '../engine/research';
import {regionalPage,evidence} from './regional';
import {coverageNote,marketLabels} from './coverage';
import {pct} from '../engine/radarTrends';

let panels:ReturnType<typeof collectPanels>=[];
const root=document.querySelector<HTMLElement>('#desk')!;
const brand=bio?'BioDiff':'SemiDiff';
const name=(c:Company)=>english?taiwanNames[c.ticker]??c.name:c.sale?.name??c.name;
const ticker=(c:Company)=>c.symbol===c.ticker?c.symbol:c.symbol+' / '+c.ticker;
const url=(c:Company)=>href('company',c.symbol);
const period=(r:Report)=>r.form==='10-Q'?t('Quarter ended ','季末 '):t('Year ended ','年末 ');
const labels:Record<Metric,string>={
  revenue:t('Revenue','營收'),balance:bio?t('Cash & equivalents','現金及約當現金'):t('Inventory','期末存貨'),
  margin:t('Gross margin','毛利率'),days:t('Days of inventory','庫存天數'),capex:t('Capital spending','資本支出'),
  purchases:t('Purchase obligations','採購義務'),rd:t('R&D expense','研發費用'),cashFlow:t('Operating cash flow','營業現金流'),
  free:t('Free cash flow','自由現金流'),burn:t('Monthly cash use','月均營運消耗'),runway:t('Cash runway','現金可支應月數')
};
const metrics:Metric[]=bio?['revenue','balance','cashFlow','burn','runway','rd','capex','free']:
 ['revenue','balance','days','margin','cashFlow','capex','free','purchases','rd'];
const counts=(n:number)=>num(n,0);
function measure(v:number|null,metric:Metric|'sale',short=false,unit='USD'){
  if(v===null)return '—';
  if(metric==='days'||metric==='runway')return num(v)+ (metric==='days'?t(' days',' 天'):t(' mo',' 月'));
  if(metric==='margin')return num(v)+'%';
  const m=v/(metric==='sale'?1000:1e6);
  return (short?'':metric==='sale'?'NT$':unit==='USD'?'$':unit+' ')+((Math.abs(m)<.01&&m!==0)?(m<0?'>−0.01':'<0.01'):num(m,2))+(short?'':'m');
}
const ruleText:Record<Rule,[string,string,string]>={
  inventory:[t('Inventory outgrew sales','存貨增速超過營收'),t('Inventory grew at least 10 percentage points faster than revenue.','存貨成長且增速至少高於營收 10 個百分點。'),t('Check the inventory breakdown and purchase commitments.','核對原料、在製品與採購義務。')],
  days:[t('Inventory days rose','庫存天數上升'),t('Ending inventory days rose by at least 15 days.','期末庫存天數增加至少 15 天。'),t('Compare unit shipments and write-downs before inferring demand.','查出貨量與存貨跌價損失，再判斷需求。')],
  capex:[t('Capital spending outpaced sales','資本支出增速超過營收'),t('Capital spending grew at least 20 points faster than revenue.','資本支出成長且增速至少高於營收 20 個百分點。'),t('Check the timing of equipment payments.','核對設備款項的支付時間。')],
  purchases:[t('Purchase obligations rose','採購義務上升'),t('Purchase obligations increased at least 25%.','採購義務增加至少 25%。'),t('Review dates and cancellation terms in the notes.','核對到期日與取消條款。')],
  margin:[t('Gross margin shifted','毛利率變動'),t('Gross margin moved at least 3 percentage points.','毛利率變動至少 3 個百分點。'),t('Review product mix, costs and one-off charges.','核對產品組合、成本與一次性費用。')],
  cash:[t('Cash reserves fell','現金餘額下降'),t('Cash and equivalents fell by at least 20%.','現金及約當現金減少至少 20%。'),t('Review investments and financing flows as well as operating expenses.','一併查看投資、融資現金流與營業費用。')],
  runway:[t('Cash runway shortened','現金可支應月數縮短'),t('Estimated cash runway declined by at least 3 months.','估計現金可支應月數減少至少 3 個月。'),t('This assumes unchanged operating cash use. Check financing after period end.','假設營運消耗速度不變。需核對期後募資。')],
  research:[t('R&D spending rose','研發支出增加'),t('R&D expense increased by at least 25%.','研發費用增加至少 25%。'),t('Check milestone payments and licensing expenses.','核對里程碑付款與授權費用。')],
  sales:[t('Monthly sales moved','月營收變動'),t('Monthly sales changed at least 10%.','月營收變動至少 10%。'),t('Check last year’s seasonal pattern.','核對去年同期季節性。')],
  turn:[t('Monthly and annual sales diverged','月增與年增方向相反'),t('Month-on-month and year-on-year changes have opposite signs.','月增與年增方向相反。'),t('Check shipment timing and the comparison base.','查出貨時點與比較基期。')],
  slower:[t('Sales growth slowed','營收增速放緩'),t('Annual growth slowed for three successive months.','年增率連續三個月下滑。'),t('Check whether prior-year sales were unusually high.','核對去年基期是否偏高。')],
  delay:[t('Primary completion moved later','主要完成日延後'),t('The registered primary completion date moved later.','登錄的主要完成日期延後。'),t('Check the full record history for context.','查看歷次登錄版本與原因。')],
  recruitment:[t('Study status changed','研究狀態變動'),t('The registry status changed between observed versions.','兩次觀測的研究狀態不同。'),t('Check recruitment and site details.','查招募與研究地點。')],
  endpoint:[t('Primary measure wording changed','主要評估指標文字變更'),t('The normalized list of primary measures changed.','主要指標文字清單出現變更。'),t('Read both versions to distinguish wording from a change in study design.','核對是否只改文字，或有設計上的變化。')]
};
function studyUrl(row:Study){return 'https://clinicaltrials.gov/study/'+row.id}
function deltaText(x:Change){
  if(x.rule==='delay'||x.rule==='endpoint'||x.rule==='recruitment')return x.study?.id??'';
  return change(x.delta,x.metric==='days'?t(' d',' 天'):x.metric==='runway'?t(' mo',' 月'):
    x.metric==='margin'||x.rule==='slower'?t(' pp',' 個百分點'):'%');
}
function point(x:Change,before:boolean,c?:Company){
  const v=before?x.from:x.to;
  if(c?.local&&x.metric==='balance'&&typeof v==='number')return c.local.unit+' '+num(v/1e6,2)+'m';
  return typeof v==='string'?v.replaceAll('_',' '):x.rule==='slower'?num(v)+'%':measure(v,x.metric as Metric|'sale',false,x.reference==='review'?c?.review?.unit:c?.reports[0]?.unit);
}
function source(c:Company,r:Report){
  return link(r.form+' · '+r.filed+' ↗',filingLink({...r,cik:c.cik!,results:false}));
}
function exchange(s:NonNullable<Company['sale']>){
  return link(s.market+' ↗',s.market==='TWSE'?'https://openapi.twse.com.tw/v1/opendata/t187ap05_L':'https://www.tpex.org.tw/openapi/v1/mopsfin_t187ap05_O');
}
function audit(c:Company,x:Change){
  const a=el('div','','evidence');
  const ref=el('div','','refs');
  if(x.study){
    ref.append(link(x.study.id+' ↗',studyUrl(x.study)),el('span',x.study.previous!.posted+' → '+x.study.posted));
  }else if(x.metric==='sale'){
    ref.append(exchange(c.sale!),el('span',c.sale!.month));
  }else{
    if(x.reference==='review'&&c.review)ref.append(...reviewLinks(c.review));else if(c.local)ref.append(...evidence(c.local));else ref.append(source(c,c.reports[c.prior]),source(c,c.reports[0]));
  }
  const extra=x.other===undefined?'':(x.metric==='sale'?t(' Sales YoY ',' 營收年增 '):t(' Revenue YoY ',' 營收年增 '))+change(x.other)+'.';
  a.append(el('p',ruleText[x.rule][1]+extra),el('p',ruleText[x.rule][2],'quiet'),ref);
  return a;
}
function navigation(){
  document.body.dataset.edition=bio?'bio':'semi';
  const mast=document.querySelector('#mast')!;
  document.documentElement.lang=t('en','zh-Hant');
  const row=el('div','','mast-line'),logo=link(brand,href('home'),'brand');
  logo.append(el('span',' Radar'));
  const other=bio?'semidiff':'biotech-diff';
  const target=new URL(location.href);
  if(english)target.searchParams.set('lang','zh-TW');else target.searchParams.delete('lang');
  const lang=link(t('繁體中文','English'),target.href);
  lang.removeAttribute('target');
  const switcher=link(bio?'SemiDiff':'BioDiff','./'+other+'-radar.html'+(english?'':'?lang=zh-TW'),'switcher');
  row.append(logo,switcher,lang);
  const nav=el('nav');
  const items=[
    ['home',t('Research','研究首頁')],['companies',t('Companies','企業研究')],['filings',t('Filings','申報與營收')],
    ['trends',bio?t('Clinical studies','研究趨勢'):t('Trade flows','貿易流向')]
  ];
  items.forEach(([id,label])=>{
    const a=link(label,href(id));
    if(id===(area==='company'?'companies':area))a.setAttribute('aria-current','page');
    nav.append(a);
  });
  mast.append(row,nav);
  const footer=document.querySelector('#credits')!;
  const links=el('div','','refs');
  links.append(link('YFind Digital Studio','../'),link('SEC EDGAR','https://www.sec.gov/search-filings/edgar-application-programming-interfaces'),
    link(t('Case archive (繁中)','歷史案例'),'./'+(bio?'bio':'semi')+'-archive.html'),link(t('Contact','聯絡'),'mailto:youxunzhangjim@gmail.com'));
  if(bio)links.append(link('ClinicalTrials.gov','https://clinicaltrials.gov/about-site/terms-conditions'),link('openFDA','https://open.fda.gov/apis/drug/drugsfda/'),link('EMA','https://www.ema.europa.eu/'));
  footer.append(links,el('p',t('For research only. Verify original records before drawing conclusions. No investment or medical advice.',
    '僅供研究，請回查原始文件。本頁不提供投資或醫療建議。')));
}
type Item={c:Company,x:Change};
function lead({c,x}:Item){
  const box=el('section','','lead-story');
  const intro=el('div');
  const r=c.reports[0],b=c.reports[c.prior];
  const amount=deltaText(x);
  const metric=x.metric as Metric;
  const subject=labels[metric];
  const date=r.period;
  const main=el('h1');
  const down=x.delta!<0;
  const verb=down?t(' fell ','下降 '):t(' rose ','上升 ');
  const rate=(n:number)=>num(Math.abs(n))+'%';
  const line=x.rule==='inventory'?t(' inventory rose '+rate(x.delta!)+', while revenue '+(x.other!>=0?'grew ':'fell ')+rate(x.other!),
      ' 存貨年增 '+rate(x.delta!)+'，營收'+(x.other!>=0?'年增 ':'年減 ')+rate(x.other!)):
    ' '+(english?subject.toLowerCase():subject)+verb+amount.replace(/^[+-]/,'');
  main.append(link(c.symbol,url(c)),line);
  intro.append(el('span',t('Filing in focus','焦點申報')+'   /   '+r.filed,'eyebrow'),main,
    el('p',title(c.name)+' · '+period(r)+date,'quiet'),link(t('View '+c.symbol+' financials →','查看 '+c.symbol+' 財報 →'),url(c),'read'));
  const view=el('div','','lead-plot');
  view.append(el('h3',subject+' · '+t('year over year','與去年同期比較')));
  const max=Math.max(Math.abs(Number(x.from)),Math.abs(Number(x.to)),1);
  [b,r].forEach((report,i)=>{
    const row=el('div','','lead-bar');
    const track=el('div'),bar=el('i');
    bar.style.width=100*Math.abs(Number(i?x.to:x.from))/max+'%';
    track.append(bar);
    row.append(el('span',report.period),track,el('strong',point(x,i===0,c)));view.append(row);
  });
  const refs=el('div','','refs');refs.append(source(c,b),source(c,r));
  view.append(refs);
  box.append(intro,view);
  return box;
}
function changeList(items:Item[],company=false){
  const box=el('div','','change-list');
  for(const {x,c} of items){
    const details=el('details');
    const row=el('summary');
    const tag=x.study?t('Registry','登錄'):x.metric==='sale'?t('Sales','月營收'):x.reference==='review'?c.review!.market:c.local?.form??c.reports[0].form;
    const brief=x.metric==='sale'?(x.rule==='slower'?ruleText[x.rule][0]:
      t('Sales '+(x.delta!>0?'rose':'fell')+' MoM','營收月'+(x.delta!>0?'增':'減'))+
        (x.other!==undefined?t(' · '+change(x.other)+' YoY',' · 年增率 '+change(x.other)):'')):ruleText[x.rule][0];
    const what=el('span',brief,'event-name');
    if(!company&&c.sale&&x.metric==='sale')what.prepend(el('span',english?title(taiwanNames[c.sale.code]??c.sale.name):c.sale.name,'sale-name'));
    what.append(el('small',point(x,true,c)+'  →  '+point(x,false,c)));
    row.append(el('time',x.date),el('b',company?tag:c.symbol),what,el('strong',deltaText(x)));
    const note=audit(c,x);
    if(!company)note.append(link(t('View ','查看 ')+name(c)+' →',url(c),'read'));
    details.append(row,note);box.append(details);
  }
  if(!items.length)box.append(el('p',t('No verified changes match this filter.','目前這個分類沒有可核對的變化。'),'quiet'));
  return box;
}
function overview(all:Company[],data:Pulse){
  const items=all.flatMap(c=>c.changes.map(x=>({c,x}))).sort((a,b)=>b.x.date.localeCompare(a.x.date));
  const featured=items.find(({x,c})=>!c.local&&x.reference!=='review'&&x.metric!=='sale'&&!x.study&&Number(x.from)>0&&Number(x.to)>0&&
    ['inventory','days','runway','cash','research'].includes(x.rule));
  if(featured)root.append(lead(featured));
  else root.append(el('h1',t('Company research','查公司財報')));
  const grid=el('div','','reading-grid'),main=el('div'),aside=el('aside');
  const filter=el('select');filter.ariaLabel=t('Filter changes','篩選差異');
  const choices=[t('All changes','所有變化'),t('Financial reports','財報'),t('Taiwan sales','台股營收')];
  if(bio)choices.push(t('Study updates','研究異動'));
  choices.forEach((txt,i)=>filter.append(new Option(txt,String(i))));
  const head=el('div','','row-head');
  head.append(el('h2',t('What changed','近期變化')),filter);
  const content=el('div'),more=el('button','','text-button');
  let limit=8;
  function render(){
    const i=filter.selectedIndex;
    const subset=items.filter(({x})=>!i||i===(x.study?3:x.metric==='sale'?2:1));
    content.replaceChildren(changeList(subset.slice(0,limit)));
    if(i===3&&!subset.length){
      const n=all.reduce((total,c)=>total+c.studies.length,0);
      const date=all.find(c=>c.studyDate)?.studyDate;
      content.append(el('p',date?
        t(counts(n)+' registrations tracked through '+date+'. We compare two observed versions for changes in recruitment status, a later primary completion date or revised primary outcome wording.',
          '截至 '+date+' 追蹤 '+counts(n)+' 筆登錄。要有兩次觀測，才能比對招募狀態、主要完成日期或主要結果指標的文字。'):
        t('No verified trial snapshot yet.','尚無已核對的試驗資料。'),'quiet'));
    }
    more.hidden=limit>=subset.length;
    more.textContent=t('Show more','顯示更多')+'  ·  '+Math.min(limit,subset.length)+' / '+subset.length;
  }
  filter.onchange=()=>{limit=8;render()};more.onclick=()=>{limit+=12;render()};render();
  main.append(head,el('p',t('Select a change to see both dates, the calculation and the original record.','點一筆變化，看它跟哪一期比、怎麼算，再回原文核對。'),'quiet'),content,more);
  const scan=el('div','','aside-part');
  scan.append(el('h2',t('Look up a company','查公司財報')),coverageNote(data),directory(all,true));
  const update=el('div','','aside-part');
  update.append(el('h2',t('Latest filings','最新公告')));
  for(const r of data.sec.rows.slice(0,4)){
    const a=link('',filingLink(r),'brief-link');
    a.append(el('span',data.sec.names[r.cik].symbol),el('time',r.filed),el('strong',r.form+' ↗'));
    update.append(a);
  }
  update.append(link(t('All filings & monthly totals →','查看申報與本月暫計 →'),href('filings'),'read'));
  if(bio&&data.trials){
    const [now,last]=data.trials.windows;
    const block=el('div','','aside-part');
    block.append(el('h2',t('Study postings','研究首次公開')),el('p',t('Through ','截至 ')+now.end,'quiet'),
      el('strong',counts(now.all.ALL)+' / '+counts(last.all.ALL)),el('p',t('Worldwide this month / prior month to the same day','全球本月至今／上月同期'),'quiet'),
      link(t('Compare locations →','比較研究地點 →'),href('trends'),'read'));
    const related=el('div','','aside-part');
    related.append(el('h2',t('Regulatory records','監管紀錄')));
    const events=all.flatMap(c=>c.decisions.map(r=>({c,r}))).sort((a,b)=>b.r.date.localeCompare(a.r.date));
    for(const {c,r} of events.filter((v,i,a)=>a.findIndex(q=>q.c===v.c)===i).slice(0,4)){
      const line=link('',url(c)+'#regulatory','brief-link');
      line.append(el('span',c.symbol),el('time',r.date),el('strong',r.source));related.append(line);
    }
    aside.append(scan,update,block);
    if(events.length)aside.append(related);
  }else{
    const issue=el('div','','aside-part');
    issue.append(el('span',t('Research note   /   01','研究週報   /   01'),'eyebrow'),
      link(t('Chip equipment exports to China','輸往中國大陸的半導體設備'),'./issue-01/'+t('en','zh-TW')+'.html','issue-title'));
    aside.append(scan,update,issue);
  }
  grid.append(main,aside);root.append(grid);
  const info=el('details','','methods');
  info.append(el('summary',t('What this screen covers','資料範圍與限制')),
    el('p',t('Only the latest periodic filing per issuer is screened, within '+rules.oldFilingDays+' days of the SEC cutoff. Annual and quarterly periods stay separate. Taiwan sales use exchange release dates. Missing fields are left blank.',
    '依 SEC 資料截止日，僅比較最近 '+rules.oldFilingDays+' 天內各家最新的定期財報。年報與季報分開比，台灣月營收以交易所出表日為準。缺值保留空白。')),
    el('p',t('SEC through ','SEC 截至 ')+data.sec.asOf+'  ·  '+t('Taiwan sales ','台股月營收 ')+data.tw.rows[0].month+'  ·  '+t('Rules ','規則版本 ')+rules.version));
  info.append(el('p',t('For Japan and Korea, comparisons use the local filing date and the daily reporting cut-off. European reports without a verified filing date appear only in company profiles.',
    '日、韓財報採當地申報日和每日資料截止日。歐洲財報缺少可核實申報日期時，只在企業頁比較。')));
  if(bio)info.append(el('p',t('Study changes require two observed versions of the same registration and sponsor. A new date alone does not count as a change.',
    '須有同一登錄、同一申辦方的兩次觀測且欄位不同，才會列為研究異動。')));
  root.append(info);
}
function directory(all:Company[],compact=false){
  const box=el('div','','directory');
  const input=el('input');
  input.type='search';input.placeholder=t('Ticker or company name','公司名稱或代碼');input.ariaLabel=input.placeholder;
  const list=el('div'),count=el('p','','quiet');count.setAttribute('aria-live','polite');
  const more=el('button',t('Show more','顯示更多'),'text-button');
  const selector=el('select'),groups=marketGroups(bio);
  selector.ariaLabel=t('Listing market','上市市場');
  selector.append(new Option(t('All markets','全部市場'),''));
  for(const g of groups)if(g.published.length)selector.append(new Option(marketLabels[g.group],g.group));
  if(!compact)selector.value=params.get('listing')??'';
  if(selector.selectedIndex<0)selector.value='';
  selector.onchange=()=>{
    const target=new URL(location.href);
    if(selector.value)target.searchParams.set('listing',selector.value);
    else target.searchParams.delete('listing');
    history.replaceState(null,'',target);
    limit=25;draw();
  };
  let limit=compact?5:25;
  const draw=()=>{
    const text=input.value.trim().toUpperCase().replaceAll('臺','台');
    const group=groups.find(g=>g.group===selector.value);
    const matches=all.filter(c=>(!group||group.published.includes(c.ticker))&&[c.name,c.ticker,c.symbol,c.sale?.name??'',taiwanNames[c.ticker]??''].some(v=>v.toUpperCase().replaceAll('臺','台').includes(text))).sort((a,b)=>compact&&!text?(b.reports[0]?.filed??'').localeCompare(a.reports[0]?.filed??''):0);
    list.replaceChildren();count.textContent=matches.length+t(matches.length===1?' company':' companies',' 家公司');
    for(const c of matches.slice(0,limit)){
      const a=link('',url(c),'issuer-row');
      a.append(el('b',ticker(c)),el('span',name(c)));
      if(!compact)a.append(el('time',[panels.find(p=>p.company===c)?.rows[0]?.end,c.local?.latest.end,c.review?.end,c.reports[0]?.period,c.accounts?.end,c.sale?.month].filter(Boolean).sort().at(-1)??'—'),el('small',c.archive?t('Historical','歷史資料'):c.changes.length+t(c.changes.length===1?' change':' changes',' 項變化')));
      list.append(a);
    }
    if(!matches.length)list.append(el('p',t('No match in this watchlist. Try the listing code.','名單中沒有這家公司，請嘗試股票代碼。')));
    more.hidden=matches.length<=limit;
  };
  input.oninput=()=>{limit=compact?5:25;draw()};
  input.onkeydown=e=>{if(e.key==='Enter')list.querySelector('a')?.click()};
  more.onclick=()=>{limit+=compact?5:25;draw()};
  if(compact)box.append(input);
  else{
    const controls=el('div','','market-search');
    controls.append(input,selector);box.append(controls,count);
  }
  box.append(list,more);
  if(compact)box.append(link(t('Browse all ','瀏覽全部 ')+all.length+t(' companies →',' 家公司 →'),href('companies'),'read'));
  draw();return box;
}
function companyPage(c:Company,all:Company[],data:Pulse){
  document.title=c.symbol+' | '+brand+' Radar';
  root.append(link(t('← Company directory','← 公司名單'),href('companies'),'read'));
  const intro=el('div','','issuer-title');
  intro.append(el('span',ticker(c),'eyebrow'),el('h1',name(c)));root.append(intro);
  const {selected,previous}=visibleStatement(c);
  const r=c.reports[selected],prior=c.reports[previous];
  if(c.archive){
    const note=el('p','','archive-note');
    note.append(t('Historical filings only. Excluded from current changes and peer medians. ','歷史申報，已排除於近期異動與同業中位數之外。'),
      link('SEC 15-12G · '+c.archive.exitDate+' ↗',filingLink({...r,cik:c.cik!,accession:c.archive.exitId,results:false})));
    root.append(note);
  }
  root.append(periodPanel(c,panels));
  if(c.review)root.append(clinicalAccounts(c.review));
  if(c.changes.length)root.append(changeList(c.changes.map(x=>({c,x})),true));
  if(c.local){root.append(regionalPage(c.local));return}
  if(c.sale){
    const s=c.sale,section=el('section','','company-block');
    const heading=el('div','','row-head');
    heading.append(el('h2',t('Taiwan monthly revenue','台股月營收')+' · '+s.month),exchange(s));
    const grid=el('div','','sales-strip');
    for(const [label,v] of [[t('This month','當月'),s.amount],[t('Prior month','上月'),s.last],[t('Prior year','去年同月'),s.year]] as const){
      const item=el('div');
      item.append(el('small',label),el('strong',measure(v,'sale')));
      if(label!==t('This month','當月'))item.append(el('span',change(v!==null&&v>0?pct(s.amount,v):null)));
      grid.append(item);
    }
    section.append(heading,grid,el('p',t('TWD millions · exchange release ','新台幣百萬元 · 出表日 ')+s.issued,'quiet'));
    root.append(section);
  }
  if(c.accounts)root.append(exchangeAccounts(c.accounts));
  if(r){
    if(selected){
      const disclosure=el('section','','company-block');
      disclosure.append(el('h2',t('Latest filing','最近申報')));
      for(const skipped of c.reports.slice(0,selected)){
        const note=el('p','','quiet');
        note.append(source(c,skipped),' · ',period(skipped),skipped.period);
        disclosure.append(note);
      }
      disclosure.append(el('p',t('No matching amounts in SEC Company Facts for these filings. The table below covers an earlier period.',
        'SEC 結構化資料缺少以上申報的對應數字。下表單獨列出較早財期。'),'quiet'));
      root.append(disclosure);
    }
    const unit=r.unit??'USD';
    const heading=el('div','','row-head');
    heading.append(el('h2',c.review||c.accounts?t('SEC financial statements','SEC 財務報表'):t('Financial comparison','財報比較')),source(c,r));
    const group=el('section','','company-block');
    const note=unit+t(' millions unless noted. ',' 百萬 · ')+period(r)+r.period+(r.basis?' · '+r.basis.toUpperCase():'');
    group.append(heading,el('p',note,'quiet'));
    const body=el('tbody'),table=el('table','','metrics');
    const keys=metrics.filter(k=>c.values.some((v,i)=>(i===selected||comparable(r,c.reports[i]))&&v[k]!==null));
    const fields=[t('Measure','項目'),r.period,prior?.period??t('Prior year','去年同期'),t('Change','變化')];
    const header=table.createTHead().insertRow();
    fields.forEach(k=>header.append(el('th',k)));
    table.append(body);
    for(const k of keys){
      const row=body.insertRow(),v=c.values[selected][k],b=c.values[previous]?.[k]??null;
      const diff=v===null||b===null?'—':k==='margin'?change(v-b,t(' pp',' 個百分點')):k==='days'||k==='runway'?change(v-b,k==='days'?t(' d',' 天'):t(' mo',' 月')):b>0&&v>=0?change(pct(v,b)):'—';
      const label=el('th',labels[k]);
      label.scope='row';
      if(diff!=='—')label.append(el('small',t('YoY ','年變化 ')+diff,'mobile-diff'));
      row.append(label,cell(measure(v,k,true)),cell(measure(b,k,true)),cell(diff));
    }
    const scroller=el('div','','table-scroll');scroller.tabIndex=0;scroller.append(table);
    if(keys.length)group.append(scroller);
    if(!Object.values(c.values[selected]).some(v=>v!==null))
      group.append(el('p',t('No matching figures for this filing. Earlier amounts stay in their original periods.','這份申報沒有可驗證的對應數值。歷史金額只列於原財期。'),'quiet'));
    if(prior)group.append(link(t('Previous filing ↗','去年同期申報 ↗'),filingLink({...prior,cik:c.cik!,results:false}),'read'));
    else group.append(el('p',t('No unambiguous prior-year filing with the same form.','缺少同表別、可比的去年同期申報。')));
    const history=el('div','','history');
    const heading2=el('div','','row-head');
    const select=el('select');select.ariaLabel=t('History metric','歷史指標');
    const historyPlot=el('div');
    for(const key of keys)select.append(new Option(labels[key],key));
    const initial=bio?'balance':'days';
    if(keys.includes(initial))select.value=initial;
    heading2.append(el('h3',t('As reported','歷期申報')),select);
    const draw=()=>{
      const key=select.value as Metric;
      historyPlot.replaceChildren();
      const reference=r;
      const rows=c.reports.map((row,i)=>({row,v:c.values[i][key]})).filter(x=>x.row===r||comparable(reference,x.row));
      const max=Math.max(1,...rows.map(x=>Math.abs(x.v??0)));
      for(const {row,v} of rows){
        const line=el('div','','history-row');
        const scale=el('span'),bar=el('i');
        if(v!==null){
          bar.style.width=Math.abs(v)*100/max+'%';
          if(v<0)bar.className='outflow';
          scale.append(bar);
        }
        const anchor=source(c,row);anchor.textContent=row.period+' ↗';
        line.append(anchor,scale,el('strong',v===null?'':measure(v,key,false,unit)));historyPlot.append(line);
      }
      const peer=selected?null:benchmark(c,all,key);
      if(peer)historyPlot.append(el('p',t('Median for '+peer.n+' other watchlist companies with the same filing type and period ends within 45 days',
        '同表別且財期末相差 45 天內的其他 '+peer.n+' 家追蹤公司中位數')+' · '+measure(peer.median,key,false,unit),'quiet'));
      historyPlot.append(el('p',r.form+' · '+t('Dates link to source filings. Only the same form is shown. Select a metric to compare its magnitude.',
        '點日期查看原始申報。只比較同表別，長條代表絕對值。'),'quiet'));
    };
    if(keys.length){select.onchange=draw;draw();history.append(heading2,historyPlot);group.append(history)}
    const details=el('details','','methods');
    details.append(el('summary',t('Calculations & limits','計算方式與限制')),
      el('p',t('Quarterly values use a single quarter. Cash flow and capital spending use the reported quarter or the difference between consecutive year-to-date amounts with the same fiscal start and tag. Free cash flow = operating cash flow − cash paid for property and equipment. Rates omit zero or negative bases. Annual reports use the full year.',
        '季報採單季。營業現金流、資本支出取單季或相同財年起日、標籤的連續累計額相減。自由現金流 = 營業現金流 − 購置設備及不動產支出。基期非正數時不列成長率。年報取全年。')),
      el('p',bio?t('Monthly cash use = negative operating cash flow in absolute terms ÷ 3 or 12. Runway = cash and equivalents ÷ monthly use. Excludes investments and financing. No runway is shown when cash flow is nonnegative. This is a historical ratio, not a forecast.',
        '月均消耗 = 負營業現金流絕對值 ÷ 3 或 12。現金可支應月數 = 期末現金及約當現金 ÷ 月均消耗。不納入投資與融資，營運現金流非負不列示。僅為歷史比率。'):
        t('Inventory days = ending inventory ÷ cost of sales × days in period. Gross margin = gross profit ÷ revenue. If one of cost or gross profit is missing, derive it from revenue and the other item when periods match.',
          '庫存天數 = 期末存貨 ÷ 銷貨成本 × 財期天數。毛利率 = 毛利 ÷ 營收。當期毛利與成本缺一時，用營收扣除另一項推算。')),
      el('p',t('Figures retain the filing currency. Only matching forms, currencies and accounting bases are compared. Blank cells indicate unavailable or incomparable figures.','保留申報原幣。只比較相同表別、幣別和會計準則，資料不足或不可比時留空。')));
    for(const report of [r,prior]){
      if(!report)continue;
      for(const key of ['cashFlow','capex'] as const){
        const basis=cashBasis(report,c.reports,key);
        if(!basis?.previous)continue;
        const before=basis.previous;
        const line=el('p');
        const amount=(v:number)=>v<0?'('+num(v,0)+')':num(v,0);
        line.append(el('b',labels[key]+' · '+report.period+' ('+unit+')'),el('br'),
          amount(report[key]!)+' − '+amount(before[key]!)+' = '+amount(basis.amount),el('br'),
          source(c,report),' · ',source(c,before));
        details.append(line);
      }
    }
    group.append(details);root.append(group);
  }else if(!c.review&&!c.accounts)root.append(el('p',t('No periodic SEC filing in this coverage window.','本期追蹤範圍內沒有 SEC 定期財報。'),'quiet'));
  if(bio&&!c.archive){
    const section=el('section','','company-block');
    section.append(el('h2',t('Study records','研究登錄')),
      el('p',t('Up to 20 recent records matched by lead sponsor over 60 days. Changes need a previous snapshot.','近 60 天按主要申辦方配對，最多 20 筆。需有舊版才能判定異動。')+' · '+(c.studyDate??'—'),'quiet'));
    for(const study of c.studies){
      const item=el('div','','study-line');
      item.append(link(study.id+' ↗',studyUrl(study)),el('span',study.sponsor),
        el('span',study.status.replaceAll('_',' ').toLowerCase()+' · '+(study.phase||'—')),
        el('time',t('Posted ','更新 ')+study.posted),
        el('span',t('Primary completion ','主要完成日 ')+(study.completion??'—')));
      section.append(item);
    }
    if(!c.studies.length)section.append(el('p',t('No verified sponsor matches in this sample.','樣本內沒有可核對的申辦方紀錄。')));
    root.append(section);
  }
  const records=data.sec.rows.filter(x=>x.cik===c.cik);
  if(c.decisions.length){
    const section=el('section','','company-block');
    section.id='regulatory';
    section.append(el('h2',t('Regulatory records','監管紀錄')),
      el('p',t('FDA submission status dates and European Commission decision dates reported by EMA. Supplements and revisions may appear alongside new products. Matched by listed holder or applicant.',
        '依 FDA 申請狀態日期、EMA 所列歐盟執委會決定日排序，可能含補充申請或修訂。按登記持有人或申請人比對。'),'quiet'));
    for(const event of c.decisions){
      const line=el('div','','decision');
      line.append(el('time',event.date),el('b',event.source),link(event.label+' ↗',event.url),el('small',event.holder));
      section.append(line);
    }
    root.append(section);
  }
  if(records.length){
    const filings=el('section','','company-block');
    filings.append(el('h2',t('Recent filings','近期申報')));
    for(const row of records)filings.append(link(row.filed+'　'+row.form+' ↗',filingLink(row),'record-link'));
    root.append(filings);
  }
}


export function startDesk(){
  navigation();
  if(area==='trends'||area==='filings'){
    root.hidden=true;document.getElementById(area==='trends'?'trends':'pulse')!.hidden=false;
    return;
  }
  try{
    const data=parsePulse(window.radarPulse,bio),all=companies(window.radarPulse,data,bio);
    panels=collectPanels(all,window.radarPulse);
    const selected=params.get('company')?.toUpperCase();
    const c=all.find(x=>x.symbol===selected||x.ticker===selected);
    if(area==='company'&&c)companyPage(c,all,data);
    else if(area==='companies'||area==='company'){
      root.append(el('h1',t('Companies','企業研究')),
        el('p',selected?t('Company not found. Try a name or symbol.','查無代碼，請用公司名稱或代碼搜尋。'):
          t('Search by name or ticker. Each date marks the latest period on file, including monthly sales.','輸入公司名或股票代碼。右側日期是最新財期或月營收月份，點公司看歷期數字。'),'quiet'),
        el('p',coverageLine(panels),'quiet'),coverageNote(data),directory(all));
    }else overview(all,data);
  }catch(error){
    console.error('Research snapshot unavailable',error);
    root.replaceChildren(el('p',t('Company data could not be verified.','公司資料無法驗證。')),link(t('Open monthly data','查看完整月報'),href('trends')));
  }
}
