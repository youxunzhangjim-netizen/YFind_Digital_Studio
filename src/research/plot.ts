import {english} from './edition';
import type { Amount } from "../engine/radarTrends";

export const colors=["#eac383","#8acabb","#aabbe9"];
const axis="#afbeb5", grid="#3d493f", tickCount=4, inset=12, header=16, footer=34;
type Series = {label:string, values: Amount[]};
function svg(tag:string,attrs:Record<string,number|string>,content?:string) {
  const el=document.createElementNS("http://www.w3.org/2000/svg",tag);
  for(const [k,v] of Object.entries(attrs)) el.setAttribute(k,String(v));
  if(content!==undefined)el.textContent=content;
  return el;
}
export function plot(host:HTMLElement,series:Series[],months:string[],unit:string,select:(i:number)=>void) {
  const width=host.clientWidth, compact=width<520, height=compact?222:272;
  const values=series.flatMap(s=>s.values).filter((n):n is number=>n!==null);
  if (!values.length || !width) {
    host.textContent=english?"No values to plot. Try actual values or a different region.":"這段期間缺少可繪製的值，請改用實際數值或選擇其他市場。";
    return;
  }
  const ceiling=Math.max(...values,1);
  const step=10**Math.floor(Math.log10(ceiling/tickCount));
  const max=Math.ceil(ceiling/tickCount/step)*step*tickCount;
  const format=(n:number)=>n.toLocaleString("en-US",{maximumFractionDigits:2});
  const left=Math.max(44,format(max).length*8+14), right=width-inset;
  const x=(i:number)=>left+(right-left)*i/(months.length-1);
  const y=(n:number)=>header+(height-footer-header)*(1-n/max);
  const chart=svg("svg",{viewBox:"0 0 "+width+" "+height,width,height,role:"img",
    "aria-label":english?series.map(s=>s.label).join(", ")+", "+months[0]+" to "+months.at(-1)+", "+unit+". Values in the monthly table.":series.map(s=>s.label).join("、")+"，"+months[0]+" 至 "+months.at(-1)+"，"+unit+"。詳細數值在逐月明細表。",
    "stroke-width":1,"stroke-linecap":"round","stroke-linejoin":"round","stroke-miterlimit":2});
  for(let i=0;i<=tickCount;i++) {
    const amount=max*i/tickCount;
    chart.append(svg("line",{x1:left,x2:right,y1:y(amount),y2:y(amount),stroke:grid}),
      svg("text",{x:left-inset,y:y(amount)+4,"text-anchor":"end",fill:axis},format(amount)));
  }
  const ticks=compact?3:Math.min(6,months.length);
  for(let j=0;j<ticks;j++) {
    const i=Math.round(j*(months.length-1)/(ticks-1));
    chart.append(svg("text",{x:x(i),y:height-8,fill:axis,"text-anchor":j===ticks-1?"end":j===0?"start":"middle"},months[i]));
  }
  series.forEach(({values},k)=>{
    let path="", move=true;
    values.forEach((n,i)=>{
      if(n===null) {move=true;return}
      path+=(move?"M":"L")+x(i)+" "+y(n);move=false;
    });
    chart.append(svg("path",{d:path,stroke:colors[k],fill:"none","stroke-width":2.2,"stroke-dasharray":["none","7 4","2 4"][k]}));
    values.forEach((n,i)=>{
      if(n!==null && (i===values.length-1 || (values[i-1]==null && values[i+1]==null)))
        chart.append(svg("circle",{cx:x(i),cy:y(n),r:3.4,fill:colors[k]}));
    });
  });
  const line=svg("line",{x1:right,x2:right,y1:header,y2:y(0),stroke:axis,"stroke-dasharray":"2 4"});
  chart.append(line);
  function highlight(i:number) {
    line.setAttribute("x1",String(x(i)));line.setAttribute("x2",String(x(i)));select(i);
  }
  chart.addEventListener("pointermove",event=>{
    const px=(event as PointerEvent).clientX-chart.getBoundingClientRect().left;
    highlight(Math.max(0,Math.min(months.length-1,Math.round((px-left)/(right-left)*(months.length-1)))));
  });
  chart.addEventListener("pointerleave",()=>highlight(months.length-1));
  host.replaceChildren(chart);
}
