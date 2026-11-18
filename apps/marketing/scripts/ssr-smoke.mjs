#!/usr/bin/env node
/**
 * Proves the landing page's central claim: the screen on the page is the real
 * `radix-native-ui` package rendering through `react-native-web`, not a picture
 * of components.
 *
 * Reads the prerendered `dist/index.html` and checks for artefacts only the
 * library's own render path produces — theme ramps, type-scale steps, RNW atomic
 * classes, and the strings the demo passes in as children.
 *
 * Run after `pnpm build:site`. Exits non-zero if any check fails.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const file = path.join(root, 'dist', 'index.html');

let html;
try {
  html = readFileSync(file, 'utf8');
} catch {
  console.error(`✖ ${file} not found — run \`pnpm build:site\` first.`);
  process.exit(1);
}

/* The HTML is minified onto a handful of lines, so count occurrences. */
const count = (needle) => html.split(needle).length - 1;

const checks = [
  {
    name: 'live component island prerendered',
    test: () => count('<astro-island') >= 1,
    detail: `${count('<astro-island')} <astro-island> element(s)`,
  },
  {
    name: 'react-native-web stylesheet classes present',
    test: () => count('class="css-') > 30,
    detail: `${count('class="css-')} atomic RNW classes`,
  },
  {
    name: 'inline styles from the library layout engine',
    test: () => count('style="') > 50,
    detail: `${count('style="')} inline style attributes`,
  },
  {
    name: 'accent ramp color (indigo-11) in rendered output',
    test: () => count('rgba(58,91,199,1.00)') > 0,
    detail: `${count('rgba(58,91,199,1.00)')} occurrences`,
  },
  {
    name: 'gray ramp color (mauve-12) in rendered output',
    test: () => count('rgba(33,31,38,1.00)') > 0,
    detail: `${count('rgba(33,31,38,1.00)')} occurrences`,
  },
  {
    name: 'soft variant alpha fill (indigo + mauve mix)',
    test: () => count('rgba(0,72,240,0.07)') > 0,
    detail: `${count('rgba(0,72,240,0.07)')} occurrences`,
  },
  {
    name: 'type scale step 5 (20px / 28px)',
    test: () => count('font-size:20px;line-height:28px') > 0,
    detail: `${count('font-size:20px;line-height:28px')} occurrences`,
  },
  {
    name: 'type scale step 1 (12px + letter-spacing)',
    test: () => count('letter-spacing:0.0025px') > 0,
    detail: `${count('letter-spacing:0.0025px')} occurrences`,
  },
  {
    name: 'no eyebrow / gradient-headline / reveal scaffolding',
    test: () => count('eyebrow') === 0 && count('reveal') === 0 && count('data-delay') === 0,
    detail: `${count('eyebrow')} eyebrow, ${count('reveal')} reveal, ${count('data-delay')} data-delay`,
  },
];

const sentinels = [
  ['Hero headline', 'that feel native.'],
  ['Install command', 'npm install radix-native-ui'],
  ['Inputs showcase', 'Fields that know what they are.'],
  ['Underline hero field', 'What should we call you?'],
  ['Focus screen heading', 'Good morning, Junior'],
  ['Focus screen card', 'A clear day ahead.'],
  ['Button.Icon label', 'Start focus'],
  ['Switch label inside the screen', 'Quiet hours'],
  ['Compatibility list', 'Android'],
  ['Workspace mockup', 'Good morning, Junior'],
  ['Theming story', 'One provider. Every colour follows.'],
  ['Fields story', 'Fields that know what they are.'],
  ['Feedback story', 'Motion that answers you.'],
  ['Details section', 'made fast.'],
  ['Details card', 'Compound by default'],
  ['Details card', 'Tokens in context'],
  ['Details card', 'Feedback on commit'],
  ['Privacy section', 'Privacy and control'],
  ['Privacy section', 'Your app stays'],
  ['Privacy section', 'No telemetry, no account'],
  ['Closing CTA', 'Get ahead of your day.'],
];

for (const [label, text] of sentinels) {
  checks.push({
    name: `${label} rendered as real text`,
    test: () => count(text) > 0,
    detail: `${count(text)} occurrence(s) of "${text}"`,
  });
}

// A genuine React render respects state: content behind a closed overlay is not
// in the tree. If these appear, the prerender stopped being a real render.
for (const [label, text] of [
  ['Select content (dropdown closed)', 'JPY'],
  ['Inactive tab content', 'Two open reviews'],
  ['Mount-time toast', 'Upload complete'],
]) {
  checks.push({
    name: `${label} not prerendered`,
    test: () => count(text) === 0,
    detail: `found ${count(text)} occurrence(s) of "${text}", expected 0`,
  });
}

let failed = 0;
for (const check of checks) {
  const ok = check.test();
  if (!ok) failed += 1;
  console.log(`${ok ? '✔' : '✖'} ${check.name} — ${check.detail}`);
}

console.log(
  failed === 0
    ? `\n${checks.length}/${checks.length} checks passed: the screen is a real render.`
    : `\n${failed}/${checks.length} checks failed.`,
);
process.exit(failed === 0 ? 0 : 1);
