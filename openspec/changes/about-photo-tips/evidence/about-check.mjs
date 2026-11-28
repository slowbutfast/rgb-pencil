// Real-browser check for about-photo-tips. Usage: OUT=<dir> PORT=5202 node about-check.mjs
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('/tmp/dl/node_modules/playwright-core');

const PORT = process.env.PORT || '5202';
const OUT = process.env.OUT;
mkdirSync(OUT, { recursive: true });
const url = `http://localhost:${PORT}/`;
const browser = await chromium.launch({ headless: true });
const note = (k, v) => console.log(k, JSON.stringify(v));
const ready = (page) => page.waitForFunction(() => /\/ [1-9]/.test(document.querySelector('[data-ui="progress"]')?.textContent || ''), null, { timeout: 15000 });
const hidden = (page) => page.evaluate(() => document.querySelector('[data-ui="about-overlay"]').hidden);
const focusedUi = (page) => page.evaluate(() => document.activeElement?.getAttribute('data-ui'));

for (const [w, h, label] of [[1280, 800, 'desktop'], [390, 844, 'phone'], [1280, 360, 'short']]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  const page = await ctx.newPage();
  await page.goto(url);
  await ready(page);
  note(`${label} closed by default`, await hidden(page));
  await page.click('[data-ui="about-trigger"]');
  note(`${label} open`, !(await hidden(page)));
  note(`${label} focus in dialog`, await focusedUi(page));
  await page.waitForTimeout(400); // let the 150ms fade finish
  await page.screenshot({ path: `${OUT}/about-${label}.png` });
  const box = await page.locator('[data-ui="about-dialog"]').boundingBox();
  note(`${label} dialog fits viewport`, box.y >= 0 && box.x >= 0 && box.x + box.width <= w && box.y + box.height <= h);
  const scroll = await page.evaluate(() => { const d = document.querySelector('[data-ui="about-dialog"]'); return [d.scrollHeight, d.clientHeight]; });
  note(`${label} dialog scrollHeight/clientHeight`, scroll);
  await page.keyboard.press('Escape');
  note(`${label} Escape closes`, await hidden(page));
  note(`${label} focus returned`, await focusedUi(page));

  if (label === 'desktop') {
    await page.click('[data-ui="about-trigger"]');
    await page.mouse.click(8, 8);
    note('backdrop click closes', await hidden(page));
    await page.click('[data-ui="about-trigger"]');
    await page.click('[data-ui="about-close"]');
    note('Close button closes', await hidden(page));
    // Settings interplay
    await page.click('[data-ui="settings-trigger"]');
    note('settings open', await page.evaluate(() => getComputedStyle(document.querySelector('[data-ui="settings-popover"]')).display !== 'none'));
    await page.click('[data-ui="about-trigger"]');
    note('settings closed after About', await page.evaluate(() => getComputedStyle(document.querySelector('[data-ui="settings-popover"]')).display === 'none'));
    note('about open after settings', !(await hidden(page)));
    // top-most element at dialog centre is the dialog, not the settings popover
    const topmost = await page.evaluate(() => { const r = document.querySelector('[data-ui="about-dialog"]').getBoundingClientRect(); return !!document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2).closest('[data-ui="about-dialog"]'); });
    note('dialog is topmost', topmost);
    // visible text words
    const text = (await page.evaluate(() => document.body.innerText)).toLowerCase();
    note('forbidden words', ['sample', 'demo', 'placeholder', 'christmas', 'tree'].filter((t) => new RegExp(`\\b${t}\\b`).test(text)));
    // Tab trap: repeated Tab never leaves the dialog
    for (let i = 0; i < 4; i += 1) await page.keyboard.press('Tab');
    note('tab stays in dialog', await page.evaluate(() => !!document.activeElement.closest('[data-ui="about-dialog"]')));
    await page.keyboard.press('Escape');
  }
  await ctx.close();
}

// Empty stage hint: block the preview image
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.route(/placeholder.*\.jpg/, (route) => route.abort());
  await page.goto(url);
  await page.waitForTimeout(1500);
  const hint = await page.evaluate(() => { const e = document.querySelector('[data-ui="grid-meta"]'); return { hidden: e.hidden, text: e.textContent }; });
  note('empty-stage hint', hint);
  await page.screenshot({ path: `${OUT}/empty-hint.png` });
  await ctx.close();
}

// With the preview image showing, the hint is the grid text
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.goto(url);
  await ready(page);
  note('grid hint', await page.textContent('[data-ui="grid-meta"]'));
  await page.screenshot({ path: `${OUT}/with-grid.png` });
  await ctx.close();
}
// PDF export is gone: top bar and Settings
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(url);
  await ready(page);
  note('export-pdf elements', await page.locator('[data-ui="export-pdf"]').count());
  note('top-right pill buttons', await page.locator('.pill-group').last().locator('button').allTextContents());
  await page.click('[data-ui="settings-trigger"]');
  await page.waitForTimeout(400);
  const labels = await page.locator('[data-ui="settings-popover"] .setting-head span:first-child, [data-ui="settings-popover"] .toggle-line span').allTextContents();
  note('settings labels', labels);
  note('pdf/page/template controls', await page.locator('[data-ui="page-size"], [data-ui="template-toggle"], [data-ui="template-mm"]').count());
  note('project export still present', await page.locator('[data-ui="project-export"]').count());
  await page.screenshot({ path: `${OUT}/settings-no-pdf.png` });
  note('page errors', errors);
  await ctx.close();
}
await browser.close();
