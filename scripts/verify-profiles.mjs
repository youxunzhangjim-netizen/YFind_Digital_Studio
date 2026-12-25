import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { mkdirSync, readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const registry=JSON.parse(readFileSync('src/engine/watchlist.2026-12.json','utf8'));
const live=process.argv.includes('--live');
const prefix=live?'https://yfindstudio.com/research/':pathToFileURL(resolve('public/research')+'/').href;
const browser=await chromium.launch();
const out='reports/research';
mkdirSync(out,{recursive:true});
const failures=[];
async function verify(kind,width,lang){
  const base=prefix+(kind==='bio'?'biotech-diff':'semidiff')+'-radar'+(live?'':'.html');
  const page=await browser.newPage({viewport:{width,height:920}});
  page.on('pageerror',e=>failures.push(String(e)));
  page.on('console',m=>{if(m.type()==='error')failures.push(m.text())});
  const language=lang==='en'?'':'&lang=zh-TW';
  await page.goto(base+'?tab=companies'+language);
  const scope=page.locator('.scope-note');
  await scope.locator('summary').click({timeout:7000});
  assert.deepEqual(await scope.locator('dd').allTextContents(),registry[kind].map(g=>g.target+' / '+g.target));
  const groups=registry[kind];
  for(const g of groups){
    await page.locator('.market-search select').selectOption(g.group);
    const more=page.locator('.directory button');
    while(await more.isVisible())await more.click();
    assert.equal(await page.locator('.directory .issuer-row').count(),g.target);
  }
  const all=groups.flatMap(g=>g.published);
  const examples=kind==='bio'?['ROG.SW','207940.KS','NUVL','4502.T','SOBI.ST','4568.T','6446','MRK.DE']:['QRVO','ASML','2330','2303','005930.KS'];
  const items=live?examples:all;
  for(const ticker of items){
    await page.goto(base+'?company='+ticker+language);
    const result=await page.evaluate(()=>{
      const desk=document.querySelector('#desk');
      const heading=desk?.querySelector('.issuer-title');
      return {name:heading?.innerText,hrefs:desk?.querySelectorAll('.company-block a[href^="https:"]').length,
        figures:desk?.querySelectorAll('td:not(:empty),.account-lines dd:not(:empty)').length,
        overflow:document.documentElement.scrollWidth>innerWidth+1,
        bad:[...document.querySelectorAll('.table-scroll')].filter(t=>t.scrollWidth>t.clientWidth+1).map(t=>t.scrollWidth-t.clientWidth),
        invalid:/NaN|undefined|Infinity/.test(desk?.innerText??'')};
    });
    if(!result.name?.includes(ticker)||!result.hrefs||!result.figures||result.overflow||result.invalid||result.bad.length)
      failures.push([kind,width,ticker,result]);
    if(examples.includes(ticker))await page.screenshot({path:out+'/profile-'+ticker+'-'+width+'.png'});
  }
  console.log(kind,lang,width,items.length,'profiles',failures.length,'issues');
  await page.close();
}
try{
  for(const kind of ['bio','semi'])await Promise.all([verify(kind,390,'zh'),verify(kind,1440,'en')]);
  if(failures.length)console.log(failures.slice(0,10));
  assert.equal(failures.length,0);
}finally{await browser.close()}
