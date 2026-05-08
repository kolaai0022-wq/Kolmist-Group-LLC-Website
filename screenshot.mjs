import puppeteer from 'puppeteer';
import fs        from 'fs';
import path      from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const screenshotDir = path.join(__dirname, 'temporary screenshots');

if (!fs.existsSync(screenshotDir)) fs.mkdirSync(screenshotDir, { recursive: true });

// Auto-increment filename: screenshot-N[-label].png
function nextFilename(label) {
  const existing = fs.readdirSync(screenshotDir)
    .map(f => { const m = f.match(/^screenshot-(\d+)/); return m ? +m[1] : 0; });
  const n = existing.length ? Math.max(...existing) + 1 : 1;
  return path.join(screenshotDir, `screenshot-${n}${label ? '-' + label : ''}.png`);
}

const url   = process.argv[2] || 'http://localhost:3000';
const label = process.argv[3] || '';

const browser = await puppeteer.launch({
  headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox'],
});

const page = await browser.newPage();
await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1.5 });
await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });

// Trigger all scroll-reveal elements (IntersectionObserver won't fire off-screen in headless)
await page.evaluate(() => {
  document.querySelectorAll('.reveal').forEach(el => el.classList.add('in-view'));
});

// Allow fonts + animations to settle
await new Promise(r => setTimeout(r, 1200));

const filepath = nextFilename(label);
await page.screenshot({ path: filepath, fullPage: true });
await browser.close();

console.log('Screenshot saved:', filepath);
