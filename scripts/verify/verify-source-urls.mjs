/**
 * HTTP check for URLs embedded in lib/patterns.ts, lib/matrix-korea-proof.ts,
 * app/lib/echoPatterns.ts, app/lib/echo-pattern-evidence.ts, pilot citations,
 * and the quote bank.
 * Run: npm run verify-sources
 *
 * Notes:
 * - Headers include Referer + Accept-Language — some WAFs allow these where bare fetch was 403.
 * - After fetch, 403 → GET retry → curl fallback (different TLS stack; often succeeds on macOS).
 * - law.go.kr: HEAD may be 404 while GET is 200.
 * - Transient 5xx (502/503/…) is retried once after 2.5s — external parliament/agency servers
 *   flake under bot-detection. A persistent 5xx still fails; 404 is never retried.
 * - Playwright is intentionally not a dependency — use a browser for anything still 403.
 */
import { execFileSync } from 'child_process';
import assert from 'node:assert/strict';
import fs from 'fs';
import path from 'path';
import os from 'node:os';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..', '..');

const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

/** Many CDNs/WAFs reject requests with no Referer or Accept-Language. */
const browserHeaders = {
  'User-Agent': UA,
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
  'Accept-Language': 'en-US,en;q=0.9,ko;q=0.8',
  Referer: 'https://www.google.com/',
  'Cache-Control': 'no-cache',
};

const re = /https?:\/\/[^\s'"`]+/g;

function collectUrls() {
  const set = new Set();
  for (const rel of ['lib/patterns.ts', 'lib/matrix-korea-proof.ts', 'app/lib/echoPatterns.ts', 'app/lib/echo-pattern-evidence.ts', 'lib/pilot-echo-evidence.ts', 'data/pattern-quote-bank.json']) {
    const t = fs.readFileSync(path.join(root, rel), 'utf8');
    let m;
    while ((m = re.exec(t))) {
      let u = m[0];
      u = u.replace(/[,;.]+$/, '');
      if (u.endsWith('.')) u = u.slice(0, -1);
      set.add(u);
    }
  }
  return [...set].sort();
}

async function fetchStatus(method, url) {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), 25000);
  try {
    const r = await fetch(url, {
      method,
      redirect: 'follow',
      signal: ctrl.signal,
      headers: browserHeaders,
    });
    return { status: r.status, finalUrl: r.url };
  } catch (e) {
    return { error: String(e?.cause?.message || e?.message || e) };
  } finally {
    clearTimeout(id);
  }
}

/** curl uses LibreSSL/OpenSSL — sometimes passes WAFs that block Node. */
function curlHttpCode(url) {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'policyecho-source-'));
  const cookies = path.join(scratch, 'cookies');
  try {
    const out = execFileSync(
      'curl',
      [
        '-s',
        '-o',
        '/dev/null',
        '-w',
        '%{http_code}',
        '-L',
        '-c', cookies,
        '-b', cookies,
        '--max-time',
        '22',
        '-A',
        UA,
        '-e',
        'https://www.google.com/',
        '-H',
        'Accept-Language: en-US,en;q=0.9',
        url,
      ],
      { encoding: 'utf8', maxBuffer: 2 * 1024 * 1024 }
    );
    const n = parseInt(String(out).trim(), 10);
    return Number.isFinite(n) ? n : 0;
  } catch {
    return 0;
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
  }
}

function classify(out, { viaCurl = false } = {}) {
  if (out.status >= 200 && out.status < 400)
    return { ok: true, kind: viaCurl ? 'ok_curl' : 'ok', viaCurl, ...out };
  if (out.status === 403) return { ok: false, kind: 'forbidden', ...out };
  if (out.status === 404 || out.status >= 500)
    return { ok: false, kind: 'broken', ...out };
  if (out.status >= 400) return { ok: false, kind: 'http_error', ...out };
  if (out.error?.includes('certificate') || out.error?.includes('fetch failed'))
    return { ok: false, kind: 'tls_or_network', ...out };
  if (out.error?.includes('redirect') || out.error?.includes('Redirect'))
    return { ok: false, kind: 'redirect_loop', ...out };
  if (out.error) return { ok: false, kind: 'network', ...out };
  return { ok: false, kind: 'unknown', ...out };
}

/** HEAD → GET; curl if Node still sees 403 or TLS failure. */
async function check(url, retried = false) {
  let out = await fetchStatus('HEAD', url);
  if (out.status === 404 || out.status === 405 || out.status === 501 || out.status >= 500) {
    out = await fetchStatus('GET', url);
  }
  if (out.error) {
    out = await fetchStatus('GET', url);
  }
  if (out.status === 405 || out.status === 501) {
    out = await fetchStatus('GET', url);
  }
  if (out.status === 403) {
    out = await fetchStatus('GET', url);
  }

  if (out.error) {
    const c = classify(out);
    if (c.kind === 'tls_or_network' || c.kind === 'redirect_loop' || c.kind === 'network') {
      const code = curlHttpCode(url);
      if (code >= 200 && code < 400) {
        return classify({ status: code, finalUrl: url }, { viaCurl: true });
      }
    }
    return c;
  }

  const result = classify(out);
  if (result.ok) return result;

  if (result.kind === 'forbidden' || result.kind === 'http_error') {
    const code = curlHttpCode(url);
    if (code >= 200 && code < 400) {
      return classify({ status: code, finalUrl: url }, { viaCurl: true });
    }
  }

  // Retry transient 5xx once — external parliament/agency servers (camara.leg.br,
  // kotsa.or.kr, …) intermittently throw 502/503 under bot-detection then return 200. A
  // persistent 5xx still fails the gate after the retry. 404 is NOT retried (genuinely missing).
  if (!retried && result.kind === 'broken' && out.status >= 500) {
    await new Promise((r) => setTimeout(r, 2500));
    return check(url, true);
  }

  return result;
}

const urls = collectUrls();
const rows = [];

// Bound parallel reads so a source audit does not take a serial timeout per URL.
for (let start = 0; start < urls.length; start += 6) {
  const batch = await Promise.all(urls.slice(start, start + 6).map(async url => ({ url, ...await check(url) })));
  for (const r of batch) {
    const { url } = r;
    rows.push(r);
    const tag =
      r.kind === 'ok'
        ? 'OK'
        : r.kind === 'ok_curl'
          ? 'OK*'
          : r.kind === 'forbidden'
            ? '403?'
            : r.kind === 'broken'
              ? 'BROKEN'
              : r.kind === 'tls_or_network'
                ? 'TLS'
                : r.kind === 'redirect_loop'
                  ? 'REDIR'
                  : 'FAIL';
    const curlNote = r.viaCurl ? ' (curl)' : '';
    const line = `${tag.padEnd(6)} ${r.status ?? '---'} ${url}${curlNote}${r.error ? ` (${r.error})` : ''}`;
    console.log(line);
  }
}
assert.equal(rows.length, urls.length, 'Every collected URL must be checked');
assert.equal(new Set(rows.map(r => r.url)).size, urls.length, 'URL results must remain unique');

const forbidden = rows.filter((r) => r.kind === 'forbidden');
const broken = rows.filter((r) => r.kind === 'broken');
const tls = rows.filter((r) => r.kind === 'tls_or_network');
const redirects = rows.filter((r) => r.kind === 'redirect_loop');
const okCurl = rows.filter((r) => r.kind === 'ok_curl');
console.log('');
console.log(
  `Summary: ${rows.length} URLs — ${rows.filter((r) => r.ok).length} OK (${okCurl.length} via curl fallback), ${forbidden.length} HTTP 403 (open in browser if needed), ${broken.length} hard 404/5xx, ${tls.length} TLS/network, ${redirects.length} redirect loop`
);
// Fail on hard 404/5xx, OR when nothing was reachable at all (DNS/TLS fully blocked) —
// a source-first product should never "pass" a run where zero URLs resolved.
const okCount = rows.filter((r) => r.ok).length;
const networkBlocked = okCount === 0 && rows.length > 0;
if (networkBlocked) {
  console.log(`\n⚠️  0 of ${rows.length} URLs reachable — network/DNS likely blocked. Treating as failure; re-run with a working connection.`);
}
process.exitCode = broken.length > 0 || networkBlocked ? 1 : 0;
