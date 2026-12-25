import {chromium} from 'playwright';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const out='reports/research';fs.mkdirSync(out,{recursive:true});
const browser=await chromium.launch();
const live=process.argv.includes('--live');
const local=process.argv.includes('--dist')?'dist':'public';
const quick=process.argv.includes('--quick');
try{
for(const [kind,slug,symbol] of [['semi','semidiff-radar','NVDA'],['bio','biotech-diff-radar','MRNA']]){
 const start=live?'https://yfindstudio.com/research/'+slug:pathToFileURL(path.resolve(local,'research/'+slug+'.html')).href;
 for(const width of quick?[1280,390]:[1280,390,320,768]){
  const page=await browser.newPage({viewport:{width,height:850}});
  const errors=[];
  page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  const capture=async label=>{
    await page.waitForTimeout(70);
    const details=await page.evaluate(()=>[document.documentElement.scrollWidth,document.querySelector('main')?.innerText.slice(0,65)]);
    if(width===390||width===1280)await page.screenshot({path:out+'/'+kind+width+label+'.png'});
    if(label==='company'||label==='zh')assert.equal(await page.locator('.table-scroll').evaluate(e=>e.scrollWidth<=e.clientWidth+1),true,kind+' '+width+' '+label+' table overflow');
    if(quick)console.log(label,details[0],details[1],errors);
    else {assert.deepEqual(errors,[]);assert.ok(details[0]<=width+1,kind+' '+width+' '+label+' overflow '+details[0]);}
  };
  await page.goto(start);await capture('home');
  if(!quick) {
    assert.equal(await page.locator('html').getAttribute('lang'),'en');
    const scope=page.locator('.scope-note');
    await scope.locator('summary').click();
    assert.equal(await scope.locator('dd').count(),5);
    await scope.locator('summary').click();
    await page.locator('.change-list summary').first().click();
    assert.ok(await page.locator('.change-list [open] .refs a').count());
    await page.locator('.change-list [open] a.read').click();
    assert.ok(page.url().includes('company='));
    await page.locator('#mast nav a').nth(1).click();
    if(kind==='semi'){
      const select=page.locator('.market-search select');
      for(const [market,n] of [['JP',12],['EU',6],['KR',7]]){
        await select.selectOption(market);
        assert.equal(await page.locator('.directory .issuer-row').count(),n);
      }
      await select.selectOption('');
    }
    await page.locator('.directory input').fill(symbol);
    await page.locator('.directory .issuer-row').first().click();
    await page.locator('.issuer-title').waitFor();
    assert.equal(new URL(page.url()).searchParams.get('company'),symbol);
  }else await page.goto(start+'?company='+symbol);
  await capture('company');
  if(!quick){
    assert.ok(await page.locator('table.metrics:not(.peer-table) tbody tr').count()>3);
    await page.locator('.history select').selectOption('cashFlow');
    await page.locator('.mast-line a').last().click();
    await page.locator('html[lang="zh-Hant"]').waitFor({state:'attached',timeout:5000});
    assert.equal(await page.locator('html').getAttribute('lang'),'zh-Hant');
    assert.ok(page.url().includes(symbol));
    await capture('zh');
    if(kind==='semi')for(const id of ['005930.KS','8035.T','IFX.DE']){
      await page.goto(start+'?company='+id);
      await capture('local'+id);
      assert.equal(await page.locator('table.metrics:not(.peer-table) tbody tr').count(),4);
      assert.ok(await page.locator('.company-block .refs a').count());
      assert.ok(await page.locator('.table-scroll').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
    }
    await page.goto(start+'?view=statements&filed=2026-11#filings');
    await capture('reports');
    if(await page.locator('.pulse-fields select').inputValue()==='2026-11')assert.ok(await page.locator('#pulse tbody a').count()>0);
    await page.locator('#pulse .pulse-tabs button').last().click();
    await capture('sales');
  }
  await page.goto(start+'?tab=trends');await capture('trends');
  if(!quick){
    assert.ok(await page.locator('.trend-plot svg').count());
    const chinese=await page.locator('main').innerText();
    assert.ok(!/[\u4e00-\u9fff]/.test(chinese),'untranslated '+chinese.match(/.{0,20}[\u4e00-\u9fff].{0,20}/g)?.slice(0,3));
    if(kind==='semi'){
      await page.locator('.trend-markets a').last().click();
      await page.locator('.route-grid').waitFor({state:'visible'});
      assert.ok(new URL(page.url()).searchParams.get('market')==='eu');
    }
    await page.goto(start+'?lang=zh-TW');await capture('homeZh');
    assert.equal(await page.locator('html').getAttribute('lang'),'zh-Hant');
  }
  await page.close(); console.log(kind,width,'complete');
 }
}
}finally{await browser.close()}
