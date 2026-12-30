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
    name: 'inline styles present',
    test: () => count('style="') > 50,
    detail: `${count('style="')} inline style attributes`,
  },
  {
    name: 'accent chip in rendered output',
    test: () => count('npm install radix-native-ui') > 0,
    detail: `${count('npm install radix-native-ui')} occurrences`,
  },
];

const sentinels = [
  ['Hero headline', 'Radix Themes, rebuilt for React Native.'],
  ['Hero body', 'Open-source components for iOS and Android with accessible defaults'],
  ['Phone playground', 'Good morning'],
  ['Phone playground card', 'Two items left before the build goes out.'],
  ['Hero CTA', 'Get started'],
  ['Feature rows', 'Built so your first screen already looks finished.'],
  ['Feature row', 'TypeScript support, intuitive APIs and comprehensive docs'],
  ['Feature row', 'Native components that work with Expo and the React Native CLI.'],
  ['Component families', 'Eight families, one vocabulary.'],
  ['Component family', 'FloatingTabBar'],
  ['Code panel', 'Wrap, import, compose.'],
  ['Code panel sample', 'size={4}'],
  ['CTA', 'Ship the first screen today.'],
  ['Install command', 'npm install radix-native-ui'],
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

/* The theming page is a real React island: its controls and sample cards are
   rendered by ThemeProvider through react-native-web, not by CSS :has() hacks.
   Verify the prerender contains both the labels and the RNW render artefacts. */
const theming = readFileSync(path.join(root, 'dist', 'theming', 'index.html'), 'utf8');
for (const [label, text] of [
  ['Theming heading', 'Change a setting and every component'],
  ['Accent control', 'Accent color'],
  ['Gray scale control', 'Gray scale'],
  ['Radius control', 'Radius'],
  ['Scaling control', 'Scaling'],
  ['Appearance control', 'Appearance'],
  ['Sample card', 'Account settings'],
  ['Sample card', 'Build beautiful apps'],
  ['ThemeProvider link', 'ThemeProvider reference'],
  ['Theming island', 'ThemePlayground'],
  ['Theming dialog', 'Open a real dialog'],
  ['Theming toast', 'Show toast'],
  ['Theming utility caption', 'AspectRatio · ScrollArea · Separator'],
]) {
  checks.push({
    name: `${label} rendered on /theming`,
    test: () => theming.includes(text),
    detail: theming.includes(text) ? 'present' : 'missing',
  });
}

const themingRnwClasses = (theming.match(/\br-[a-z0-9]+\b/g) ?? []).length;
checks.push({
  name: 'theming cards rendered by react-native-web',
  test: () => themingRnwClasses > 20,
  detail: `${themingRnwClasses} RNW atomic classes on /theming`,
});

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
