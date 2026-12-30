#!/usr/bin/env node
/**
 * Captures real PNGs of the components from the built site, so the repo can have
 * shareable images (og:image, README, docs) that are literally screenshots of
 * the library rather than mockups.
 *
 * It serves `dist/` with `astro preview`, drives headless Chromium over it, and
 * writes:
 *   public/og.png            1200x630 social preview (hero)
 *   public/shots/hero.png    the workspace mockup, light mode
 *   public/shots/hero-dark.png   the same with the page's dark scheme
 *   public/shots/story-*.png     the three feature rows
 *   public/shots/mini-grid.png   the details band
 *   public/shots/closing.png     the closing call to action
 *
 * Requires the browser once: `pnpm --filter marketing exec playwright install chromium`
 * Run after `pnpm build:site`.
 */
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const outDir = path.join(root, 'public', 'shots');
const port = 4399;
const base = `http://localhost:${port}`;

const server = spawn('npx', ['astro', 'preview', '--port', String(port)], {
  cwd: root,
  stdio: 'ignore',
  detached: true,
});

const stop = () => {
  // Kill the whole process group: npx spawns astro as a child, and leaving that
  // child alive keeps the shell waiting on the command long after Node exits.
  try {
    process.kill(-server.pid, 'SIGTERM');
  } catch {
    server.kill('SIGTERM');
  }
};

// `astro preview` gives no usable readiness signal, so poll until it answers.
async function waitForServer(timeoutMs = 30_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(base);
      if (res.ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`astro preview did not answer on ${base} within ${timeoutMs}ms`);
}

try {
  await waitForServer();
  mkdirSync(outDir, { recursive: true });

  const browser = await chromium.launch();
  /*
   * Retina-scale output, and a fixed light scheme so re-runs are reproducible:
   * the shell reads localStorage before first paint. Reduced motion is emulated
   * deliberately — the hero's load sequence is the only animation on the page and
   * it is gated behind `prefers-reduced-motion`, so this pins the finished state
   * instead of catching a frame mid-sequence, freezes the dot texture, and lets
   * the self-running demo settle on its end state.
   */
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
    colorScheme: 'light',
    reducedMotion: 'reduce',
  });
  await context.addInitScript(() => localStorage.setItem('theme', 'light'));
  const page = await context.newPage();

  const pageErrors = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('console', (msg) => {
    if (msg.type() === 'error') pageErrors.push(`console: ${msg.text()}`);
  });

  await page.goto(base, { waitUntil: 'networkidle' });

  // The showcase islands are `client:visible`, so they only mount once scrolled
  // into view. Walk the page to trigger every one of them.
  await page.evaluate(async () => {
    const step = window.innerHeight / 2;
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 120));
    }
    window.scrollTo(0, 0);
  });
  // Give hydration and RNW's stylesheet injection a moment to settle.
  await page.waitForTimeout(1500);

  /*
    A page that scrolls sideways on a phone is a broken page, and it is easy to
    reintroduce: a grid item spanning past the last column invents an implicit
    track. Measured before anything is captured, so a regeneration fails loudly
    rather than shipping a set of images that quietly cropped the overflow away.
  */
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(400);
  const narrow = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    inner: window.innerWidth,
  }));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(400);
  if (narrow.scroll > narrow.inner + 1) {
    throw new Error(
      `the page scrolls sideways at 390px: scrollWidth ${narrow.scroll} > ${narrow.inner}px viewport`,
    );
  }
  console.log(`✔ no horizontal overflow at 390px (scrollWidth ${narrow.scroll}).`);

  const written = [];
  const shot = async (target, file) => {
    await target.scrollIntoViewIfNeeded();
    await target.screenshot({ path: path.join(outDir, file) });
    written.push(file);
  };

  // The workspace mockup as the library renders it, then with the page's dark
  // scheme switched from the nav (the mockup follows the page appearance).
  const appWindow = page.locator('.hero .app-window');
  await shot(appWindow, 'hero.png');
  await page.locator('#theme-toggle').click();
  await page.waitForTimeout(600);
  await shot(appWindow, 'hero-dark.png');
  await page.locator('#theme-toggle').click();
  await page.waitForTimeout(400);

  // The scroll narrative: one image per feature row plus the details band.
  for (const [index, id] of ['theming', 'product', 'feedback'].entries()) {
    const row = page.locator('.story-row').nth(index);
    if (await row.count()) await shot(row, `story-${id}.png`);
  }
  await shot(page.locator('.details-grid'), 'details.png');
  await shot(page.locator('.control-card'), 'privacy.png');
  await shot(page.locator('.closing'), 'closing.png');

  // Social preview: 1200x630, the 1.91:1 ratio Open Graph wants. The nav is
  // noise in a share card, and the hero is taller than 630px, so measure it and
  // zoom by exactly the factor needed to fit — a hard-coded constant would drift
  // the moment the copy changes length.
  await page.setViewportSize({ width: 1200, height: 1200 });
  await page.addStyleTag({
    content: 'header.nav { display: none !important; }',
  });
  await page.waitForTimeout(300);
  const heroHeight = await page
    .locator('.hero')
    .evaluate((el) => el.getBoundingClientRect().height);
  const zoom = Math.min(1, Number((630 / heroHeight).toFixed(3)));
  await page.addStyleTag({ content: `html { zoom: ${zoom}; }` });
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(root, 'public', 'og.png') });
  written.push(`../og.png (zoom ${zoom} to fit ${Math.round(heroHeight)}px hero)`);

  await browser.close();

  console.log(`captured ${written.length} image(s):`);
  for (const file of written) console.log(`  ✔ ${file}`);

  if (pageErrors.length > 0) {
    console.error(`\n✖ the page reported ${pageErrors.length} error(s) while rendering:`);
    for (const err of pageErrors.slice(0, 5)) console.error(`  ${err}`);
    process.exit(1);
  }
  console.log('\n✔ hydrated with no page errors.');
} catch (err) {
  if (String(err.message).includes('Executable doesn')) {
    console.error(
      '✖ Chromium is missing — run: pnpm --filter marketing exec playwright install chromium',
    );
  } else {
    console.error(`✖ ${err.message}`);
  }
  process.exitCode = 1;
} finally {
  stop();
}
