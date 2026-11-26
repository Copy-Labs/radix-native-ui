#!/usr/bin/env node
/**
 * Screenshot harness for the v0 redesign:
 *   - / and /components, both at 1440px and 390px
 *   - /fields and /tabbar (shared pages, kept intact), 1440px
 *   - dark mode variant of the landing page (via the site theme toggle)
 * Reports horizontal overflow and page errors.
 *
 * Run after `pnpm build:site`. Requires playwright (marketing devDep) and a
 * serving `astro preview` on http://localhost:4321 (or set SITE_URL).
 */
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const outDir = path.join(root, 'shots', 'v0');
const base = process.env.SITE_URL ?? 'http://localhost:4321';
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 2,
  colorScheme: 'light',
});
await context.addInitScript(() => {
  localStorage.setItem('theme', 'light');
});
const page = await context.newPage();

const errors = [];
page.on('response', (res) => {
  if (res.status() >= 400) errors.push(`${res.status()} ${res.url()}`);
});
page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
});

const written = [];
async function shot(url, name) {
  await page.goto(`${base}${url}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);
  // measure horizontal overflow at 390px before capturing
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(400);
  const narrow = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    inner: window.innerWidth,
  }));
  if (narrow.scroll > narrow.inner + 1) errors.push(`${url}: horizontal overflow ${narrow.scroll}`);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(outDir, name), fullPage: false });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(400);
  const wide = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth }));
  await page.screenshot({ path: path.join(outDir, name.replace('.png', '-390.png')) });
  written.push(`${name} + ${name.replace('.png', '-390.png')} (390px scrollWidth ${wide.scroll})`);
}

await shot('/', 'landing-1440.png');
await shot('/components/', 'components-1440.png');
await shot('/fields/', 'fields-1440.png');
await shot('/tabbar/', 'tabbar-1440.png');

// Dark mode landing (via the site's toggle)
await page.goto(`${base}/`, { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
await page.click('#theme-toggle');
await page.waitForTimeout(700);
await page.screenshot({ path: path.join(outDir, 'landing-1440-dark.png'), fullPage: false });

// Dark mode components page via the site toggle too
await page.goto(`${base}/components/`, { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
await page.click('#theme-toggle');
await page.waitForTimeout(700);
await page.screenshot({ path: path.join(outDir, 'components-1440-dark.png'), fullPage: false });

await browser.close();
console.log(`wrote ${written.length} screenshots to ${outDir}:`);
for (const f of written) console.log(`  ✔ ${f}`);
if (errors.length) {
  console.error(`\n✖ ${errors.length} issue(s):`);
  errors.slice(0, 10).forEach((e) => console.error(`  ${e}`));
  process.exit(1);
}
console.log('\n✔ no page errors or horizontal overflow.');
