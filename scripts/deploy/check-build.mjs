#!/usr/bin/env node
/** Check the built site in out/ before it is published. Usage: node scripts/deploy/check-build.mjs */
import fs from 'node:fs';
import path from 'node:path';

const OUT = 'out';
const MIN_PATTERNS = 572;
const problems = [];
const need = (ok, message) => { if (!ok) problems.push(message); };
const exists = (file) => fs.existsSync(path.join(OUT, file));

for (const page of ['index', 'tracker', 'methodology', 'laws', 'ledger', 'forecast', 'lexicon', 'changelog', '404']) {
  need(exists(`${page}.html`), `missing page: ${page}.html`);
}
for (const file of ['_headers', 'sitemap.xml', 'robots.txt', 'patterns-list.json']) need(exists(file), `missing file: ${file}`);

const patternDir = path.join(OUT, 'pattern');
const pages = fs.existsSync(patternDir) ? fs.readdirSync(patternDir).filter((f) => f.endsWith('.html')).length : 0;
need(pages >= MIN_PATTERNS, `only ${pages} pattern pages, expected at least ${MIN_PATTERNS}`);

need(!exists('launcher.html') && !exists('launcher'), 'the old launcher page is back');
need(exists('_headers') && fs.readFileSync(path.join(OUT, '_headers'), 'utf8').includes('https://us.i.posthog.com'),
  '_headers does not allow the PostHog host, so counting would be blocked');

const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
if (!key) {
  problems.push('NEXT_PUBLIC_POSTHOG_KEY is not set, so the bundle cannot be checked for it');
} else {
  const chunks = path.join(OUT, '_next', 'static');
  const inBundle = fs.existsSync(chunks) && fs.readdirSync(chunks, { recursive: true })
    .some((f) => f.endsWith('.js') && fs.readFileSync(path.join(chunks, f), 'utf8').includes(key));
  need(inBundle, 'the PostHog key is not in the built scripts, so counting would stop');
}

if (problems.length > 0) {
  for (const p of problems) console.error(`FAIL ${p}`);
  process.exit(1);
}
console.log(`Build OK: ${pages} pattern pages, key pages present, counting key present.`);
