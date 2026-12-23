import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const studio=true,root=process.cwd(),dist=path.join(root,'dist');
fs.mkdirSync('reports',{recursive:true});
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.json':'application/json','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
 const pathname=new URL(req.url,'http://localhost').pathname;
 let f=path.resolve(dist,'.'+decodeURIComponent(pathname));
 if(f!==dist&&!f.startsWith(dist+path.sep)){res.writeHead(403);res.end();return;}
 if(f===dist||!path.extname(f))f=path.join(dist,'index.html');
 if(!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return;}
 res.setHeader('Content-Type',mime[path.extname(f)]||'application/octet-stream');res.end(fs.readFileSync(f));
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin='http://127.0.0.1:'+server.address().port;
let browser;const results=[];
try{
 browser=await chromium.launch();
 for(const width of [1440,390]){
  const context=await browser.newContext({viewport:{width,height:1000},locale:'en-US'});
  const page=await context.newPage();const errors=[],external=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(!r.url().startsWith(origin))external.push(r.url());});
  await page.goto(origin,{waitUntil:'networkidle'});
  assert.equal(await page.locator('html').getAttribute('lang'),studio?'zh-TW':'zh-Hant');
  if(studio){
   for(const [label,lang,heading] of [['简中','zh-CN','又寻数位工作室'],['FR','fr','YFind Digital Studio'],['ES','es','YFind Digital Studio'],['繁中','zh-TW','又尋數位工作室']]){
    await page.getByRole('group',{name:'Language selector'}).getByRole('button',{name:label,exact:true}).click();
    await page.waitForFunction(lang=>document.documentElement.lang===lang,lang);
    assert((await page.locator('h1').innerText()).includes(heading));
    assert.equal(new URL(page.url()).searchParams.get('lang'),lang);
    if(lang==='es'||lang==='fr'){
     const textarea=page.locator('textarea');await textarea.fill('使用者原文 / nota privée');
     const link=page.locator('#services a[href^="mailto:"]');
     const body=new URL(await link.getAttribute('href')).searchParams.get('body');
     assert(body.includes(lang==='es'?'Solicitud de proyecto':'Demande de projet'));
     assert(body.includes('使用者原文 / nota privée'));
     assert(!body.includes('Project Inquiry Brief'));
    }
    await page.screenshot({path:'reports/languages-'+lang+'-'+width+'.png'});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,'studio overflow '+lang);
   }
   await page.goto(origin+'/?lang=es');assert.match(await page.locator('h1').innerText(),/YFind Digital Studio/);
   await page.getByRole('searchbox').fill('fragancias');assert(await page.locator('#products').getByRole('heading',{name:'Olfactier',exact:true}).isVisible());
  }else{
   await page.locator('[data-language="zh-CN"]').click();await page.waitForFunction(()=>document.documentElement.lang==='zh-Hans');
   assert.match(await page.locator('main').innerText(),/今天，想做点什么/);
   const initial=await page.evaluate(()=>JSON.parse(localStorage.getItem('flavorlab_v6_state')));
   assert.equal(initial.lang,'zh-CN');
   await page.getByRole('button',{name:'偏好设定',exact:true}).click();
   const dialog=page.locator('dialog');assert(await dialog.getByRole('combobox',{name:'界面语言'}).isVisible());
   await page.screenshot({path:'reports/languages-zh-CN-settings-'+width+'.png'});
   await dialog.getByRole('button',{name:'关闭',exact:true}).click();
   await page.getByRole('button',{name:'开始步骤模式',exact:true}).click();
   assert((await page.locator('.cook-instruction').innerText()).length>10);
   await page.locator('dialog').getByRole('button',{name:'关闭',exact:true}).click();
   await page.locator('[data-language="en"]').click();await page.locator('[data-language="zh-CN"]').click();
   const after=await page.evaluate(()=>JSON.parse(localStorage.getItem('flavorlab_v6_state')));
   assert.deepEqual(after.builder,initial.builder);assert.deepEqual(after.preferences,initial.preferences);assert.equal(after.currency,initial.currency);
   await page.reload();assert.equal(await page.locator('html').getAttribute('lang'),'zh-Hans');
   await page.screenshot({path:'reports/languages-zh-CN-'+width+'.png'});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,'flavor overflow');
   assert.deepEqual(external,[]);
  }
  assert.deepEqual(errors,[]);results.push({width,defaultTraditional:true,switching:true,preservesUserData:true});await context.close();
 }
 const context=await browser.newContext({locale:'es-ES'}),page=await context.newPage();
 await page.goto(pathToFileURL(path.join(root,studio?'Studio.html':'FlavorLab.html')).href);
 await page.waitForFunction(()=>document.querySelector('h1')!==null);
 assert.equal(await page.locator('html').getAttribute('lang'),studio?'zh-TW':'zh-Hant');
 await context.close();results.push({filePreviewDefaultTraditional:true});
 fs.writeFileSync('reports/localization-browser.json',JSON.stringify({passed:true,results},null,2));console.log(JSON.stringify({passed:true,results}));
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
