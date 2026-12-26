#!/usr/bin/env node
/**
 * Check that the live site serves the build we just published.
 * Usage: node scripts/deploy/check-live.mjs <build id>
 *
 * The build id is part of a file path, so finding that file proves the new
 * version is being served and not a cached older one.
 */
const buildId = process.argv[2];
if (!buildId) {
  console.error('Usage: check-live.mjs <build id>');
  process.exit(2);
}

const MAIN = 'https://policyecho.russkysong.com';
const FALLBACK = 'https://policyecho.pages.dev';
const ATTEMPTS = Number(process.env.LIVE_ATTEMPTS ?? 12);
const WAIT_MS = Number(process.env.LIVE_WAIT_MS ?? 10_000);

const CHECKS = [
  { path: `/_next/static/${buildId}/_buildManifest.js`, text: '__BUILD_MANIFEST' },
  { path: '/', text: 'PolicyEcho' },
  { path: '/tracker', text: 'PolicyEcho' },
  { path: '/methodology', text: 'How we grade' },
  { path: '/pattern/un-crc-1', text: 'PolicyEcho' },
  { path: '/sitemap.xml', text: '/pattern/un-crc-1' },
  { path: '/launcher', gone: true },
];

class Blocked extends Error {}

async function check(base, { path, text, gone }) {
  const res = await fetch(`${base}${path}?check=${buildId}-${Date.now()}`, { signal: AbortSignal.timeout(15_000) });
  // A bot wall says nothing about the site itself.
  if (res.status === 429 || (res.status === 403 && res.headers.has('cf-mitigated'))) throw new Blocked(`${path} refused automated visits`);
  if (gone) return res.status === 404 ? null : `${path} still answers with ${res.status}`;
  if (res.status !== 200) return `${path} answered ${res.status}`;
  return (await res.text()).includes(text) ? null : `${path} does not contain "${text}"`;
}

async function problemsAt(base) {
  const results = await Promise.all(CHECKS.map((c) => check(base, c).catch((e) => {
    if (e instanceof Blocked) throw e;
    return `${c.path} failed: ${e.message}`;
  })));
  return results.filter(Boolean);
}

let base = MAIN;
let problems = [];
for (let i = 1; i <= ATTEMPTS; i++) {
  try {
    problems = await problemsAt(base);
  } catch (e) {
    problems = [e.message];
    if (base === MAIN) {
      console.log(`${MAIN} refused automated visits; checking ${FALLBACK}, which serves the same deployment.`);
      base = FALLBACK;
      continue;
    }
  }
  if (problems.length === 0) {
    console.log(`Live site OK at ${base}: ${CHECKS.length} checks passed.`);
    process.exit(0);
  }
  console.log(`Attempt ${i} of ${ATTEMPTS}: ${problems.join('; ')}`);
  if (i < ATTEMPTS) await new Promise((r) => setTimeout(r, WAIT_MS));
}
for (const p of problems) console.error(`FAIL ${p}`);
process.exit(1);
