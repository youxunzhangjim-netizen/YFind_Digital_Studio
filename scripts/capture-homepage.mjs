import assert from 'node:assert/strict';
import {copyFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright';

// Run after the production build. Capture the actual short desktop layout.
const browser = await chromium.launch();
try {
  const page = await browser.newPage({viewport:{width:1200,height:630},deviceScaleFactor:1});
  await page.route('https://**/*',r=>r.abort());
  await page.goto(pathToFileURL(resolve('Studio.html')).href);
  await page.locator('.studio-selected-item').last().waitFor();
  await page.evaluate(()=>document.fonts.ready);
  assert.equal(await page.locator('h1').innerText(), '又尋數位工作室');
  assert.equal(await page.locator('.studio-selected-item').count(),6);
  const last = await page.locator('.studio-selected-item').last().boundingBox();
  assert(last && last.y+last.height<=625,JSON.stringify(last));
  assert(await page.evaluate(()=>document.documentElement.scrollWidth===1200));
  await page.screenshot({path:'public/og-card.png'});
  await copyFile('public/og-card.png','dist/og-card.png');
  console.log('Captured 1200 × 630 homepage at public/og-card.png');
} finally {
  await browser.close();
}
