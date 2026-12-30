import { chromium } from 'playwright';
import { spawn } from 'node:child_process';

const port = 4402;
const base = `http://localhost:${port}`;
const server = spawn('npx', ['astro', 'preview', '--port', String(port)], {
  cwd: process.cwd(),
  stdio: 'ignore',
});
for (let i = 0; i < 120; i++) {
  try {
    if ((await fetch(base)).ok) break;
  } catch {
    /* not up yet */
  }
  await new Promise((r) => setTimeout(r, 250));
}

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
const p = await ctx.newPage();
await p.goto(base, { waitUntil: 'networkidle' });
await p.addStyleTag({ content: '#theming{scroll-margin-top:0}' });
await p.locator('#theming').scrollIntoViewIfNeeded();
await p.waitForTimeout(800);
const out = await p.evaluate(() => {
  const input = [...document.querySelectorAll('#theming input')].find((el) =>
    (el.getAttribute('placeholder') || '').includes('Field'),
  );
  if (!input) return 'no field found';
  const cs = getComputedStyle(input);
  const ph = getComputedStyle(input, '::placeholder');
  return {
    width: Math.round(input.getBoundingClientRect().width),
    fontSize: cs.fontSize,
    placeholderFont: ph.fontSize,
    padding: cs.padding,
    scrollW: input.scrollWidth,
    text: input.getAttribute('placeholder'),
  };
});
console.log(JSON.stringify(out, null, 1));
await b.close();
server.kill('SIGTERM');
