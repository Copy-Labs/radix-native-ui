#!/usr/bin/env node
/**
 * Structural verification of the v0 redesign against the supplied design
 * identity. Reports what matches and what doesn't (DOM-level, since image
 * comparison isn't available here).
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const base = process.env.SITE_URL ?? 'http://localhost:4321';

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });

let failed = 0;
const check = (label, cond, detail) => {
  console.log(`${cond ? '✔' : '✖'} ${label}${cond ? '' : ' — ' + detail}`);
  if (!cond) failed += 1;
};

/* ---------------- landing ---------------- */
await page.goto(`${base}/`, { waitUntil: 'networkidle' });
await page.waitForTimeout(1500);

const landing = await page.evaluate(() => {
  const r = (s) => getComputedStyle(document.querySelector(s));
  const body = document.body;
  const fontsLoaded = Object.fromEntries([
    'Bricolage', 'Schibsted', 'JetBrains',
  ].map((word) => {
    const family = Object.keys(document.fonts).length >= 0
      ? [...document.fonts].map((f) => f.family).find((fam) => fam.toLowerCase().includes(word.toLowerCase()))
      : null;
    return [word, family ? document.fonts.check('16px ' + family) : null];
  }));
  return {
    bg: r('main.v0').backgroundColor,
    mainBg: r('main.v0').backgroundColor,
    bodyColor: getComputedStyle(body).color,
    h1Font: r('main.v0 h1, main.v0 .disp').fontFamily,
    bodyFont: r('main.v0').fontFamily,
    fontsLoaded,
    h1Weight: r('main.v0 h1').fontWeight,
    h1LetterSpacing: r('main.v0 h1').letterSpacing,
    stageVisible: !!document.querySelector('main.v0 .stage'),
    accentSwatches: [...document.querySelectorAll('main.v0 .sw')].length,
    heroText: document.querySelector('main.v0 h1')?.textContent?.trim(),
    familyLinks: [...document.querySelectorAll('main.v0 .rowline > a')].map((a) => a.textContent.trim()),
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  };
});

check('landing: page background #F6F7FB', landing.mainBg === 'rgb(246, 247, 251)', JSON.stringify(landing));
check('landing: hero headline matches design', (landing.heroText ?? '').includes('Radix Themes, rebuilt for React Native.'));
check('landing: Bricolage Grostice on display (loaded)', landing.fontsLoaded.Bricolage === true, JSON.stringify(landing.fontsLoaded));
check('landing: Schibsted Grotesk on page body', landing.fontsLoaded.Schibsted === true, JSON.stringify(landing.fontsLoaded));
check('landing: Bricolage weight 800 + negative tracking', landing.h1Weight === '800' && parseFloat(landing.h1LetterSpacing) <= -2, `w=${landing.h1Weight} ls=${landing.h1LetterSpacing}`);
check('landing: phone playground present with 6 accent swatches', landing.stageVisible && landing.accentSwatches === 6, `swatches=${landing.accentSwatches}`);
check('landing: eight family names in catalogue',
  ['Layout', 'Typography', 'Forms', 'Data display', 'Navigation', 'Overlays', 'Disclosure', 'Utilities'].every((f) => landing.familyLinks.includes(f)),
  JSON.stringify(landing.familyLinks));
check('landing: no horizontal overflow', landing.scrollWidth <= landing.innerWidth + 1, `scroll=${landing.scrollWidth} inner=${landing.innerWidth}`);

/* landing :has() playground control — accent swatch changes --accent */
const hasCheck = await page.evaluate(() => {
  const stage = document.querySelector('main.v0 .stage');
  const before = getComputedStyle(stage).backgroundColor;
  document.querySelector('#a2')?.click();
  const after = getComputedStyle(stage).backgroundColor;
  return { before, after, changed: before !== after };
});
check('landing: :has() accent control works (swatch click changes stage)', hasCheck.changed, JSON.stringify(hasCheck));

/* ---------------- components ---------------- */
await page.goto(`${base}/components/`, { waitUntil: 'networkidle' });
await page.waitForTimeout(1200);
const comp = await page.evaluate(() => {
  const r = (s) => getComputedStyle(document.querySelector(s));
  const sideLinks = [...document.querySelectorAll('main.comp .side a')].map((a) => a.textContent.trim());
  const h1 = document.querySelector('main.comp h1')?.textContent?.trim();
  return {
    h1,
    sideLinks,
    sections: [...document.querySelectorAll('main.comp .sec')].map((s) => s.id),
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  };
});
check('components: h1 matches design', comp.h1 === 'Components');
check('components: 8 family sections present',
  ['layout', 'typography', 'forms', 'data', 'nav', 'overlays', 'disclosure', 'utilities'].every((id) => comp.sections.includes(id)),
  JSON.stringify(comp.sections));
check('components: side nav present', comp.sideLinks.length >= 8, JSON.stringify(comp.sideLinks));
check('components: no horizontal overflow', comp.scrollWidth <= comp.innerWidth + 1, `scroll=${comp.scrollWidth} inner=${comp.innerWidth}`);

/* ---------------- fields + tabbar preserved ---------------- */
await page.goto(`${base}/fields/`, { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
const fieldsText = await page.evaluate(() => document.querySelector('.field-compare h1')?.textContent?.trim());
check('fields page preserved', fieldsText === 'TextField & TextArea', String(fieldsText));

await page.goto(`${base}/tabbar/`, { waitUntil: 'networkidle' });
await page.waitForTimeout(800);
const tabbarText = await page.evaluate(() => document.querySelector('.tabbar-hero h1')?.textContent?.trim());
check('tabbar page preserved', tabbarText === 'FloatingTabBar', String(tabbarText));

await browser.close();

console.log(errors.length ? `\n✖ ${errors.length} errors:` : '\n✔ no page errors.');
errors.slice(0, 8).forEach((e) => console.log(`  ${e}`));
failed += errors.length ? 1 : 0;
process.exit(failed === 0 ? 0 : 1);
