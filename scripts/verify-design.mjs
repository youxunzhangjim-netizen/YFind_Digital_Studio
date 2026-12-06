import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const product="yfind-studio";
const dist=path.resolve('dist');
const reportDir=path.join(os.tmpdir(),product+'-design-qa');
fs.mkdirSync(reportDir,{recursive:true});
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
 try {
  const pathname=new URL(req.url,'http://localhost').pathname;
  let file=path.resolve(dist,'.'+decodeURIComponent(pathname));
  if(file!==dist&&!file.startsWith(dist+path.sep)){res.writeHead(403);res.end();return;}
  if(file===dist||!path.extname(file))file=path.join(dist,'index.html');
  if(!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}
  res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');res.end(fs.readFileSync(file));
 } catch(error){console.error(error);res.writeHead(400);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const origin='http://127.0.0.1:'+server.address().port;
let browser;
const rows=[];

try{
 browser=await chromium.launch();
 for(const width of [1440,390])for(const lang of ['zh-TW','zh-CN','en','fr','es','ja']){
  const context=await browser.newContext({viewport:{width,height:960}});const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(origin+'/?lang='+lang);await page.locator('.studio-hero h1').waitFor();
  assert.equal(await page.locator('#products article').count(),9);assert.equal(await page.locator('#products [data-purchase-status=unavailable]').count(),8);assert.equal(await page.locator('#products button[disabled]').count(),3);assert.equal(await page.locator('.studio-selected-item').count(),6);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  const support='youxunzhangjim@gmail.com';
  for(const selector of ['[data-merchant-contact]','footer']) {
   const link=page.locator(selector).locator('a[href="mailto:'+support+'"]');
   assert.equal(await link.innerText(),support);assert.equal(await link.isVisible(),true);
  }
  await page.screenshot({path:path.join(reportDir,lang+'-'+width+'.png')});
  await page.locator('#products').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(reportDir,lang+'-'+width+'-products.png')});
  await page.locator('#policies').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(reportDir,lang+'-'+width+'-policies.png')});
  await page.locator('#contact').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(reportDir,lang+'-'+width+'-contact.png')});
  assert.equal(await page.locator('#products a[href="https://flavorlab.youxunzhangjim.workers.dev/"]').count(),1);assert.equal(await page.locator('#products [data-purchase-status=free]').count(),1);assert.equal(await page.locator('#products a[href="https://topoboardgame.vercel.app/"]').count(),1);assert.equal(await page.locator('#products a[href="https://store.steampowered.com/app/4894560/Topological_Board_Game/"]').count(),1);assert.deepEqual(errors,[]);rows.push({width,lang,passed:true});await context.close();
 }
 fs.writeFileSync(path.join(reportDir,'results.json'),JSON.stringify(rows,null,2));console.log(JSON.stringify({passed:true,scenarios:rows.length,reportDir}));
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
