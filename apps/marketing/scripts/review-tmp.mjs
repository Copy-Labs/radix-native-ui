import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { spawn } from 'node:child_process';

/*
  Serves the built dist/ rather than hitting `astro dev`: the dev server keeps
  stale copies of a page's own <style> block across edits, which shows up as a
  rule that is in the build but not on screen.
*/
const port = 4400;
const base = `http://localhost:${port}`;
const server = spawn('npx', ['astro', 'preview', '--port', String(port)], { cwd: process.cwd(), stdio: 'ignore' });
const stop = () => server.kill('SIGTERM');
for (let i = 0; i < 120; i++) {
  try {
    if ((await fetch(base)).ok) break;
  } catch {
    /* not up yet */
  }
  await new Promise((r) => setTimeout(r, 250));
}

const outDir = '/tmp/rev8';
mkdirSync(outDir, { recursive: true });

const targets = [
  ['01-hero', '.hero'],
  ['02-compare', '#compare'],
  ['03-why', '#why'],
  ['04-components', '#components'],
  ['05-how', '#how'],
  ['06-theming', '#theming'],
  ['07-faq', '#faq'],
  ['08-install', '#install'],
  ['09-cta', '#get-started'],
];

const b = await chromium.launch();
for (const theme of ['light', 'dark']) {
  const ctx = await b.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
    colorScheme: theme,
  });
  await ctx.addInitScript((t) => localStorage.setItem('theme', t), theme);
  const p = await ctx.newPage();
  await p.goto(base, { waitUntil: 'networkidle' });
  await p.addStyleTag({ content: 'astro-dev-toolbar{display:none!important}' });
  // Force every client:visible island to mount.
  await p.evaluate(async () => {
    const step = window.innerHeight / 2;
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 80));
    }
    window.scrollTo(0, 0);
  });
  await p.waitForTimeout(1500);
  for (const [file, sel] of targets) {
    const el = await p.$(sel);
    if (!el) {
      console.log(`✖ ${sel} missing`);
      continue;
    }
    await el.scrollIntoViewIfNeeded();
    await p.waitForTimeout(200);
    await el.screenshot({ path: `${outDir}/${theme}-${file}.png` });
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForTimeout(600);
  await p.screenshot({ path: `${outDir}/${theme}-mobile-full.png`, fullPage: true });
  for (const [file, sel] of [
    ['m-nav', '.nav'],
    ['m-hero', '.hero'],
    ['m-gallery', '#components .gallery'],
    ['m-theming', '#theming .theming'],
    ['m-cta', '.cta'],
  ]) {
    const el = await p.$(sel);
    if (!el) continue;
    await el.scrollIntoViewIfNeeded();
    await p.waitForTimeout(250);
    await el.screenshot({ path: `${outDir}/${theme}-${file}.png` });
  }
  await ctx.close();
  console.log(`✔ ${theme}`);
}
await b.close();
stop();
console.log(outDir);
