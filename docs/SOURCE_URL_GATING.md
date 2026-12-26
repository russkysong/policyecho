# Source URL gating (CI-safe)

PolicyEcho embeds hundreds of primary URLs (global + Korean). Live HTTP crawling
is useful locally but **too flaky for a hard CI gate**: law.go.kr / assembly /
ministry WAFs return intermittent 403/5xx, and a full crawl can take tens of
minutes.

## What already exists

| Command | What it checks | Safe as CI gate? |
|---|---|---|
| `npm run check-data` (`scripts/verify/check-pattern-quality.mjs`) | Pattern id sync, no bare ministry homepage Korean sources, stale count claims | **Yes** — local, deterministic |
| `npm run verify-source-shapes` (`scripts/verify/validate-source-url-shapes.mjs`) | Every `pattern.sources[].url` / `koreanSource` / `globalSource` is non-empty `http(s)` | **Yes** — shape only, no network |
| `npm run verify-sources` (`scripts/verify/verify-source-urls.mjs`) | Live HEAD/GET (+ curl fallback) across embedded URLs | **No as hard gate** — run manually / nightly; expect flakes |

## What would be needed for dead-URL gating (without inventing a flaky crawl)

1. **Shape gate (done):** reject empty / non-http(s) `sources` URLs.
2. **Allowlisted live probe (optional):** a small curated set (~20–40) of
   high-value statutes (`lsId=…` AI Basic Act, PIPA, etc.) checked regularly,
   without blocking a change when one fails.
3. **Archive coverage:** `data/source-archives.json` already tracks Wayback
   snapshots; a future gate can require “global + Korean primary has an archive
   OR is on an allowlist of known-live hosts,” without hitting every origin live.
4. **Do not** add a PR job that crawls every URL — it will flake and train
   people to skip CI.

## Korean statute URL preference

Prefer, in order:

1. `https://www.law.go.kr/lsInfoP.do?lsId=######` — stable statute id
2. `https://www.law.go.kr/법령/{법령명}` — name-path permalink
3. Search / fabricated `lsiSeq` deep-links — **avoid shipping these**

Helpers: `stableLawGoKrUrl()`, `lawGoKrLsIdUrl()`, `lawGoKrPermalinkUrl()` in
`lib/korean-law-explorer.ts`. Law Explorer cards link via `lawInfoUrl`
(stable), not the search fallback.
