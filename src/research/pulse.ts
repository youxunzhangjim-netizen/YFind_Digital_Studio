import {english as en,href,taiwanNames} from './edition';
import {comparison, filingDays, filingLink, fiscal, parsePulse, periods, type Filing} from '../engine/radarPulse';
import {coverageNote} from './coverage';
import {pct} from '../engine/radarTrends';
import {display} from './markets';

declare global { interface Window {radarPulse?:unknown} }
function el<K extends keyof HTMLElementTagNameMap>(tag:K,content='',cls=''){
  const node=document.createElement(tag);
  if(content)node.textContent=content;
  if(cls)node.className=cls;
  return node;
}
function link(title:string,href:string){
  const a=el('a',title);a.href=href;
  if(href.startsWith('https://')){a.target='_blank';a.rel='noopener noreferrer'}
  return a;
}
function btn(title:string,run:()=>void){
  const b=el('button',title);b.type='button';b.onclick=run;return b;
}
function fmt(n:number|null,scale=1){
  if(n===null)return '—';
  if(n>0 && n/scale<0.01)return '<0.01';
  if(n<0 && n/scale>-.01)return '>−0.01';
  return (n/scale).toLocaleString('en-US',{maximumFractionDigits:2});
}
function delta(v:number|null){
  return v===null?'—':(v>0?'+':'')+v.toFixed(1)+'%';
}
function spark(now:number[],last:number[]){
  const ns='http://www.w3.org/2000/svg';
  const width=184,height=60,pad=4;
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox',[0,0,width,height].join(' '));
  svg.setAttribute('aria-hidden','true');
  const high=Math.max(1,...now,...last),days=Math.max(now.length,last.length)-1;
  for(const series of [last,now]){
    const line=document.createElementNS(ns,'polyline');
    const points=series.map((v,i)=>[pad+i/days*(width-2*pad),height-pad-v/high*(height-2*pad)].join(','));
    line.setAttribute('points',points.join(' '));
    line.setAttribute('fill','none');
    line.setAttribute('stroke',series===now?'var(--accent)':'#a5b9b1');
    line.setAttribute('stroke-width','2');
    line.setAttribute('stroke-linejoin','round');
    line.setAttribute('stroke-linecap','round');
    if(series===now)line.setAttribute('stroke-dasharray','5 5');
    svg.append(line);
  }
  return svg;
}

function init(root:HTMLElement,bio:boolean){
  const data=parsePulse(window.radarPulse,bio);
  const {sec,tw,trials}=data;
  const months=periods(sec.asOf);
  const query=new URLSearchParams(location.search);
  const sections=['all','statements','news','sales'];
  const initial=query.get('view')??'', filingMonth=query.get('filed')??'';
  let filter=sections.includes(initial)?initial:'all',
    month=months.includes(filingMonth)?filingMonth:'', term='', limit=5;
  const tr=(zh:string,english:string)=>en?english:zh;
  const issuers=Object.keys(sec.names).length;
  const current=sec.rows.filter(r=>r.filed.startsWith(months[0]));
  const last=sec.rows.filter(r=>r.filed.startsWith(months[1]));
  const symbol=(f:Filing)=>{
    const {ticker,symbol}=sec.names[f.cik];
    return ticker===symbol?ticker:symbol+' · '+ticker;
  };
  const filingName=(f:Filing)=>{
    if(f.form.endsWith('/A'))return tr('修訂','Amendment');
    if(f.form==='10-Q')return tr('季報','Quarterly');
    if(fiscal(f))return tr('年報','Annual');
    return f.results?tr('業績公告','Results'):tr('公司公告','Disclosure');
  };
  function metric(label:string,date:string,[a,b]:number[][]){
    const line=el('div','','pulse-metric');
    const {now,last,value,prior,change,cutoff}=comparison(a,b);
    const caption=el('div');
    caption.append(el('h3',label),el('strong',fmt(value)),
      el('span',tr('截至 ','Through ')+date));
    const info=el('p',tr('上月同期 ','Prior month ')+fmt(prior)+'　'+delta(change)+
      (cutoff<a.length?tr('（變化率比較前 ',' (change through day ')+cutoff+tr(' 天）',')'):''));
    line.append(caption,spark(now,last),info);
    return line;
  }

  function render(){
    root.lang=en?'en':'zh-Hant';
    const nav=el('div','','pulse-menu');
    nav.append(el('h2',tr('最新申報與本月暫計','Filings & monthly activity')),link(tr('查看完整月報 →','Monthly series →'),href('trends')));
    const panel=el('div','','pulse-panel');
    const line=metric(tr('SEC 申報件數','SEC filings'),sec.asOf,filingDays(sec));
    panel.append(line);
    if(trials)panel.append(metric(tr('全球首次公開研究','New study postings'),trials.asOf,trials.windows.map(w=>w.daily)));
    else panel.append(metric(tr('其中季報與年報','Quarterly & annual filings'),sec.asOf,filingDays(sec,true)));
    const label=el('div','','pulse-key');
    label.append(el('span',tr('本月暫計','Month to date')),el('span',tr('上月同期','Prior month to same day')),
      el('small',tr('按日累計，各圖刻度獨立','Daily cumulative totals · independent scales')));
    root.replaceChildren(nav,coverageNote(data),label,panel);
    const scope=el('p',tr(
      'SEC 申報名單共 '+issuers+' 家。'+Number(months[0].slice(-2))+' 月截至 '+Number(sec.asOf.slice(-2))+' 日申報 '+current.filter(fiscal).length+' 份財報、'+(current.length-current.filter(fiscal).length)+' 份公告或修訂。',
      'Tracking '+issuers+' SEC filers. Through '+sec.asOf+', '+current.filter(fiscal).length+' quarterly or annual reports and '+(current.length-current.filter(fiscal).length)+' announcements or amendments this month. '+last.filter(fiscal).length+' quarterly or annual reports in all of '+months[1]+'.'
    ),'pulse-scope');
    const previous=link(tr(Number(months[1].slice(-2))+' 月財報 '+last.filter(fiscal).length+' 份', 'View '+months[1]+' reports'),
      '?view=statements&filed='+months[1]+(en?'':'&lang=zh-TW')+'#filings');
    scope.append(' ',previous);
    root.append(scope);
    if(trials){
      const [a,b]=trials.windows;
      const details=el('details');
      const totals=el('summary',tr('介入性研究 ','Interventional studies ')+fmt(a.interventional.ALL)+tr(' 筆 · 按研究地點查看',' · View by country'));
      const list=el('div','','pulse-locations');
      const country=el('select');
      country.ariaLabel=tr('研究地點','Study location');
      const all=Array.from(new Set([...Object.keys(a.all),...Object.keys(b.all)]));
      const loc=(id:string)=>id==='ALL'?tr('全球','World'):en?id:display(id).label;
      all.sort((x,y)=>x==='ALL'?-1:y==='ALL'?1:loc(x).localeCompare(loc(y),en?'en':'zh-Hant'));
      for(const id of all)country.append(new Option(loc(id),id));
      const result=el('p');
      function show(){
        const id=country.value;
        result.textContent=[a,b].map(w=>w.end.slice(0,7)+' · 01–'+w.end.slice(-2)+'　'+fmt(w.all[id]??0)+tr(' 筆，介入性 ',' studies, interventional ')+fmt(w.interventional[id]??0)).join('\n');
      }
      country.onchange=show;show();
      list.append(country,result);
      const endpoint=new URL('https://clinicaltrials.gov/api/v2/studies');
      endpoint.searchParams.set('query.term','AREA[StudyFirstPostDate]RANGE['+a.end.slice(0,7)+'-01, '+a.end+']');
      endpoint.searchParams.set('countTotal','true');endpoint.searchParams.set('pageSize','1');
      endpoint.searchParams.set('fields','NCTId,StudyFirstPostDate');
      details.append(totals,list,link(tr('核對全球登錄筆數','Check worldwide count'),endpoint.href),
        el('p',tr('依首次公開日統計。同一研究可在多國進行，各國筆數不宜相加。','Counted by first posting. Locations can overlap across countries.')));
      root.append(details);
    }
    const tabs=el('div','','pulse-tabs');
    tabs.id='filings';
    const selectors=sections.map((value,i)=>{
      const name=[tr('全部申報','All filings'),tr('季報與年報','Financial reports'),tr('公告與修訂','Disclosures'),
        tr('台股月營收','Taiwan sales')+' · '+tw.rows[0].month][i];
      const b=btn(name,()=>{filter=value;limit=5;term=search.value='';month=dates.value='';draw()});
      tabs.append(b);return b;
    });
    const fields=el('div','','pulse-fields'),search=el('input'),dates=el('select'),found=el('span');
    search.type='search';search.placeholder=tr('公司名稱或代碼','Company or ticker');search.ariaLabel=search.placeholder;
    search.value=term;
    search.oninput=()=>{term=search.value;limit=5;draw()};
    dates.ariaLabel=tr('申報月份','Filing month');
    dates.append(new Option(tr('全部月份','All months'),''));
    months.forEach(m=>dates.append(new Option(m,m)));
    dates.value=month;
    dates.onchange=()=>{month=dates.value;limit=5;draw()};
    found.setAttribute('aria-live','polite');
    fields.append(dates,search,found);
    const table=el('table'),foot=el('p','','pulse-units'),unit=el('p','','pulse-unit');
    const more=btn('',()=>{limit+=15;draw()});
    more.className='pulse-more';
    function draw(){
      const sales=filter==='sales', reports=filter==='statements';
      dates.hidden=sales;
      unit.textContent=sales?tr('新台幣百萬元 · 交易所出表日列於公司下方','TWD millions · exchange release below each issuer'):
        reports?tr('百萬美元 · 季報列單季，年報列全年。缺值以 — 顯示。','USD millions · quarter or full year as filed. A dash indicates unavailable data.'):'';
      table.className=sales?'sales':reports?'reports':'';
      if(location.protocol!=='file:'){
        const url=new URL(location.href);
        for(const [key,val] of [['view',filter==='all'?'':filter],['filed',sales?'':month],['lang',en?'':'zh-TW']]){
          if(val)url.searchParams.set(key,val);else url.searchParams.delete(key);
        }
        history.replaceState(null,'',url);
      }
      selectors.forEach((b,i)=>b.setAttribute('aria-pressed',String(filter===sections[i])));
      const cols=sales?[tr('公司','Issuer'),tr('當月營收','Sales'),tr('月增率','MoM'),tr('年增率','YoY')]:
        [tr('申報日','Filed'),tr('公司','Issuer'),tr('原始申報','Source'),tr('涵蓋期間／事件日','Period / event date'),
        ...(reports?[tr('營收','Revenue'),bio?tr('現金及約當現金','Cash & equivalents'):tr('期末存貨','Inventory')]:[])];
      const head=el('thead'),titles=el('tr'),body=el('tbody');
      for(const c of cols){const h=el('th',c);h.scope='col';titles.append(h)}
      head.append(titles);table.replaceChildren(head,body);
      function row(values:(string|HTMLElement)[]){
        const r=el('tr');
        values.forEach((v,i)=>{const cell=el('td');cell.dataset.label=cols[i];cell.append(v);r.append(cell)});
        body.append(r);
      }
      const match=(s:string)=>s.toUpperCase().includes(term.trim().toUpperCase());
      let count=0;
      if(sales){
        for(const s of tw.rows){
          const pair=Object.values(sec.names).find(n=>n.ticker===s.code);
          if(!match([s.code,s.name,taiwanNames[s.code],pair?.symbol,pair?.name].join(' '))||++count>limit)continue;
          const title=link(s.code+'　'+(en?taiwanNames[s.code]??s.name:s.name),href('company',s.code));
          title.append(el('small',s.market+' · '+s.issued));
          row([title,fmt(s.amount,1000),delta(pct(s.amount,s.last)),delta(pct(s.amount,s.year))]);
        }
        foot.replaceChildren(tr('單位為新台幣百萬元。代碼下方為交易所出表日，月增及年增依原始千元計算。來源 ','TWD millions. Dates refer to exchange releases. Changes use unrounded data in TWD thousands. Sources '),
          link('TWSE','https://openapi.twse.com.tw/v1/opendata/t187ap05_L'),' · ',
          link('TPEx','https://www.tpex.org.tw/openapi/v1/mopsfin_t187ap05_O'), ' · OGDL v1');
      } else {
        for(const f of sec.rows){
          const company=sec.names[f.cik];
          if(!f.filed.startsWith(month) || (filter!=='all'&&reports!==fiscal(f)) ||
            !match([company.name,symbol(f),f.form,tw.rows.find(r=>r.code===company.ticker)?.name].join(' ')) || ++count>limit)continue;
          const name=link(symbol(f),href('company',company.symbol));name.append(el('small',company.name));
          const date=f.period?(f.start?f.start+' – ':'')+f.period:'—';
          const record=link(f.form+' · '+filingName(f),filingLink(f));
          row([f.filed,name,record,date,...(reports?[fmt(f.revenue,1e6),fmt(f.balance,1e6)]:[])]);
        }
        foot.textContent=reports?tr(
          '存貨或現金取期末餘額。僅列申報編號和財期吻合的 XBRL 數字。— 表示缺值或口徑不符。',
          'Balances are at period end. A dash means no matching, unambiguous USD fact.'):
          tr('按 SEC 申報日排列。8-K、6-K 與修訂另計，事件日可能早於申報日。','Sorted by filing date. 8-K, 6-K and amendments are counted separately. Event dates may precede filing.');
      }
      found.textContent=fmt(count)+tr(' 筆',' records');
      more.hidden=count<=limit;
      more.textContent=tr('再看 ','Show ')+Math.min(15,Math.max(count-limit,0))+tr(' 筆',' more');
      if(!count){const cell=el('td',tr('這個範圍沒有符合的資料。','No matching records.'));cell.colSpan=cols.length;const r=el('tr');r.append(cell);body.append(r)}
    }
    root.append(tabs,fields,unit,table,more,foot);
    const note=el('details');
    note.append(el('summary',tr('時間、範圍與計算方式','Dates, coverage and methodology')),
      el('p',tr('申報以 EDGAR 所列日期計，每個申報編號計一次。最近三個月含當月，涵蓋本頁選定的發行人。美國以外公司的 6-K 可能附財報，仍歸公告。申報件數不代表營收變化。',
        'Each EDGAR accession counts once across the three displayed filing months. The watchlist is selective. A 6-K may include results but is grouped with disclosures. Filing counts do not measure revenue.')),
      el('p',tr('暫計比較兩個月相同日數，若上月較短，變化率只比共同天數。變化率 =（本期 ÷ 前期 − 1）× 100%。基期為零則不列。完整月報依各機關公布進度另行更新。',
        'The comparison uses equal days from the start of each month. Change = (current ÷ prior − 1) × 100%. Zero denominators are left blank. Monthly series follow separate release calendars.')),
      link('SEC EDGAR','https://www.sec.gov/search-filings/edgar-application-programming-interfaces'),
      el('p',tr('資料僅供研究，請以原始申報為準。','For research only. Check the underlying filing.')));
    root.append(note);draw();
  }
  render();
}

export function startPulse(bio:boolean){
  const root=document.getElementById('pulse');
  if(!root)return;
  try{init(root,bio)}
  catch(error){
    console.error('Invalid daily snapshot',error instanceof Error?error.name:'unknown');
    root.textContent='近期資料未通過檢查。下方仍可查閱完整月報。';
  }
}
