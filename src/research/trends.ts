import {area,english as en,t as translate} from './edition';
import {tradeChanges} from '../engine/research';
import {startDesk} from './desk';
import {changes, direction, observations, parseSnapshot, scale, type Amount, type Point} from "../engine/radarTrends";
import {renderFlow} from "./flows";
import {startPulse} from "./pulse";
import {display} from "./markets";
import {colors, plot} from "./plot";

declare global { interface Window {radarHistory?:unknown;euHistory?:unknown} }
const root=document.querySelector<HTMLElement>("#trends")!;
function el<K extends keyof HTMLElementTagNameMap>(tag:K,text="",cls="") {
  const node=document.createElement(tag);
  node.textContent=text;
  if(cls)node.className=cls;
  return node;
}
function field(label:string,options:string[],initial:number,change:(i:number)=>void) {
  const host=el("label",label);
  const select=el("select");
  options.forEach(option=>select.append(el("option",option)));
  select.selectedIndex=initial;
  select.onchange=()=>change(select.selectedIndex);
  host.append(select);
  return host;
}
function action(label:string,run:()=>void,cls="") {
  const b=el("button",label,cls);
  b.type="button"; b.onclick=run;
  return b;
}
function fmt(v:Amount, digits=0) {
  return v===null ? "—" : v.toLocaleString("en-US",{maximumFractionDigits:digits});
}
function rate(v:Amount,sign=true) {
  if(v===null)return "—";
  if(v!==0 && Math.abs(v)<0.05)return v<0?"−<0.1%":(sign?"+":"")+"<0.1%";
  return (sign&&v>0?"+":"")+v.toFixed(1)+"%";
}
function compare(v:Amount) {
  if(v===null)return "無法計算";
  if(!v)return "持平";
  return (v>0?"增加 ":"減少 ")+rate(Math.abs(v),false);
}
function head(labels:string[]) {
  const row=el("tr");
  for(const label of labels){const h=el("th",label);h.scope="col";row.append(h)}
  const thead=el("thead");thead.append(row);return thead;
}
function saveCSV(name:string, rows:(string|Amount)[][]) {
  const csv=rows.map(row=>row.map(v=>{
    const text=String(v??"");
    const safe=typeof v==="string" && /^\s*[=+@-]/.test(text)?"'"+text:text;
    return '"'+safe.replaceAll('"','""')+'"';
  }).join(",")).join("\r\n");
  const url=URL.createObjectURL(new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"}));
  const a=el("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function start(){
  const bio=root.dataset.kind==="bio";
  const params=new URLSearchParams(location.search);
  const eu=!bio&&params.get("market")==="eu";
  const {data,months,metrics}=parseSnapshot(eu?window.euHistory:window.radarHistory,eu?"eu":root.dataset.kind??"");
  const reporter=eu?translate("EU","歐盟"):translate("US","美國"), base=eu?translate("extra-EU","歐盟對外"):translate("world","全球"), worldName=bio?translate("Worldwide","全球登錄"):eu?translate("Extra-EU total","歐盟對外合計"):translate("US worldwide","美國對全球");
  const titles=bio?[translate("All new studies","首次公開登錄 · 全部研究"),translate("New interventional studies","首次公開登錄 · 介入性研究")]:[translate(" equipment exports","半導體製造設備出口"),translate(" chip imports","積體電路進口"),translate(" equipment imports","半導體製造設備進口"),translate(" chip exports","積體電路出口")].map(t=>reporter+t);
  const rawUnit=bio?translate("studies","筆"):eu?translate("EUR","歐元"):translate("USD","美元"), unit=bio?translate("studies","筆"):en?rawUnit+" m":"百萬"+rawUnit;
  const source=bio?"https://clinicaltrials.gov/data-api/api":eu?"https://ec.europa.eu/eurostat/databrowser/view/DS-045409/default/table?lang=en":"https://api.census.gov/data/timeseries/intltrade/";
  const labels=new Map<string,{label:string,iso:string}>();
  const label=(id:string)=>{
    if(!labels.has(id))labels.set(id,id==="ALL"?{label:worldName,iso:""}:display(data.names[id]??id));
    return labels.get(id)!.label;
  };
  const value=(n:Amount)=>n==null?null:bio?n:n/1e6;
  const show=(n:Amount)=>n!==null && !bio && n>0 && n<10000?"<0.01":fmt(value(n),bio?0:2);
  const measure=(n:Amount)=>n===null?translate("unavailable","缺值"):show(n)+" "+unit;
  let metric=Math.max(0,metrics.indexOf(params.get("series")??"")), span=12, indexed=false, limit=10, order=0, query="", end=months.length-1;
  let rows=observations(data,months,metrics[metric]);
  let selected=bio?["Taiwan","Japan","South Korea"]:eu?["TW","JP","KR"]:["5830","5880","5800"];
  const country=params.get("country")?.toUpperCase();
  if(country && /^(?:[A-Z]{2}|EU27)$/.test(country)){
    const target=rows.find(({id})=>id!=="ALL" && display(data.names[id]??id).iso===country);
    if(target)selected=[target.id];
  }
  let focus=selected[0];
  const find=(id:string)=>rows.find(row=>row.id===id)!;
  const menu=el("div","","trend-controls");
  const summary=el("div","","trend-summary"), legend=el("div","","trend-legend");
  const chart=el("div","","trend-plot"), cursor=el("div","","trend-cursor");
  const note=el("div","","trend-note"), report=el("div","","trend-report");
  const breakdown=el("div","","trend-scroll"), details=el("details"), monthly=el("div","","trend-scroll");
  const search=el("input"), count=el("span","","trend-count");
  const global=el("div","","trend-global");
  const method=el("details"), hint=el("div","","trend-caption");
  const tableHeading=el("h3",translate("Countries and regions","各國與地區"));
  const guide=el("p",translate("Scroll across for changes and share. Choose a region to plot its history.","左右滑動查看年增率與占比。點選地區名稱查看走勢。"),"subtle mobile-tip");
  details.append(el("summary",translate("Monthly data and CSV","逐月明細與下載")),monthly);
  method.append(el("summary",translate("Sources & calculations","資料來源與計算方式")),hint);
  const windowOptions=[6,12,24];
  const chooseMetric=field(translate("Measure","觀察項目"),titles,metric,i=>{
    metric=i;rows=observations(data,months,metrics[i]);limit=10;
    selected=selected.filter(id=>find(id));
    if(!selected.length)selected=["ALL"];
    if(!selected.includes(focus))focus=selected[0];
    draw();
  });
  const chooseEnd=field(translate("Through","截至月份"),months.slice(5).reverse(),0,i=>{end=months.length-1-i;draw()});
  const period=field(translate("Range","期間"),windowOptions.map(x=>x+translate(" months"," 個月")),1,i=>{span=windowOptions[i];draw()});
  const type=field(translate("Scale","縱軸"),[unit,translate("First month = 100","首月 = 100")],0,i=>{indexed=i===1;draw()});
  menu.append(chooseMetric,chooseEnd,period,type);
  const shifts=el("div","","trade-changes");
  const routes=el("div","","route-block"), markets=el("nav","","trend-markets");
  const top=el("div","","trend-title");
  top.append(el("h2",translate("Monthly data · ","完整月報 · ")+months.at(-1)),el("span",translate("Retrieved ","資料擷取 ")+data.fetched.slice(0,10)));
  const controls=el("div","","trend-search");
  search.type="search";search.placeholder=translate("Country, region or code","搜尋國家、地區或代碼");search.setAttribute("aria-label",search.placeholder);
  search.oninput=()=>{query=search.value.trim().toLowerCase().replaceAll("臺","台").replace(/^(韓國|韩国|南韩|大韓民國|south korea|대한민국)$/,"南韓");limit=10;table()};
  controls.append(search,field(translate("Sort by","排序"),[translate("Latest value","當月數值"),translate("MoM","月增率"),translate("YoY","年增率"),translate("Three months","近三月變化"),translate("Name","名稱")],0,i=>{order=i;limit=10;table()}),count);
  const scope=el("p",bio?translate("Trials are grouped by study location. One study may run in several countries.",
    "按試驗地點統計，同一研究可能在多國進行。"):translate("The US and EU report these flows. Select a trading partner to see its share.",
    "申報方為美國與歐盟。台灣、日本、韓國等以貿易夥伴列示，可查看各自占比。"),"reporter-note");
  root.replaceChildren(top,markets,scope,menu,global,summary,legend,chart,cursor,note,report,shifts,routes,details,tableHeading,controls,guide,breakdown,method);
  root.setAttribute("aria-labelledby","trend-heading");top.firstElementChild!.id="trend-heading";
  report.setAttribute("aria-live","polite");
  for(const region of [monthly,breakdown]){region.tabIndex=0;region.setAttribute("role","region")}
  monthly.setAttribute("aria-label",translate("Monthly data by location","所選地區的每月資料"));breakdown.setAttribute("aria-label",translate("Regional comparison. Scroll horizontally","各國比較表，可橫向捲動"));
  function navigation(){
    markets.setAttribute("aria-label",bio?translate("Groups","常用地區組合"):translate("Reporter","申報市場"));
    markets.replaceChildren();
    if (bio) {
      for(const [name,ids] of [[translate("Taiwan, Japan, Korea","台日韓"),["Taiwan","Japan","South Korea"]],[translate("US & EU","美國與歐盟"),["United States","EU27"]],[translate("Selected EU countries","歐盟主要地點"),["Germany","France","Spain"]]] as const) {
        const link=action(name,()=>{selected=ids.filter(id=>find(id));focus=selected[0];draw()});
        link.setAttribute("aria-pressed",String(ids.join()===selected.join()));
        markets.append(link);
      }
    } else {
      for(const [market,title] of [["us",translate("US · USD","美國 · 美元")],["eu",translate("Extra-EU · EUR","歐盟對外 · 歐元")]]){
        const link=el("a",title);
        const partner=selected.length===1 && focus!=="ALL"?display(data.names[focus]??focus).iso:"";
        link.href=(en?"?":"?lang=zh-TW&")+"market="+market+"&series="+metrics[metric]+(partner?"&country="+partner:"")+"#trends";
        if(eu===(market==="eu"))link.setAttribute("aria-current","page");
        markets.append(link);
      }
      const jump=action(translate("Trade routes","查看流向圖"),()=>routes.scrollIntoView({block:"start"}),"flow-jump");
      markets.append(jump);
    }
  }
  function choose(id:string){
    if(!selected.includes(id))selected=[id,...selected].slice(0,3);
    focus=id;draw();
  }
  function table(){
    const world=find("ALL");
    const sorter=["value","mom","yoy","quarter"] as const;
    const entries=rows.filter(({id})=>id!=="ALL" &&
      [label(id),data.names[id]??id,labels.get(id)?.iso??"",id].some(s=>s.toLowerCase().replaceAll("臺","台").includes(query)));
    entries.sort((a,b)=>{
      if(order===4)return label(a.id).localeCompare(label(b.id),"zh-Hant");
      const key=sorter[order], score=(row:Point)=>changes(row,world,end)[key]??-Infinity;
      return score(b)-score(a)||label(a.id).localeCompare(label(b.id),"zh-Hant");
    });
    const t=el("table"); const body=el("tbody");
    t.append(head([translate("Region","國家／地區"),months[end]+" · "+unit,translate("MoM","月增率"),translate("YoY","年增率"),translate("3m change","近 3 月增幅"),translate("Share of ","占")+base,translate("Compare","比較")]),body);
    for(const row of [world,...entries.slice(0,limit)]){
      const {id}=row;
      const tr=el("tr"), name=el("th");name.scope="row";
      const title=action(label(id),()=>{choose(id);top.scrollIntoView({block:"start"})},"market");
      title.title=translate("View ","查看")+label(id)+translate(" trend","走勢");name.append(title);tr.append(name);
      const c=changes(row,world,end);
      for(const s of [show(c.value),rate(c.mom),rate(c.yoy),rate(c.quarter),rate(c.share,false)])tr.append(el("td",s));
      const cell=el("td"), idx=selected.indexOf(id);
      const add=action(idx<0?(selected.length===3?translate("Replace","替換"):translate("Add ","加入")):translate("Remove ","移除"),()=>{
        if(idx<0){if(selected.length===3)selected.pop();selected.push(id);focus=id}else {selected.splice(idx,1);if(id===focus)focus=selected[0]}
        draw();
      });
      add.disabled=idx>=0&&selected.length===1;
      if(idx<0&&selected.length===3)add.title=en?"Replace "+label(selected[2])+" with "+label(id):"以"+label(id)+"替換"+label(selected[2]);
      add.setAttribute("aria-label",add.textContent+label(id));cell.append(add);tr.append(cell);
      if(id===focus)tr.className="is-focus";
      body.append(tr);
    }
    count.textContent=entries.length+translate(" "," 個")+(bio?translate("locations or groups","地區或組合"):translate("regions","地區"));
    breakdown.replaceChildren(t);
    if(!entries.length)breakdown.append(el("p",translate("Try a country name or two-letter code.","沒有符合的地區。請試試中文名稱、英文名稱或兩碼代碼。")));
    if(entries.length>10)breakdown.append(action(limit===10?translate("Show all ","展開全部 ")+entries.length+translate(" regions"," 個地區"):translate("Show top ten","只看前十個"),()=>{limit=limit===10?entries.length:10;table()},"more"));
    breakdown.append(el("p",translate("Select up to three regions. Replace swaps the third. Three-month changes compare consecutive three-month totals. A dash indicates missing data or a zero base.","點國名查看走勢。最多同時比較三條線，按「替換」會換掉第三條線。近 3 月增幅以最近三個月合計和先前三個月比較。破折號代表缺值、期間不足或分母為零。"),"subtle"));
  }
  function drawPlot(){
    const begin=Math.max(0,end-span+1);
    const dates=months.slice(begin,end+1);
    const series=selected.map(id=>({
      label:label(id),values:scale(find(id).values.slice(begin,end+1).map(value),indexed)
    }));
    const unitText=indexed?translate("First month = 100","首月 = 100"):unit;
    function read(i:number){
      cursor.replaceChildren(el("span",dates[i]+" · "+unitText));
      series.forEach((s,k)=>{
        const n=s.values[i];
        const text=el("span",s.label+" "+(n!=null && n>0 && n<0.005?"<0.01":fmt(n,indexed||!bio?2:0)));
        text.style.color=colors[k];cursor.append(text);
      });
    }
    read(dates.length-1);
    plot(chart,series,dates,unitText,read);
    const missing=series.filter(s=>s.values.includes(null));
    note.textContent=(dates.length<span?translate("Available for ","可用期間共 ")+dates.length+translate(" months. "," 個月。"):"")+
      (indexed?translate("Each line starts at 100. A missing or zero first value prevents indexing.","每條線以畫面首月為 100。首月缺值或為零時不畫該線。"):"")+
      (missing.length?" "+missing.map(s=>s.label).join("、")+translate(" has gaps in the series."," 有缺值，圖中保留斷點。"):"");
  }
  function draw(){
    navigation();
    const world=find("ALL"), current=find(focus);
    const inbound=metrics[metric]==="imports"||metrics[metric]==="equipmentIn";
    const equipment=metrics[metric]==="equipmentIn"||metrics[metric]==="exports";
    shifts.replaceChildren();
    if(!bio){
      const moves=tradeChanges(rows,end);
      if(moves.length){
        shifts.append(el("h3",translate("Largest changes in trade value","貿易金額變動焦點")),
          el("p",translate("Monthly move of at least 25% and at least 2% of the current total. Ranked by absolute change in value.",
          "篩選月變動至少 25% 且當月占比至少 2% 的地區，依金額變動絕對值排序。"),"subtle"));
        for(const m of moves.slice(0,3)){
          const a=action("",()=>{choose(m.id);top.scrollIntoView({block:"start"})});
          a.append(el("b",label(m.id)),el("span",show(m.previous)+" → "+show(m.current)+" "+unit),el("strong",rate(m.move)));
          shifts.append(a);
        }
      }
    }
    if(!bio)renderFlow(routes,rows,end,reporter,inbound,months[end],equipment?translate("Chip equipment","半導體製造設備"):translate("Chips","積體電路"),unit,label,show,
      id=>{choose(id);top.scrollIntoView({block:"start"})});
    const summaryStats=changes(current,world,end), globalStats=changes(world,world,end);
    const {up,down,flat}=direction(rows,end);
    global.textContent=en?worldName+" · "+measure(globalStats.value)+" ("+rate(globalStats.mom)+" MoM). Across comparable locations, "+up+" rose, "+down+" fell and "+flat+" were unchanged.":worldName+"　"+measure(globalStats.value)+"，較上月"+compare(globalStats.mom)+"。"+
      "可比較地區有 "+up+" 個上升、"+down+" 個下降、"+flat+" 個持平。";
    summary.replaceChildren();
    for(const [key,v] of [[label(focus)+" · "+unit,show(summaryStats.value)],[translate("MoM","月增率"),rate(summaryStats.mom)],
      [translate("YoY","年增率"),rate(summaryStats.yoy)],[translate("Last 3m vs prior 3m","近 3 月 vs 前 3 月"),rate(summaryStats.quarter)]]){
      const block=el("div");block.append(el("span",key),el("strong",v));summary.append(block);
    }
    legend.replaceChildren();
    selected.forEach((id,i)=>{
      const b=action(label(id),()=>choose(id));
      b.setAttribute("aria-pressed",String(focus===id));b.style.setProperty("--series",colors[i]);
      b.style.setProperty("--dash",["solid","dashed","dotted"][i]);
      legend.append(b);
    });
    const solo=action(selected.length===1?translate("Add ","加入")+base+translate(" comparison","對照"):translate("Only ","單看")+label(focus),()=>{
      selected=selected.length===1?[focus,focus==="ALL"?(bio?"Taiwan":eu?"TW":"5830"):"ALL"]:[focus];draw();
    },"solo");
    if(selected.length===1&&focus==="ALL")solo.textContent=translate("Add Taiwan","加入台灣對照");
    legend.append(solo);
    drawPlot();
    const {value:v,mom,yoy,quarter,share}=summaryStats;
    const place=label(focus);
    if(en){
      const cross=selected.filter(id=>id!=="ALL").map(id=>label(id)+" "+rate(changes(find(id),world,end).mom));
      const subject=bio?place+" · "+titles[metric]:titles[metric]+" · "+place;
      const note=bio?"First posting may differ from study start. Multinational studies count once in the global total.":
        (equipment?"HS 848620":"HS 8542")+" · "+(eu?(inbound?"Imports, CIF":"Exports, FOB"):(inbound?"General imports, customs value":"Exports, FAS"))+". Value changes can reflect prices, timing or product mix.";
      report.replaceChildren(el("h3",months[end]+" · "+subject),el("p",measure(v)+" · "+rate(mom)+" MoM · "+rate(yoy)+" YoY"+(focus==="ALL"?"":" · "+rate(share,false)+" of "+base)),
        ...(cross.length>1?[el("p","Month on month · "+cross.join(" / "),"peers")]:[]),el("p",note,"subtle"));
      if(quarter!==null)report.append(el("p",months[end-2]+" to "+months[end]+" vs "+months[end-5]+" to "+months[end-3]+" · "+rate(quarter),"subtle"));
    }else{
    const subject=bio?(metric?"新公開的介入性研究":"新公開的研究登錄"):titles[metric]+"額";
    const directionText=focus==="ALL"?worldName:bio?"列有"+place+"研究地點的紀錄":inbound?"來自"+place+"的進口額":"銷往"+place+"的出口額";
    const lines = [v===null?place+"當月缺少單獨列報的數值。":directionText+"為 "+measure(v)+
      (focus==="ALL"?"":"，占"+base+rate(share,false))+"。"];
    if(mom!==null && quarter!==null){
      const divergent=mom*quarter<0;
      lines.push("當月較前月"+compare(mom)+(divergent?"，但":"，")+
        "近三個月合計較前三個月"+compare(quarter)+"。");
    }
    if(yoy!==null && globalStats.yoy!==null && focus!=="ALL"){
      const delta=yoy-globalStats.yoy;
      lines.push(translate("YoY","年增率")+(Math.abs(delta)<0.05?"與"+base+"相近":(delta>0?"高於":"低於")+base+" "+fmt(Math.abs(delta),1)+" 個百分點")+"。");
    }
    const peers=selected.filter(id=>id!=="ALL").map(id=>({id, ...changes(find(id),world,end)}));
    const movement=peers.filter(p=>p.mom!==null).map(p=>label(p.id)+" "+rate(p.mom));
    const cross=movement.length>=2?"同月比較　"+movement.join("　／　"):"";
    const startOfQuarter = months[end-2];
    const endOfQuarter = months[end];
    report.replaceChildren(el("h3",months[end]+"　"+subject),el("p",lines.join("")),
      ...(cross ? [el("p",cross+"（月增率）","peers")] : []),
      el("p",bio?"地點採本次擷取時的登錄內容。首次公開的月份和實際開始月份可能不同，跨國研究在全球只計一次。":
        (equipment?"HS 848620":"HS 8542")+" · "+(eu?(inbound?"歐盟外進口，CIF。":"歐盟對外出口，FOB。"):(inbound?"一般進口，海關估價。":"出口，F.A.S. 估價。"))+"金額會隨單價、品項和交貨時點改變，無法單憑金額推算出貨量。","subtle"));
    if(quarter!==null)report.append(el("p","近 3 月為 "+startOfQuarter+" 至 "+endOfQuarter+"，對照 "+months[end-5]+" 至 "+months[end-3]+"。","subtle"));
    }
    const tab=el("table"), body=el("tbody");
    tab.append(head([translate("Month","月份"),...selected.map(label)]),body);
    const begin=Math.max(0,end-span+1);
    for(let i=end;i>=begin;i--){
      const row=el("tr");row.append(el("th",months[i]));
      for(const id of selected)row.append(el("td",fmt(find(id).values[i])));
      body.append(row);
    }
    monthly.replaceChildren(el("p",translate("Raw unit · ","原始單位為")+rawUnit+translate(". CSV includes all 24 months.","。CSV 含完整 24 個月。")),tab);
    for(const [name,set] of [[translate("selected regions","所選地區"),selected.map(find)],[translate("all regions","全部地區"),rows]] as const) {
      monthly.append(action(translate("Download ","下載")+name+" CSV",()=>saveCSV(data.kind+"-"+metrics[metric]+"-"+months.at(-1)+".csv",
        [[translate("Month","月份"),translate("Measure","指標"),translate("regions","地區"),translate("Source name","來源名稱"),translate("Unit","單位"),translate("Value","數值"),translate("MoM %","月增率 %"),translate("YoY %","年增率 %"),translate("Three months %","近三月 %"),translate("Share of ","占")+base+" %",translate("Retrieved","擷取日"),translate("Source","出處")],
         ...set.flatMap(row=>months.map((m,i)=>{
           const c=changes(row,world,i);
           return [m,titles[metric],label(row.id),data.names[row.id]??row.id,rawUnit,c.value,c.mom,c.yoy,c.quarter,c.share,data.fetched.slice(0,10),data.source];
         }))]),"more"));
    }
    table();
    const link=el("a",bio?"ClinicalTrials.gov API v2":eu?"Eurostat · Comext DS-045409":"U.S. Census · "+(inbound?"GEN_VAL_MO":"ALL_VAL_MO"));
    link.href=bio||eu?source:source+(inbound?"imports":"exports")+"/hs/variables.html";
    if(en){
      hint.replaceChildren(el("p","Retrieved "+data.fetched.slice(0,10)+(bio?" · Registry version "+data.version?.slice(0,10):"")+" · Last complete month "+months.at(-1)),
        el("p",bio?"First postings by location. Each study counts once per country and once globally, even without a location. Country shares overlap. EU27 is deduplicated and excluded from the direction counts.":
          eu?"Trade outside the EU27 only. Unallocated values remain in the total. Do not sum EU and US reports of the same trade.":"US trade by commodity. World totals include undisclosed amounts. Missing country rows remain blank."),
        el("p","Change = (value ÷ baseline − 1) × 100%. Shares use the corresponding global or extra-EU total. Movement counts omit regions with two zeros or missing observations."),link,el("p",data.credit));
      return;
    }
    const stamp=el("p","資料擷取於 "+data.fetched.slice(0,10)+(bio?"，登錄版本 "+data.version?.slice(0,10):"")+"。最新完整月份為 "+months.at(-1)+"。");
    hint.replaceChildren(stamp,el("p",bio?
      "以 StudyFirstPostDate 分月，以 LocationCountry 分組。同一登錄、同一國家只計一次。無地點資訊的紀錄仍納入全球，跨國占比不能相加。各國已完整查詢且沒有符合的登錄才顯示 0。介入性研究只收錄明列 INTERVENTIONAL 的紀錄。歐盟 27 國另行去重計算，與個別會員國重疊，不列入升降地區數。":eu?
      "歐盟 27 國作為同一申報方，排除成員之間的交易。占比以官方對外合計為分母，未分類、特殊與未公開項目不分攤給個別國家。歐元與美元分開呈現，請勿將兩方同一交易加總。":
      "只比較美國與各地區的單一商品往來。全球金額來自美國全部貿易夥伴的官方合計。逐月核對國別加總，排除洲別及經濟組織合計列。沒有單獨列報的地區保留缺值。"),
      el("p","月增率和年增率分別以一個月、十二個月前為基準。變動率 =（當期合計 ÷ 基準期合計 − 1）× 100%。占比 = 當月數值 ÷ 當月"+base+"合計。升降統計限兩期都有紀錄，排除兩期均為零的地區。"),
      link,el("p",data.credit));
  }
  draw();
  new ResizeObserver(drawPlot).observe(chart);
}
startDesk();
if(area==="filings")startPulse(root.dataset.kind==="bio");
if(area==="trends")try {start()} catch (error) {
  console.error("Radar data unavailable",error instanceof Error?error.name:"unknown");
  root.textContent=translate("Monthly data could not be verified. Try again later.","這份月報的資料不完整，已停止顯示圖表。請稍後再試。");
}
