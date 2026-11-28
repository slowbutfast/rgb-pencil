import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('/tmp/dl/node_modules/playwright-core');

const SRC = '/home/node/global-sandbox/projects/pencil-rbg-tool/images/demo/pexels-tvoyasasha-6313915.jpg';
const OUT_DIR = '/home/node/global-sandbox/projects/pencil-rbg-tool-placeholder/src/assets';
const MAX_EDGE = 1024;
const QUALITY = Number(process.env.QUALITY || 0.85);

const original = readFileSync(SRC);
mkdirSync(OUT_DIR, { recursive: true });
const browser = await chromium.launch({ headless: true });
const page = await browser.newPage();
const result = await page.evaluate(async ({ b64, maxEdge, quality }) => {
  const img = new Image();
  await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = `data:image/jpeg;base64,${b64}`; });
  const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * scale), h = Math.round(img.naturalHeight * scale);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high'; ctx.drawImage(img, 0, 0, w, h);
  return { w, h, srcW: img.naturalWidth, srcH: img.naturalHeight, data: c.toDataURL('image/jpeg', quality).split(',')[1] };
}, { b64: original.toString('base64'), maxEdge: MAX_EDGE, quality: QUALITY });
const out = Buffer.from(result.data, 'base64');
writeFileSync(`${OUT_DIR}/placeholder.jpg`, out);
console.log(JSON.stringify({ srcBytes: original.length, srcDims: `${result.srcW}x${result.srcH}`, outBytes: out.length, outKB: +(out.length / 1024).toFixed(1), outDims: `${result.w}x${result.h}`, quality: QUALITY }));
await browser.close();
