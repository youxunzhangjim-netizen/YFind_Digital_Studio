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
  const reporter=eu?"歐盟":"美國", base=eu?"歐盟對外":"全球", worldName=bio?"全球登錄":eu?"歐盟對外合計":"美國對全球";
  const titles=bio?["首次公開登錄 · 全部研究","首次公開登錄 · 介入性研究"]:["半導體製造設備出口","積體電路進口","半導體製造設備進口","積體電路出口"].map(t=>reporter+t);
  const rawUnit=bio?"筆":eu?"歐元":"美元", unit=bio?"筆":"百萬"+rawUnit;
  const source=bio?"https://clinicaltrials.gov/data-api/api":eu?"https://ec.europa.eu/eurostat/databrowser/view/DS-045409/default/table?lang=en":"https://api.census.gov/data/timeseries/intltrade/";
  const labels=new Map<string,{label:string,iso:string}>();
  const label=(id:string)=>{
    if(!labels.has(id))labels.set(id,id==="ALL"?{label:worldName,iso:""}:display(data.names[id]??id));
    return labels.get(id)!.label;
  };
  const value=(n:Amount)=>n==null?null:bio?n:n/1e6;
  const show=(n:Amount)=>n!==null && !bio && n>0 && n<10000?"<0.01":fmt(value(n),bio?0:2);
  const measure=(n:Amount)=>n===null?"缺值":show(n)+" "+unit;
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
  const tableHeading=el("h3","各國與地區");
  const guide=el("p","左右滑動查看年增率與占比。點選地區名稱查看走勢。","subtle mobile-tip");
  details.append(el("summary","逐月明細與下載"),monthly);
  method.append(el("summary","資料來源與計算方式"),hint);
  const windowOptions=[6,12,24];
  const chooseMetric=field("觀察項目",titles,metric,i=>{
    metric=i;rows=observations(data,months,metrics[i]);limit=10;
    selected=selected.filter(id=>find(id));
    if(!selected.length)selected=["ALL"];
    if(!selected.includes(focus))focus=selected[0];
    draw();
  });
  const chooseEnd=field("截至月份",months.slice(5).reverse(),0,i=>{end=months.length-1-i;draw()});
  const period=field("期間",windowOptions.map(x=>x+" 個月"),1,i=>{span=windowOptions[i];draw()});
  const type=field("縱軸",[unit,"首月 = 100"],0,i=>{indexed=i===1;draw()});
  menu.append(chooseMetric,chooseEnd,period,type);
  const routes=el("div","","route-block"), markets=el("nav","","trend-markets");
  const top=el("div","","trend-title");
  top.append(el("h2","完整月報 · "+months.at(-1)),el("span","資料擷取 "+data.fetched.slice(0,10)));
  const controls=el("div","","trend-search");
  search.type="search";search.placeholder="搜尋國家、地區或代碼";search.setAttribute("aria-label",search.placeholder);
  search.oninput=()=>{query=search.value.trim().toLowerCase().replaceAll("臺","台").replace(/^(韓國|韩国|南韩|大韓民國|south korea|대한민국)$/,"南韓");limit=10;table()};
  controls.append(search,field("排序",["當月數值","月增率","年增率","近三月變化","名稱"],0,i=>{order=i;limit=10;table()}),count);
  root.replaceChildren(top,markets,menu,global,summary,legend,chart,cursor,note,report,routes,details,tableHeading,controls,guide,breakdown,method);
  root.setAttribute("aria-labelledby","trend-heading");top.firstElementChild!.id="trend-heading";
  report.setAttribute("aria-live","polite");
  for(const region of [monthly,breakdown]){region.tabIndex=0;region.setAttribute("role","region")}
  monthly.setAttribute("aria-label","所選地區的每月資料");breakdown.setAttribute("aria-label","各國比較表，可橫向捲動");
  function navigation(){
    markets.setAttribute("aria-label",bio?"常用地區組合":"申報市場");
    markets.replaceChildren();
    if (bio) {
      for(const [name,ids] of [["台日韓",["Taiwan","Japan","South Korea"]],["美國與歐盟",["United States","EU27"]],["歐盟主要地點",["Germany","France","Spain"]]] as const) {
        const link=action(name,()=>{selected=ids.filter(id=>find(id));focus=selected[0];draw()});
        link.setAttribute("aria-pressed",String(ids.join()===selected.join()));
        markets.append(link);
      }
    } else {
      for(const [market,title] of [["us","美國 · 美元"],["eu","歐盟對外 · 歐元"]]){
        const link=el("a",title);
        const partner=selected.length===1 && focus!=="ALL"?display(data.names[focus]??focus).iso:"";
        link.href="?market="+market+"&series="+metrics[metric]+(partner?"&country="+partner:"")+"#trends";
        if(eu===(market==="eu"))link.setAttribute("aria-current","page");
        markets.append(link);
      }
      const jump=action("查看流向圖",()=>routes.scrollIntoView({block:"start"}),"flow-jump");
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
    t.append(head(["國家／地區",months[end]+" · "+unit,"月增率","年增率","近 3 月增幅","占"+base,"比較"]),body);
    for(const row of [world,...entries.slice(0,limit)]){
      const {id}=row;
      const tr=el("tr"), name=el("th");name.scope="row";
      const title=action(label(id),()=>{choose(id);top.scrollIntoView({block:"start"})},"market");
      title.title="查看"+label(id)+"走勢";name.append(title);tr.append(name);
      const c=changes(row,world,end);
      for(const s of [show(c.value),rate(c.mom),rate(c.yoy),rate(c.quarter),rate(c.share,false)])tr.append(el("td",s));
      const cell=el("td"), idx=selected.indexOf(id);
      const add=action(idx<0?(selected.length===3?"替換":"加入"):"移除",()=>{
        if(idx<0){if(selected.length===3)selected.pop();selected.push(id);focus=id}else {selected.splice(idx,1);if(id===focus)focus=selected[0]}
        draw();
      });
      add.disabled=idx>=0&&selected.length===1;
      if(idx<0&&selected.length===3)add.title="以"+label(id)+"替換"+label(selected[2]);
      add.setAttribute("aria-label",add.textContent+label(id));cell.append(add);tr.append(cell);
      if(id===focus)tr.className="is-focus";
      body.append(tr);
    }
    count.textContent=entries.length+" 個"+(bio?"地區或組合":"地區");
    breakdown.replaceChildren(t);
    if(!entries.length)breakdown.append(el("p","沒有符合的地區。請試試中文名稱、英文名稱或兩碼代碼。"));
    if(entries.length>10)breakdown.append(action(limit===10?"展開全部 "+entries.length+" 個地區":"只看前十個",()=>{limit=limit===10?entries.length:10;table()},"more"));
    breakdown.append(el("p","點國名查看走勢。最多同時比較三條線，按「替換」會換掉第三條線。近 3 月增幅以最近三個月合計和先前三個月比較。破折號代表缺值、期間不足或分母為零。","subtle"));
  }
  function drawPlot(){
    const begin=Math.max(0,end-span+1);
    const dates=months.slice(begin,end+1);
    const series=selected.map(id=>({
      label:label(id),values:scale(find(id).values.slice(begin,end+1).map(value),indexed)
    }));
    const unitText=indexed?"首月 = 100":unit;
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
    note.textContent=(dates.length<span?"可用期間共 "+dates.length+" 個月。":"")+
      (indexed?"每條線以畫面首月為 100。首月缺值或為零時不畫該線。":"")+
      (missing.length?" "+missing.map(s=>s.label).join("、")+" 有缺值，圖中保留斷點。":"");
  }
  function draw(){
    navigation();
    const world=find("ALL"), current=find(focus);
    const inbound=metrics[metric]==="imports"||metrics[metric]==="equipmentIn";
    const equipment=metrics[metric]==="equipmentIn"||metrics[metric]==="exports";
    if(!bio)renderFlow(routes,rows,end,reporter,inbound,months[end],equipment?"半導體製造設備":"積體電路",unit,label,show,
      id=>{choose(id);top.scrollIntoView({block:"start"})});
    const summaryStats=changes(current,world,end), globalStats=changes(world,world,end);
    const {up,down,flat}=direction(rows,end);
    global.textContent=worldName+"　"+measure(globalStats.value)+"，較上月"+compare(globalStats.mom)+"。"+
      "可比較地區有 "+up+" 個上升、"+down+" 個下降、"+flat+" 個持平。";
    summary.replaceChildren();
    for(const [key,v] of [[label(focus)+" · "+unit,show(summaryStats.value)],["月增率",rate(summaryStats.mom)],
      ["年增率",rate(summaryStats.yoy)],["近 3 月 vs 前 3 月",rate(summaryStats.quarter)]]){
      const block=el("div");block.append(el("span",key),el("strong",v));summary.append(block);
    }
    legend.replaceChildren();
    selected.forEach((id,i)=>{
      const b=action(label(id),()=>choose(id));
      b.setAttribute("aria-pressed",String(focus===id));b.style.setProperty("--series",colors[i]);
      b.style.setProperty("--dash",["solid","dashed","dotted"][i]);
      legend.append(b);
    });
    const solo=action(selected.length===1?"加入"+base+"對照":"單看"+label(focus),()=>{
      selected=selected.length===1?[focus,focus==="ALL"?(bio?"Taiwan":eu?"TW":"5830"):"ALL"]:[focus];draw();
    },"solo");
    if(selected.length===1&&focus==="ALL")solo.textContent="加入台灣對照";
    legend.append(solo);
    drawPlot();
    const {value:v,mom,yoy,quarter,share}=summaryStats;
    const place=label(focus);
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
      lines.push("年增率"+(Math.abs(delta)<0.05?"與"+base+"相近":(delta>0?"高於":"低於")+base+" "+fmt(Math.abs(delta),1)+" 個百分點")+"。");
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
    const tab=el("table"), body=el("tbody");
    tab.append(head(["月份",...selected.map(label)]),body);
    const begin=Math.max(0,end-span+1);
    for(let i=end;i>=begin;i--){
      const row=el("tr");row.append(el("th",months[i]));
      for(const id of selected)row.append(el("td",fmt(find(id).values[i])));
      body.append(row);
    }
    monthly.replaceChildren(el("p","原始單位為"+rawUnit+"。CSV 含完整 24 個月。"),tab);
    for(const [name,set] of [["所選地區",selected.map(find)],["全部地區",rows]] as const) {
      monthly.append(action("下載"+name+" CSV",()=>saveCSV(data.kind+"-"+metrics[metric]+"-"+months.at(-1)+".csv",
        [["月份","指標","地區","來源名稱","單位","數值","月增率 %","年增率 %","近三月 %","占"+base+" %","擷取日","出處"],
         ...set.flatMap(row=>months.map((m,i)=>{
           const c=changes(row,world,i);
           return [m,titles[metric],label(row.id),data.names[row.id]??row.id,rawUnit,c.value,c.mom,c.yoy,c.quarter,c.share,data.fetched.slice(0,10),data.source];
         }))]),"more"));
    }
    table();
    const link=el("a",bio?"ClinicalTrials.gov API v2":eu?"Eurostat · Comext DS-045409":"U.S. Census · "+(inbound?"GEN_VAL_MO":"ALL_VAL_MO"));
    link.href=bio||eu?source:source+(inbound?"imports":"exports")+"/hs/variables.html";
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
startPulse(root.dataset.kind==="bio");
try {start()} catch (error) {
  console.error("Radar data unavailable",error instanceof Error?error.name:"unknown");
  root.textContent="這份月報的資料不完整，已停止顯示圖表。請稍後再試。";
}
