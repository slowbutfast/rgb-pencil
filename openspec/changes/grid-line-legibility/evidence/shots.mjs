import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('/tmp/dl/node_modules/playwright-core');
const OUT = process.env.OUT;
const IMG = process.env.IMG;
const sel = (u) => `[data-ui="${u}"]`;
const browser = await chromium.launch({ headless: true });
for (const dpr of [1, 2]) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: dpr });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('http://127.0.0.1:5391/');
  await page.waitForTimeout(800);
  await page.locator(sel('file-input')).setInputFiles(IMG);
  await page.waitForTimeout(2000);
  const canvas = page.locator(sel('grid-canvas'));
  await canvas.screenshot({ path: `${OUT}/pixel-default-dpr${dpr}.png` });
  const box = await canvas.boundingBox();
  const cell = (box.width - 34 - 2) / 56;
  const at = (c, r) => [box.x + 34 + c * cell + cell / 2, box.y + 28 + r * cell + cell / 2];
  for (let r = 10; r < 20; r += 1) {
    const [x0, y] = at(10, r); const [x1] = at(19, r);
    await page.mouse.move(x0, y); await page.mouse.down(); await page.mouse.move(x1, y, { steps: 6 }); await page.mouse.up();
  }
  await page.mouse.move(box.x + box.width + 40, box.y + 5);
  await page.waitForTimeout(300);
  await canvas.screenshot({ path: `${OUT}/pixel-completed-dpr${dpr}.png` });
  const pill = await page.locator(sel('subgrid-bar')).boundingBox();
  const readout = await page.locator(sel('subgrid-value')).textContent();
  console.log(`dpr ${dpr}: cell ${cell.toFixed(2)}px, pill`, JSON.stringify(pill), 'readout', readout);
  await page.locator(sel('view-mode-trigger')).click();
  await page.locator('[data-mode="stripes"]').click();
  await page.mouse.move(box.x + box.width + 40, box.y + 5);
  await page.waitForTimeout(300);
  await canvas.screenshot({ path: `${OUT}/stripes-completed-dpr${dpr}.png` });
  await page.locator(sel('subgrid-input')).evaluate((el) => { el.value = '4'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.waitForTimeout(300);
  await canvas.screenshot({ path: `${OUT}/stripes-subgrid4-dpr${dpr}.png` });
  console.log('readout after', await page.locator(sel('subgrid-value')).textContent(), 'errors', JSON.stringify(errors));
  await page.screenshot({ path: `${OUT}/full-dpr${dpr}.png` });
  await ctx.close();
}
await browser.close();
