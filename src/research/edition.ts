import names from './taiwanNames.json';
export const taiwanNames:Record<string,string>=names;
export const params=new URLSearchParams(location.search);
export const english=!params.get('lang')?.toLowerCase().startsWith('zh');
export const t=(en:string,zh:string)=>english?en:zh;
export const bio=document.querySelector('#trends')?.getAttribute('data-kind')==='bio';
export const area=params.has('company')?'company':
  params.has('view')||params.has('filed')||['#pulse','#filings'].includes(location.hash)?'filings':
  params.has('market')||params.has('series')||params.has('country')||location.hash==='#trends'?'trends':
  params.get('tab')??'home';
export function href(tab:string,entry?:string){
  const args=new URLSearchParams();
  if(!english)args.set('lang','zh-TW');
  if(tab==='company'&&entry)args.set('company',entry);
  else if(tab!=='home')args.set('tab',tab);
  return location.pathname+(args.size?'?'+args:'');
}
export function el<K extends keyof HTMLElementTagNameMap>(tag:K,content='',cls=''){
  const node=document.createElement(tag);
  if(content)node.textContent=content;
  if(cls)node.className=cls;
  return node;
}
export function link(label:string,url:string,cls=''){
  const a=el('a',label,cls);a.href=url;
  if(url.startsWith('https://')){a.target='_blank';a.rel='noopener noreferrer'}
  return a;
}
export const num=(v:number,d=1)=>v.toLocaleString('en-US',{maximumFractionDigits:d});
export const change=(n:number|null,unit='%')=>n===null?'—':(n>0?'+':'')+num(n)+unit;
export const title=(x:string)=>x.replace(/\b(inc\.?|co\.?|ltd\.?|corp\.?|plc|corporation|incorporated)\s*$/i,'').replace(/[, .]+$/,'')||x;
