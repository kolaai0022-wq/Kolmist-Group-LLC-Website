import puppeteer from 'puppeteer';
import fs        from 'fs';
import path      from 'path';
import { fileURLToPath } from 'url';

const __dirname     = path.dirname(fileURLToPath(import.meta.url));
const screenshotDir = path.join(__dirname, 'temporary screenshots');
if (!fs.existsSync(screenshotDir)) fs.mkdirSync(screenshotDir, { recursive: true });

function nextFilename(label) {
  const existing = fs.readdirSync(screenshotDir)
    .map(f => { const m = f.match(/^screenshot-(\d+)/); return m ? +m[1] : 0; });
  const n = existing.length ? Math.max(...existing) + 1 : 1;
  return path.join(screenshotDir, `screenshot-${n}${label ? '-' + label : ''}.png`);
}

const url    = process.argv[2] || 'http://localhost:3000';
const anchor = process.argv[3] || '';  // e.g. #about
const label  = process.argv[4] || 'section';

const browser = await puppeteer.launch({ headless:true, args:['--no-sandbox'] });
const page    = await browser.newPage();
await page.setViewport({ width:1440, height:900, deviceScaleFactor:1.5 });
await page.goto(url + anchor, { waitUntil:'networkidle2', timeout:30000 });

await page.evaluate(() => {
  document.querySelectorAll('.reveal').forEach(el => el.classList.add('in-view'));
});
await new Promise(r => setTimeout(r, 800));

if (anchor) {
  await page.evaluate((a) => {
    const el = document.querySelector(a);
    if (el) el.scrollIntoView({ behavior:'instant', block:'start' });
  }, anchor);
  await new Promise(r => setTimeout(r, 400));
}

const filepath = nextFilename(label);
await page.screenshot({ path: filepath });
await browser.close();
console.log('Saved:', filepath);
