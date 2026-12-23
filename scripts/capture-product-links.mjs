import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';

// Public, signed-out first visits only. Review the screenshots before copying them
// into the individual apps. This script never writes to another repository.
const products = [
  ['deedmetric', 'DeedMetric', '買房要準備\n多少現金？', '選好房屋所在地，\n試算稅費和交屋款。'],
  ['fiscatlas', 'FiscAtlas', '到海外工作，\n稅後能領多少？', '比較各地的所得稅，\n看看兩份工作的實領差距。'],
  ['firstprinciples', 'FirstPrinciples Tech', '這批顯示卡\n夠用嗎？', '先估算模型需要多少記憶體，\n再比較採購方案。'],
  ['pubfigure', 'PubFigure & ClusterCraft', '按期刊欄寬\n預覽實驗圖表', '貼上數據，選擇期刊，\n就能匯出 SVG 向量圖。'],
  ['leverlab', 'LeverLab', '手往前移，\n負荷差多少？', '調整支撐點，看看雙手和雙腳\n各分擔多少重量。'],
];
const folder = 'reports/share-previews';
await mkdir(folder, {recursive: true});
const browser = await chromium.launch();
try {
  for (const [slug, name, title, detail] of products) {
    const host = slug + '.yfindstudio.com';
    const context = await browser.newContext({
      locale: 'zh-TW', reducedMotion: 'reduce', serviceWorkers: 'block',
      viewport: {width: 1200, height: 1050}, deviceScaleFactor: 1,
    });
    const app = await context.newPage();
    const errors = [];
    app.on('pageerror', error => errors.push(error.message));
    const response = await app.goto('https://' + host + '/', {waitUntil: 'load'});
    assert(response?.ok() && new URL(app.url()).hostname === host, host);
    assert((await app.title()).includes(name.split(' ')[0]), host);
    await app.waitForFunction(() => document.body.innerText.trim().length > 120);
    await app.evaluate(() => document.fonts.ready);
    assert.deepEqual(errors, []);
    const screen = await app.screenshot({animations: 'disabled'});
    const preview = await context.newPage();
    await preview.setViewportSize({width: 1200, height: 630});
    await preview.setContent(`<!doctype html><html lang="zh-Hant">
    <meta charset="utf-8"><style>
      body { margin:0; display:flex; align-items:center; background:#101c24; color:#fff; font:22px 'Segoe UI','Microsoft JhengHei',sans-serif }
      header { width:480px; padding:46px 36px; box-sizing:border-box; display:flex; flex-direction:column; height:630px }
      strong { font-size:30px; font-weight:600; letter-spacing:-.75px }
      h1 { font-size:47px; line-height:1.35; margin:auto 0 25px; white-space:pre-line }
      p { font-size:25px; line-height:1.65; margin:0 0 auto; color:#c7d4db; white-space:pre-line }
      span { color:#eaca8c; font-size:24px }
      img { display:block }
    </style><header><strong></strong><h1></h1><p></p><span></span></header>
    <img width="720" height="630" alt="產品首頁" src="data:image/png;base64,${screen.toString('base64')}"></html>`);
    await preview.locator('h1').evaluate((el, value) => el.textContent = value, title);
    await preview.locator('p').evaluate((el, value) => el.textContent = value, detail);
    await preview.locator('strong').evaluate((el, value) => el.textContent = value, name);
    await preview.locator('span').evaluate((el, value) => el.textContent = value, host);
    await preview.locator('img').evaluate(el => el.decode());
    assert(await preview.evaluate(() => document.documentElement.scrollWidth === 1200
      && document.documentElement.scrollHeight === 630
      && document.querySelector('h1').offsetHeight < 130
      && document.querySelector('p').offsetHeight < 85), host + ' text wrapped');
    await preview.screenshot({path: folder + '/' + slug + '.png'});
    console.log(host, '1200 × 630');
    await context.close();
  }
} finally {
  await browser.close();
}
