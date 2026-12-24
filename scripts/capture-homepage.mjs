import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {copyFile,readFile,writeFile} from 'node:fs/promises';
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
  const pixels = await page.screenshot({path:'public/og-card.png'});
  const id = createHash('sha256').update(pixels).digest('hex').slice(0,12);
  const source = await readFile('index.html', 'utf8');
  const updated = source.replaceAll(/og-studio-[a-f0-9]{12}\.png/g, 'og-studio-'+id+'.png');
  assert.equal(updated.split('og-studio-'+id+'.png').length,3);
  await writeFile('index.html',updated);
  console.log('Run npm run build to include the new social link in Studio.html and dist.');
  await copyFile('public/og-card.png','dist/og-card.png');
  console.log('Captured 1200 × 630 homepage at public/og-card.png');
} finally {
  await browser.close();
}
