import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('/tmp/dl/node_modules/playwright-core');

const PORT = process.env.PORT || '5201';
const OUT = process.env.OUT;
mkdirSync(OUT, { recursive: true });
const url = `http://localhost:${PORT}/`;
const browser = await chromium.launch({ headless: true });
const log = [];
const note = (k, v) => { log.push([k, v]); console.log(k, JSON.stringify(v)); };

async function visible(page) { return (await page.evaluate(() => document.body.innerText)).toLowerCase(); }

for (const [w, h] of [[1280, 800], [1280, 720], [390, 844]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await ctx.newPage();
  const requests = [];
  page.on('response', async (r) => { if (/placeholder.*\.jpg/.test(r.url())) requests.push([r.url().split('/').pop(), (await r.body()).length]); });
  await page.goto(url);
  await page.waitForSelector('[data-ui="progress"]');
  await page.waitForFunction(() => /\/ [1-9]/.test(document.querySelector('[data-ui="progress"]')?.textContent || ''), null, { timeout: 15000 });
  const text = await visible(page);
  note(`${w}x${h} progress`, await page.textContent('[data-ui="progress"]'));
  note(`${w}x${h} mentions`, ['sample', 'demo', 'placeholder', 'christmas', 'tree'].filter((t) => new RegExp(`\\b${t}\\b`).test(text)));
  note(`${w}x${h} placeholder requests`, requests);
  await page.screenshot({ path: `${OUT}/first-run-${w}x${h}.png` });

  if (w === 1280 && h === 800) {
    // click a cell: nothing should be marked
    const box = await page.locator('canvas').first().boundingBox();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.move(box.x + box.width / 2 + 3, box.y + box.height / 2 + 3);
    note('after click progress', await page.textContent('[data-ui="progress"]'));
    note('hint', await page.textContent('[data-ui="hint"]'));
    note('mark-done disabled', await page.locator('[data-ui="mark-done"]').isDisabled());
    // settings popover
    await page.click('[data-ui="settings-trigger"]');
    await page.screenshot({ path: `${OUT}/settings-open.png` });
    note('sample chips', await page.locator('[data-ui="sample"]').count());
    note('export disabled', await page.locator('[data-ui="project-export"]').isDisabled());
    note('new disabled', await page.locator('[data-ui="project-new"]').isDisabled());
    await page.keyboard.press('Escape');
    // IndexedDB projects after interaction
    const dbs = await page.evaluate(async () => (indexedDB.databases ? (await indexedDB.databases()).map((d) => d.name) : []));
    note('idb databases', dbs);

    // upload a real image (generated PNG): placeholder must disappear
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAgAAAAGCAYAAAD+Bd/7AAAAF0lEQVR4nGP8z8Dwn4EIwESMolGFZAEAyOQCEnxV8hQAAAAASUVORK5CYII=', 'base64');
    writeFileSync(`${OUT}/upload.png`, png);
    await page.setInputFiles('input[type="file"]', `${OUT}/upload.png`);
    await page.waitForTimeout(1200);
    note('after upload hint', await page.textContent('[data-ui="hint"]'));
    const box2 = await page.locator('canvas').first().boundingBox();
    await page.mouse.click(box2.x + box2.width / 2, box2.y + box2.height / 2);
    await page.waitForTimeout(400);
    note('after upload click progress', await page.textContent('[data-ui="progress"]'));
    await page.screenshot({ path: `${OUT}/after-upload.png` });
    await page.reload();
    await page.waitForTimeout(1500);
    note('reload resumes upload (progress)', await page.textContent('[data-ui="progress"]'));
  }
  await ctx.close();
}

// Not saved: fresh profile reload shows placeholder again, no projects
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.goto(url);
  await page.waitForFunction(() => /\/ [1-9]/.test(document.querySelector('[data-ui="progress"]')?.textContent || ''), null, { timeout: 15000 });
  await page.reload();
  await page.waitForFunction(() => /\/ [1-9]/.test(document.querySelector('[data-ui="progress"]')?.textContent || ''), null, { timeout: 15000 });
  const count = await page.evaluate(async () => {
    const dbs = indexedDB.databases ? await indexedDB.databases() : [];
    const out = {};
    for (const d of dbs) {
      out[d.name] = await new Promise((res) => {
        const r = indexedDB.open(d.name);
        r.onsuccess = () => { const db = r.result; const names = [...db.objectStoreNames]; if (!names.includes('projects')) { db.close(); return res(names); }
          const q = db.transaction('projects').objectStore('projects').count(); q.onsuccess = () => { db.close(); res(q.result); }; };
        r.onerror = () => res('err');
      });
    }
    return out;
  });
  note('saved projects after two placeholder loads', count);
  await ctx.close();
}

// Failure: block the placeholder request
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.route(/placeholder.*\.jpg/, (route) => route.abort());
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(url);
  await page.waitForTimeout(2000);
  note('blocked: progress', await page.textContent('[data-ui="progress"]'));
  note('blocked: page errors', errors);
  note('blocked: banners', await page.locator('[role="alert"], .banner').count());
  await page.screenshot({ path: `${OUT}/blocked.png` });
  await ctx.close();
}
await browser.close();
