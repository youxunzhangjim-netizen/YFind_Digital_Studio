import { chromium } from "playwright";
import fs from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";
const root = process.cwd(),
  layoutPath = path.join(root, "src/config/siteLayout.json"),
  original = await fs.readFile(layoutPath, "utf8"),
  report = path.join(root, "reports");
await fs.mkdir(report, { recursive: true });
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
const checks = [];
let uploaded = "";
p.on("pageerror", (e) => errors.push(e.message));
p.on("dialog", (d) => d.accept());
p.on("response", async (response) => {
  if (
    response.url().endsWith("/__studio-editor/image") &&
    response.status() === 200
  ) {
    uploaded = (await response.json()).path;
  }
});
const origin = "http://127.0.0.1:5176";
const api = await p.request.get(origin + "/__studio-editor/session");
const { token } = await api.json();
try {
  assert.equal(
    (
      await p.request.post(origin + "/__studio-editor/layout", {
        data: {},
        headers: { Origin: "https://evil.example", "X-Studio-Token": token },
      })
    ).status(),
    403,
  );
  assert.equal(
    (
      await p.request.post(origin + "/__studio-editor/layout", {
        data: {},
        headers: { "X-Studio-Token": "é".repeat(64) },
      })
    ).status(),
    403,
  );
  assert.equal(
    (
      await p.request.post(origin + "/__studio-editor/image", {
        data: "<svg/>",
        headers: { "Content-Type": "image/webp", "X-Studio-Token": token },
      })
    ).status(),
    415,
  );
  assert.equal(
    (
      await p.request.post(origin + "/__studio-editor/layout", {
        data: { ...JSON.parse(original), script: "alert(1)" },
        headers: { "X-Studio-Token": token },
      })
    ).status(),
    400,
  );
  checks.push(
    "Rejected cross-origin writes, invalid tokens, SVG disguised as WebP and unknown layout keys",
  );
  await p.goto(origin + "/?edit=1");
  await p.getByRole("button", { name: "儲存到本機", exact: true }).waitFor();
  const f = p.frameLocator("iframe");
  await f.locator("h1").click();
  await p
    .locator("input[name=heading]:visible")
    .fill("本機編輯驗證：測試完成後還原");
  await f
    .getByRole("heading", { name: "本機編輯驗證：測試完成後還原", exact: true })
    .waitFor();
  await p.waitForTimeout(150);
  {
    const response = p.waitForResponse((r) =>
      r.url().endsWith("/__studio-editor/layout"),
    );
    await p.getByRole("button", { name: "儲存到本機", exact: true }).click();
    const res = await response;
    assert.equal(res.status(), 200);
  }
  assert.equal(
    JSON.parse(await fs.readFile(layoutPath, "utf8")).content[0].props.heading,
    "本機編輯驗證：測試完成後還原",
  );
  checks.push("Core heading edits preview immediately and persist to disk");
  await p.waitForTimeout(700);
  await f.locator('[data-puck-component="section-intro"]').waitFor();
  const source = p
    .locator('[class*="DrawerItem-name"]:visible')
    .filter({ hasText: "圖文／作品展示" })
    .first();
  const from = await source.boundingBox(),
    to = await f.locator('[data-puck-component="section-intro"]').boundingBox();
  assert(from && to);
  await p.mouse.move(from.x + 20, from.y + 10);
  await p.mouse.down();
  await p.mouse.move(from.x + 40, from.y + 20, { steps: 5 });
  await p.mouse.move(to.x + 200, to.y + 8, { steps: 25 });
  await p.waitForTimeout(500);
  await p.mouse.up();
  await f
    .getByRole("heading", { name: "新增作品或工作室故事", exact: true })
    .waitFor({ timeout: 5000 });
  checks.push("Drag a new image/text block from palette into canvas");
  await f
    .getByRole("heading", { name: "新增作品或工作室故事", exact: true })
    .click();
  await p.locator("input[name=heading]:visible").fill("圖片上傳驗證");
  await p.locator("input[name=alt]:visible").fill("本機測試圖片");
  const png = await p.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 360;
    const c = canvas.getContext("2d");
    c.fillStyle = "#173b45";
    c.fillRect(0, 0, 640, 360);
    c.fillStyle = "white";
    c.font = "48px sans-serif";
    c.fillText("YFind local test", 60, 190);
    return canvas.toDataURL("image/png").split(",")[1];
  });
  await p
    .locator('input[aria-label="選擇圖片"]:visible')
    .setInputFiles({
      name: "test.png",
      mimeType: "image/png",
      buffer: Buffer.from(png, "base64"),
    });
  await p.waitForTimeout(500);
  await f.getByRole("img", { name: "本機測試圖片", exact: true }).waitFor();
  await p.waitForFunction(() => {
    const img = document
      .querySelector("iframe")
      ?.contentDocument?.querySelector('img[alt="本機測試圖片"]');
    return img && img.complete && img.naturalWidth > 0;
  });
  await p.waitForTimeout(150);
  {
    const response = p.waitForResponse((r) =>
      r.url().endsWith("/__studio-editor/layout"),
    );
    await p.getByRole("button", { name: "儲存到本機", exact: true }).click();
    const res = await response;
    assert.equal(res.status(), 200);
  }
  let saved = JSON.parse(await fs.readFile(layoutPath, "utf8"));
  assert.equal(saved.content.length, 6);
  assert(uploaded);
  assert.equal(
    saved.content.find((x) => x.type === "Story").props.image,
    uploaded,
  );
  checks.push(
    "PNG converted to local WebP and layout/image persisted without losing draft",
  );
  await p.screenshot({ path: path.join(report, "editor-verified.png") });
  await p.goto(origin + "/");
  await p.getByRole("heading", { name: "圖片上傳驗證", exact: true }).waitFor();
  await p.getByRole("img", { name: "本機測試圖片" }).waitFor();
  await p.waitForFunction(() => {
    const img = document.querySelector('img[alt="本機測試圖片"]');
    return img && img.complete && img.naturalWidth > 0;
  });
  assert.equal(await p.locator("#products article").count(), 9);
  assert.equal(await p.locator('#products a[href^="https://"]').count(), 5);
  checks.push(
    "Normal preview uses saved content, nine works and four public websites plus Steam",
  );
  await p.screenshot({
    path: path.join(report, "desktop-edited-test.png"),
    fullPage: true,
  });
  await p.setViewportSize({ width: 390, height: 844 });
  await p.screenshot({
    path: path.join(report, "mobile-edited-test.png"),
    fullPage: true,
  });
  assert(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  checks.push("390px mobile layout has no horizontal overflow");
  assert.deepEqual(errors, []);
  checks.push("No browser runtime errors");
  console.log(JSON.stringify({ checks, errors }, null, 2));
  await fs.writeFile(
    path.join(report, "editor-browser-check.json"),
    JSON.stringify({ checks, errors }, null, 2),
  );
} finally {
  await fs.writeFile(layoutPath, original, "utf8");
  if (uploaded && /^\/media\/[a-f0-9-]+\.webp$/.test(uploaded)) {
    const target = path.resolve(root, "public", uploaded.slice(1));
    assert(target.startsWith(path.resolve(root, "public/media") + path.sep));
    await fs.unlink(target);
  }
  await b.close();
}
