import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('/tmp/dl/node_modules/playwright-core');
const sel = (u) => `[data-ui="${u}"]`;
const browser = await chromium.launch({ headless: true });
for (const dpr of [1, 2]) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: dpr });
  const page = await ctx.newPage();
  await page.goto(`http://127.0.0.1:${process.env.PORT || 5199}/`); await page.waitForTimeout(800);
  const zoom = Number(process.env.ZOOM || 1);
  if (zoom !== 1) { await page.evaluate((z) => { document.documentElement.style.zoom = String(z); }, zoom); await page.waitForTimeout(300); }
  const t = await page.locator(sel('view-mode-trigger')).boundingBox();
  const cx = t.x + t.width / 2;
  // open by hovering the trigger, then measure the open dropdown
  await page.mouse.move(cx, t.y + t.height / 2); await page.waitForTimeout(400);
  const geo = await page.evaluate(() => {
    const trig = document.querySelector('[data-ui="view-mode-trigger"]').getBoundingClientRect();
    const dd = document.querySelector('[data-ui="view-mode-dropdown"]');
    const d = dd.getBoundingClientRect();
    const bridge = getComputedStyle(dd, '::before');
    const menu = document.querySelector('[data-ui="view-mode-menu"]').getBoundingClientRect();
    return { trigBottom: trig.bottom, menuBottom: menu.bottom, ddTop: d.top, ddBorderTop: getComputedStyle(dd).borderTopWidth, bridgeTop: bridge.top, bridgeH: bridge.height, open: dd.classList.contains('open') };
  });
  console.log(`\n=== devicePixelRatio ${dpr}, zoom ${zoom}`); console.log(JSON.stringify(geo));
  // sweep the pointer straight down through the gap in 0.25px steps
  const from = geo.trigBottom - 1, to = geo.ddTop + 2;
  const closedAt = [];
  for (let y = from; y <= to; y += 0.25) {
    await page.mouse.move(cx, t.y + t.height / 2); await page.waitForTimeout(120); // reset: hover trigger, menu open
    await page.mouse.move(cx, y); await page.waitForTimeout(90);
    const open = await page.evaluate(() => document.querySelector('[data-ui="view-mode-dropdown"]').classList.contains('open'));
    if (!open) closedAt.push(+y.toFixed(2));
  }
  console.log('pointer y positions (px) where the menu CLOSED:', closedAt.length ? closedAt.join(', ') : 'none');
  console.log(`sweep range ${from.toFixed(2)} .. ${to.toFixed(2)} (gap is trigger bottom ${geo.trigBottom.toFixed(2)} -> dropdown top ${geo.ddTop.toFixed(2)})`);
  // Timing-independent geometry check: every point in the gap must hit the menu (trigger, bridge, or dropdown).
  const uncovered = await page.evaluate(({ cx, from, to }) => {
    const out = [];
    for (let y = from; y <= to; y += 0.25) {
      const el = document.elementFromPoint(cx, y);
      if (!el || !el.closest('[data-ui="view-mode-menu"]')) out.push(+y.toFixed(2));
    }
    return out;
  }, { cx, from: geo.trigBottom - 0.5, to: geo.ddTop + 1 });
  console.log('y positions in the gap NOT hitting the menu (elementFromPoint):', uncovered.length ? uncovered.join(', ') : 'none');
  // also: park the pointer in the gap and wait, like a real user lingering
  await page.mouse.move(cx, t.y + t.height / 2); await page.waitForTimeout(300);
  await page.mouse.move(cx, (geo.trigBottom + geo.ddTop) / 2); await page.waitForTimeout(800);
  console.log('parked mid-gap for 800ms -> still open:', await page.evaluate(() => document.querySelector('[data-ui="view-mode-dropdown"]').classList.contains('open')));
  await ctx.close();
}
await browser.close();
