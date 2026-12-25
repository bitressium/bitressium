// Scans dist/ for anything that must not go live. Run after a build: npm run launch-check
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const dist = 'dist';
if (!existsSync(dist)) {
  console.error('No dist/ folder. Run npm run build first.');
  process.exit(1);
}

const problems = new Map(); // problem -> pages it appears on
const pages = readdirSync(dist, { recursive: true }).filter((f) => f.endsWith('.html'));

for (const page of pages) {
  const html = readFileSync(join(dist, page), 'utf8');
  const add = (msg) => problems.set(msg, (problems.get(msg) ?? new Set()).add(page));

  for (const [, what] of html.matchAll(/data-missing="([^"]*)"/g)) add(`still needed: ${what}`);
  if (html.includes('1x00000000000000000000AA')) add('still needed: the real Turnstile site key (site.ts)');
  for (const leftover of ['123 456 7890', 'href="#"', 'info@bitressium', 'Angeles']) {
    if (html.includes(leftover)) add(`leftover from the old site: ${leftover}`);
  }
  for (const [, href] of html.matchAll(/(?:href|src)="(\/[^"#?]*)/g)) {
    const target = join(dist, decodeURIComponent(href));
    const isFile = existsSync(target) && statSync(target).isFile();
    if (!isFile && !existsSync(`${target}.html`) && !existsSync(join(target, 'index.html'))) add(`broken link: ${href}`);
  }
}

if (problems.size) {
  console.error(`Not ready to launch (${problems.size}):\n` + [...problems].map(([msg, on]) => `  - ${msg} (${on.size > 3 ? `${on.size} pages` : [...on].join(', ')})`).join('\n'));
  process.exit(1);
}
console.log(`Ready: ${pages.length} pages checked.`);
