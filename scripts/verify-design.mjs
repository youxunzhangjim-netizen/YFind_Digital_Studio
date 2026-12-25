import {createHash} from 'node:crypto';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const product="yfind-studio";
const dist=path.resolve('dist');
const preview=fs.readFileSync(path.join(dist,"og-card.png"));
const version=createHash("sha256").update(preview).digest("hex").slice(0,12);
const filename="og-studio-"+version+".png";
assert.deepEqual(fs.readFileSync(path.join(dist,filename)),preview);
assert.equal(preview.readUInt32BE(16),1200);
assert.equal(preview.readUInt32BE(20),630);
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
  const mobile=width===390;
  const context=await browser.newContext({viewport:{width,height:960},isMobile:mobile,hasTouch:mobile});
  await context.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort('blockedbyclient'));
  const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(origin+'/?lang='+lang);await page.locator('.studio-hero h1').waitFor();
  assert.equal(await page.locator('#products article').count(),9);assert.equal(await page.locator('#products [data-purchase-status=unavailable]').count(),8);assert.equal(await page.locator('#products button[disabled]').count(),1);assert.equal(await page.locator('.studio-selected-item').count(),6);assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.equal(await page.locator('.studio-hero-description a').count(),2);
  assert.equal(await page.locator('.studio-hero-description a[href="https://deedmetric.yfindstudio.com/"]').count(),1);
  for(const selector of ['meta[property="og:image"]','meta[name="twitter:image"]'])
    assert.equal(await page.locator(selector).getAttribute('content'),'https://yfindstudio.com/'+filename);
  if(lang==='zh-TW') for(const selector of ['meta[name="description"]','meta[property="og:description"]'])
    assert.equal(await page.locator(selector).getAttribute('content'),await page.locator('.studio-hero-description').innerText());
  const intro = page.locator(".studio-hero-description");
  assert.deepEqual(await intro.locator("a").allTextContents(), ["DeedMetric", "Topological Board Game"]);
  assert.equal(await intro.locator("a").last().getAttribute("href"), "https://topoboardgame.vercel.app/");
  if (lang === 'zh-TW') assert.equal(await intro.innerText(), "我在台灣寫軟體，也做遊戲。房子賣 1,500 萬，房貸剩 600 萬，交屋時真能拿到 900 萬嗎？用 DeedMetric 算算看。在 Topological Board Game 裡，棋盤的左右兩邊可以只差一步。");
  assert.equal(await page.locator('#games > ul a[href="https://sevenfold.yfindstudio.com/"]').count(), 1);
  const leverCopy = await page.locator('.studio-selected-item[href="https://leverlab.yfindstudio.com/"], article[data-product-id="leverlab"]').allTextContents();
  assert.equal(leverCopy.length, 2);
  assert(!/俄式挺身|俄挺|planche|front lever|プランシェ/i.test(leverCopy.join(" ")));
  assert(/伏地挺身|俯卧撑|push-up|pompe|flexión|腕立て伏せ/i.test(leverCopy.join(" ")));
  assert(!/Clarity for|讓複雜的事|LIVE ONLINE|LIVE 線上運作中|PRODUCT [A-I]\b/.test(await page.locator('body').innerText()));
  const menu=page.locator('.studio-mobile-nav');
  if(mobile){
   const trigger=menu.locator('summary');
   await trigger.tap();
   const menuLinks=menu.locator('nav a');
   assert.deepEqual(await menuLinks.evaluateAll(elements=>elements.map(el=>el.getAttribute('href'))),['#products','#services','#policies','#contact']);
   assert.equal(await menuLinks.filter({visible:true}).count(),4);
   const bounds=await menu.locator('nav').boundingBox();
   assert(bounds&&bounds.x>=0&&bounds.x+bounds.width<=width);
   await page.screenshot({path:path.join(reportDir,lang+'-'+width+'-nav.png')});
   await page.keyboard.press('Escape');
   assert(!(await menu.evaluate(el=>el.open)));
   assert(await trigger.evaluate(el=>el===document.activeElement));
   await trigger.tap();
   await menu.locator('a[href="#policies"]').tap();
   assert.equal(new URL(page.url()).hash,'#policies');
   assert(!(await menu.evaluate(el=>el.open)));
   await page.evaluate(()=>{history.replaceState(null,'',location.pathname+location.search);scrollTo(0,0);});
  }else{
   assert.equal(await menu.isVisible(),false);
   assert.equal(await page.locator('header nav a:visible').count(),4);
  }
  const support='youxunzhangjim@gmail.com';
  for(const selector of ['[data-merchant-contact]','footer']) {
   const link=page.locator(selector).locator('a[href="mailto:'+support+'"]');
   assert.equal(await link.innerText(),support);assert.equal(await link.isVisible(),true);
  }
  await page.screenshot({path:path.join(reportDir,lang+'-'+width+'.png')});
  await page.locator('#products').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(reportDir,lang+'-'+width+'-products.png')});
  await page.locator('#policies').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(reportDir,lang+'-'+width+'-policies.png')});
  await page.locator('#contact').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(reportDir,lang+'-'+width+'-contact.png')});
  assert.equal(await page.locator('#products a[href="https://fiscatlas.yfindstudio.com/"]').count(), 1);
  assert.match(await page.locator('.studio-selected-item[href="https://fiscatlas.yfindstudio.com/"]').innerText(), /FiscAtlas/);
  assert.doesNotMatch(await page.locator('body').innerText(), /(?:TW)?FinMap|PropLedger/i);
  assert.equal(await page.locator('#products a[href="https://deedmetric.yfindstudio.com/"]').count(), 1);
  for (const name of ['pubfigure','firstprinciples','topomosaic','leverlab']) {
    assert.equal(await page.locator('#products a[href="https://'+name+'.yfindstudio.com/"]').count(),1);
  }
  assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'),'https://yfindstudio.com/');
  await page.locator('.studio-hero-actions a[href="#games"]').click();
  assert.equal(await page.locator('#learn a[href="https://french.yfindstudio.com/"]').count(),1);
  assert.equal(await page.locator('#learn a[href="https://topolab.yfindstudio.com/"]').count(),1);
  assert.equal(await page.locator('#learn a[href="https://exam.yfindstudio.com/"]').count(),1);
  assert.equal(await page.locator('#games a[href="https://press.yfindstudio.com/"]:visible').count(),1);
  const games = page.locator('#games > ul a');
  const hosts = await games.evaluateAll(links => links.map(a => new URL(a.href).hostname));
  assert.equal(hosts.length, 18);
  assert.equal(new Set(hosts).size, 18);
  assert(hosts.every(host => /^[a-z-]+\.yfindstudio\.com$/.test(host)));
  assert.equal(new URL(page.url()).hash,'#games');
  await page.locator('#games summary').click();
  assert.equal(await page.locator('#games details a:visible').count(),24);
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.locator('#games summary').click();
  await page.locator('#games').evaluate(el => el.scrollIntoView({behavior:'instant',block:'start'}));
  assert(await page.locator('#games-title').evaluate(el => el.getBoundingClientRect().top>=0));
  await page.screenshot({path:path.join(reportDir,lang+'-'+width+'-games.png')});
  const olfactierLink = page.locator('#products [data-product-id="flavorlab"] a[href="https://olfactier.yfindstudio.com/"]');
  const freeLaunchLabels = {'zh-TW':'免費開啟','zh-CN':'免费开启',en:'Open for free',fr:'Ouvrir gratuitement',es:'Abrir gratis',ja:'無料で開く'};
  assert.equal((await olfactierLink.innerText()).trim(),freeLaunchLabels[lang]);
  assert.equal(await page.locator('#products [data-purchase-status=free]').count(),1);assert.equal(await page.locator('#products a[href="https://topoboardgame.vercel.app/"]').count(),1);assert.equal(await page.locator('#products a[href="https://store.steampowered.com/app/4894560/Topological_Board_Game/"]').count(),1);assert.deepEqual(errors,[]);rows.push({width,lang,passed:true});await context.close();
 }
 fs.writeFileSync(path.join(reportDir,'results.json'),JSON.stringify(rows,null,2));console.log(JSON.stringify({passed:true,scenarios:rows.length,reportDir}));
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
