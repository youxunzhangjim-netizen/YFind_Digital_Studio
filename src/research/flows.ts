import {english} from './edition';
import { flowSplit, type Point } from "../engine/radarTrends";

const NS="http://www.w3.org/2000/svg", W=240, stroke=1, gap=12, row=40;
const color=["#e4c084","#a9cfc0","#84b39f","#699682","#597b6d","#42564e"];
function path(d:string,fill:string){
  const item=document.createElementNS(NS,"path");
  item.setAttribute("d",d); item.setAttribute("fill",fill);
  return item;
}

export function renderFlow(host:HTMLElement,rows:Point[],end:number,reporter:string,
  inbound:boolean,month:string,product:string,unit:string,label:(id:string)=>string,
  show:(value:number)=>string,choose:(id:string)=>void){
  const entries=flowSplit(rows,end);
  const grid=document.createElement("div");grid.className="route-grid"+(inbound?" inbound":"");
  const main=document.createElement("strong");main.textContent=reporter;
  const caption=document.createElement("h3");
  caption.textContent=month+"　"+product+" · "+(english?(inbound?" imports by origin":" exports by destination"):inbound?"進口來源":"出口去向");
  const ribbon=document.createElementNS(NS,"svg");
  const height=entries.length*row;
  // Match the CSS grid rows even when SVG intrinsic aspect ratio would stretch it.
  ribbon.style.height=height+"px";
  ribbon.setAttribute("viewBox",[0,0,W,height].join(" "));
  ribbon.setAttribute("preserveAspectRatio","none");
  ribbon.setAttribute("aria-hidden","true");
  ribbon.setAttribute("stroke-linejoin","round");
  ribbon.setAttribute("stroke-linecap","round");
  ribbon.setAttribute("stroke-miterlimit","2");
  const list=document.createElement("div");
  const capacity=Math.min(height-(entries.length+1)*gap,(row-4)/Math.max(...entries.map(x=>x.share)));
  let y=(height-capacity)/2;
  entries.forEach((part,i)=>{
    const band=capacity*part.share;
    const y2=(i+.5)*row-band/2;
    const bend=W*.48;
    const d="M0 "+y+" C"+bend+" "+y+" "+(W-bend)+" "+y2+" "+W+" "+y2+
      " v"+band+" C"+(W-bend)+" "+(y2+band)+" "+bend+" "+(y+band)+" 0 "+(y+band)+" Z";
    const branch=path(d,color[i]);ribbon.append(branch);
    y+=band;
    const link=document.createElement("button");
    link.type="button";
    const name=part.id==="REST"?(english?"Other":"其他合計"):label(part.id);
    const share=(part.share*100).toFixed(1)+"%";
    link.title=(inbound?name+" → "+reporter:reporter+" → "+name)+" · "+show(part.value)+" "+unit+" · "+share;
    link.setAttribute("aria-label",link.title);
    for(const txt of [name,show(part.value),share]){
      const cell=document.createElement("span");cell.textContent=txt;link.append(cell);
    }
    if(part.id==="REST")link.disabled=true;
    else link.onclick=()=>choose(part.id);
    list.append(link);
  });
  const axis=path("M0 "+((height-capacity)/2)+"h"+stroke+"v"+capacity+"H0Z","#e4c084");
  ribbon.append(axis);
  grid.append(main,ribbon,list);
  const text=document.createElement("p");text.className="subtle";
  text.textContent=english?reporter+" · "+unit+". Band width shows trade share. Other includes unallocated amounts. Select a partner to see the series.":(inbound?"各地 → "+reporter:reporter+" → 各地")+"　金額以"+unit+"計。線寬按占比繪製，其他合計含未單列項目。選擇地區可查看走勢。";
  host.replaceChildren(caption,text,grid);
}
