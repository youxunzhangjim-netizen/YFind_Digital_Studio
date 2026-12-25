import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const out='reports/pulse';fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch();
const live=process.argv.includes('--live');
const local=process.argv.includes('--dist')?'dist':'public';
try{
 for(const [which,name] of [['semi','semidiff-radar'],['bio','biotech-diff-radar']]){
  for(const w of [1280,390,320]){
   const errors=[];
   const page=await browser.newPage({viewport:{width:w,height:900},deviceScaleFactor:1});
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   page.on('pageerror',e=>errors.push(String(e)));
   const file='research/'+name+'.html';
   await page.goto((live?'https://yfindstudio.com/'+file.slice(0,-5):pathToFileURL(path.resolve(local,file)).href)+'?tab=filings&lang=zh-TW',{waitUntil:'load'});
   const root=page.locator('#pulse');
   const shot=async(mode)=>{if(w!==320)await page.screenshot({path:out+'/'+which+w+mode+'.png'})};
   const check=async()=>{
     const overflow=await root.evaluate(x=>Array.from(x.querySelectorAll('div,table,tr,td,th,select,svg,button')).filter(n=>n.getBoundingClientRect().right>window.innerWidth+1 || n.getBoundingClientRect().left<0).map(n=>[n.tagName,n.className,n.textContent.slice(0,50)]));
     assert.deepEqual(overflow,[]);
     assert.deepEqual(errors,[]);
   };
   await shot('home');await check();
   assert.equal(await root.locator('.pulse-metric').count(),2);
   assert.equal(await root.isVisible(),true);
   const tabs=root.locator('.pulse-tabs button');
   const search=root.locator('input');
   await tabs.nth(1).click();
   await root.locator('.pulse-fields select').selectOption({index:2});
   await check();await shot('reports');
   const before=await root.locator('.pulse-fields span').textContent();
   await search.fill(which==='semi'?'AMD':'MRNA');
   await check();
   if(await root.locator('.pulse-fields select').inputValue()==='2026-11'){
    assert.equal(await root.locator('tbody tr td:nth-child(3) a').count(),1);
    assert.match(await root.locator('tbody tr td:nth-child(3) a').getAttribute('href'),/^https:\/\/www.sec.gov\/Archives\/edgar/);
   }
   await tabs.nth(2).click(); await check();
   await tabs.last().click();await check();await shot('sales');
   await search.fill(which==='semi'?'台積電':'藥華藥');
   assert.equal(await root.locator('tbody tr td:nth-child(2)').count(),1);
   await page.locator('#mast').getByText('English',{exact:true}).click();
   await page.locator('html[lang="en"] .pulse-tabs').waitFor();await check();await tabs.nth(1).click();await check();
   if(which==='bio'){
    await root.locator('details').filter({has:page.locator('.pulse-locations')}).locator('summary').click();
    await root.locator('.pulse-locations select').selectOption('Taiwan');
    await check();
   }
   await root.locator('.pulse-menu a').click();
   assert.equal(new URL(page.url()).searchParams.get('tab'),'trends');
   await page.locator('#trends .trend-plot svg').waitFor({state:'visible'});
   assert.equal(await page.locator('#trends .trend-plot svg').count(),1);
   console.log(which,w,before,'ok');
   await page.close();
  }
 }
}finally{await browser.close()}
