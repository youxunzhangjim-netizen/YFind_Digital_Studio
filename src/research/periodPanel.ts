import {annualGrowth,peers,revenueSeries,sameBasis,supplements,type PeriodRow,type ProfileSeries} from '../engine/periods';
import {marketGroups,type Company} from '../engine/research';
import {bio,t,change,el,link,num,taiwanNames,href,english} from './edition';

export function collectPanels(all:Company[],raw:unknown){
  const extra=supplements.parse(raw),markets=marketGroups(bio);
  return all.map(company=>({company,market:markets.find(g=>g.published.includes(company.ticker))?.group??'',
    rows:revenueSeries(company,extra)}));
}
function amount(row:PeriodRow){
  return row.sales===null?'—':num(row.sales/1e6,3);
}
const duration=(months:number)=>months===3?t('Quarter','單季'):months===12?t('Year','全年'):t(months+' months',months+' 個月累計');
const family=(r:PeriodRow)=>duration(r.months)+' · '+r.source+' · '+r.currency;
export function coverageLine(profiles:ProfileSeries[]){
  const current=profiles.filter(p=>!p.company.archive);
  const many=current.filter(p=>p.rows.some(r=>r.sales!==null&&p.rows.some(s=>s!==r&&s.end!==r.end&&sameBasis(r,s)&&s.sales!==null))).length;
  const quarters=current.filter(p=>p.rows.some(r=>r.months===3&&r.sales!==null&&p.rows.some(s=>s.end!==r.end&&s.sales!==null&&sameBasis(r,s)))).length;
  return t(profiles.length+' profiles. '+many+' active companies have at least two comparable revenue periods, including '+quarters+' with multiple standalone quarters.',
    '共 '+profiles.length+' 家。排除歷史頁後，'+many+' 家有至少兩期同口徑營收，其中 '+quarters+' 家有多季單季數字。');
}
export function periodPanel(c:Company,all:ProfileSeries[]){
  const profile=all.find(p=>p.company===c)!;
  const rows=profile.rows;
  const box=el('section','','company-block period-panel');
  const title=el('div','','row-head');
  title.append(el('h2',t('Revenue by period','歷期營收')));
  box.append(title);
  if(!rows.length){
    box.append(el('p',t('No verified revenue periods.','還沒有核對過的營收數字。'),'quiet'));return box;
  }
  const sets=rows.filter((r,i)=>rows.findIndex(p=>sameBasis(p,r))===i);
  const pick=el('select');
  pick.ariaLabel=t('Reporting period and source','報表期間與來源');
  sets.forEach((r,i)=>pick.append(new Option(family(r)+' · '+r.end,String(i))));
  if(sets.length>1)title.append(pick);
  const output=el('div');
  function draw(){
    const now=sets[pick.selectedIndex];
    const series=rows.filter(r=>sameBasis(r,now));
    const count=series.filter(r=>r.sales!==null).length;
    output.replaceChildren(el('p',(sets.length===1?family(now)+' · ':'')+t('Millions of ','單位為百萬 ')+now.currency+' · '+(now.basis==='unknown'?t('Basis not tagged','會計準則未標示'):now.basis)+' · '+
      t('Revenue in '+count+' of '+series.length+' filings','營收有值 '+count+'／'+series.length+' 期'),'quiet'));
    const high=Math.max(1,...series.map(r=>Math.abs(r.sales??0)));
    for(const [i,row] of series.slice(0,12).entries()){
      if(i>0&&row.months===3&&Date.parse(series[i-1].end)-Date.parse(row.end)>105*86400000){
        output.append(el('div',t('Gap in standalone quarterly figures','這段期間缺少單季數字'),'quarter-gap'));
      }
      const line=el('div','','history-row');
      const date=link(row.end+' ↗',row.link);
      const track=el('span');
      if(row.sales!==null){
        const bar=el('i');bar.style.width=Math.abs(row.sales)/high*100+'%';track.append(bar);
      }
      line.append(date,track,el('strong',amount(row)));output.append(line);
      if(row.derived&&row.priorSales!==undefined&&row.sales!==null){
        output.append(el('small',t('Year to date less previous total','本期累計減上期累計')+' · '+num((row.sales+row.priorSales)/1e6,3)+' − '+num(row.priorSales/1e6,3),'quiet'));
      }
    }
    const pct=c.review?.revised?null:annualGrowth(rows,now);
    const tip=el('p',now.end+' · '+t('YoY ','年增率 ')+(pct===null?t('unavailable without a comparable positive base','缺少可比的去年同期正值，暫不計算'):change(pct)),'quiet');
    if(c.review?.revised)tip.textContent=t('Revised comparison. Check both filings before comparing growth.','比較數曾修訂，暫不顯示年增率。請查兩份申報。');
    if(count<series.length)tip.append(t(' A dash means no confirmed figure.',' 破折號表示缺值。'));
    if(now.source==='ESEF')tip.append(' · XBRL International, filings.xbrl.org');
    if(now.basis==='TW IFRS')tip.append(t(' Exchange links show the current file.',' 交易所連結會更新為最新一期。'));
    output.append(tip);
    const others=peers(profile,all,now);
    if(c.archive)return;
    if(!others.length){
      output.append(el('p',t('No comparison available for this reporting period.','這一期沒有足夠資料做同業比較。'),'quiet'));return;
    }
    const compare=el('details','','compare-peers');
    compare.append(el('summary',t('Compare with '+others.length+' companies','選一家公司對照，共 '+others.length+' 家')));
    const select=el('select');
    select.ariaLabel=t('Compare company','選擇比較公司');
    for(const [i,{company:o}] of others.entries()){
      const name=english?taiwanNames[o.ticker]??o.name:o.sale?.name??o.name;
      select.append(new Option(o.symbol+' · '+name,String(i)));
    }
    const result=el('div');
    function redraw(){
      const peer=others[select.selectedIndex];
      result.replaceChildren();
      const table=el('table','','metrics peer-table');
      const head=table.createTHead().insertRow();
      head.append(el('th',now.end),el('th',t('Revenue','營收')),el('th',t('YoY','年增率')));
      const body=table.createTBody();
      for(const [member,p,g] of [[c,now,pct],[peer.company,peer.point,peer.growth]] as const){
        const line=body.insertRow(),label=el('th');
        label.append(link(member.symbol,href('company',member.symbol)));
        line.append(label,el('td',amount(p)),el('td',g===null?'—':change(g)));
      }
      result.append(table,link(t('Comparison source ↗','對照公司原文 ↗'),peer.point.link,'read'));
    }
    select.onchange=redraw;redraw();
    compare.append(el('p',t('Same watchlist, market, period end, duration, currency and accounting basis. Check the business mix before comparing.',
      '已篩選同一份名單、市場、期末日、期間長度、幣別和會計口徑。產品線可能不同，請自行選擇同業。'),'quiet'),select,result);
    output.append(compare);
  }
  pick.onchange=draw;draw();box.append(output);
  return box;
}
