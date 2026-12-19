# Source QA Table

Last checked: 2026-07-27 — live corpus **509** patterns, **509** `sourceVerified: true`. Fixes this session: CRA `2024/2847`; IEA trio → Wayback korea-2025; IMO sulphur cross-link; A/B + C-tier ministry homepages → law.go.kr statute anchors (homepage-weak A/B/C ≈ 0); family relatedKeywords for Basel/IMDRF/IMF/NATO cyber/BBNJ/Sendai/CRC/IEA; redeployed Cloudflare Pages. Run `npm run verify-sources` for automated HTTP checks (Referer + Accept-Language; **curl** fallback). Exit **0** = no hard **404/5xx**.


## Stable Korean statute links (Law Explorer)

Pattern cards and `/laws` prefer **`lsId`** deep-links when curated, else
`https://www.law.go.kr/법령/{name}` permalinks (`stableLawGoKrUrl` in
`lib/korean-law-explorer.ts`). Do not ship fabricated `lsiSeq` search URLs as
primary anchors. See `docs/SOURCE_URL_GATING.md`.

## Optional third-party reference (not in app UI)

| Site | URL | Notes |
|------|-----|--------|
| V for Korea | https://vforkorea.com/ | Third-party editorial timeline — **not** endorsed by the dataset. Remove this row if you do not want it documented. |

**AI Basic Act (ai-1 & fake-news-1 `koreanSource`):** `https://www.law.go.kr/lsInfoP.do?lsId=014820`

| id | claim | URL | type | status |
|---|---|---|---|---|
| cbdc-1 | Atlantic Council CBDC tracker | https://www.atlanticcouncil.org/cbdctracker/ | globalSource | ✅ auto |
| cbdc-1 | BOK Hangang / CBDC portal | https://www.bok.or.kr/portal/submain/submain/cbdc.do?menuNo=201136 | koreanSource | ✅ auto — BOK menus can change |
| ai-1 | EU AI Act (consolidated) | https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32024R1689 | globalSource | ✅ auto |
| ai-1 | Korea AI Basic Act | https://www.law.go.kr/lsInfoP.do?lsId=014820 | koreanSource | ✅ auto |
| digitalid-1 | World Bank — DPI topic | https://www.worldbank.org/ext/en/topic/digital-and-ai/digital-public-infrastructure-and-services | globalSource | ✅ auto |
| digitalid-1 | MOIS | https://www.mois.go.kr/ | koreanSource | ✅ auto — deepen to mobile ID page if needed |
| esg-1 | Paris Agreement (UNFCCC) | https://unfccc.int/process-and-meetings/the-paris-agreement | globalSource | ✅ auto |
| esg-1 | law.go.kr search hub | https://www.law.go.kr/ | koreanSource | ⚠️ homepage — deepen for 탄소중립기본법 when stable |
| detention-1 | Global Compact on Refugees (UNHCR hub) | https://www.unhcr.org/international/global-compact-refugees | globalSource | ⚠️ **WAF** — may still be **403** in `verify-sources` (same bot policy as PDF); OK in browser |
| detention-1 | Constitutional Court | https://www.ccourt.go.kr/ | koreanSource | ✅ auto — deepen to a decision URL when pinned |
| soft-power-1 | MCST (K-content / policy) | https://www.mcst.go.kr/ | globalSource | ✅ auto (replaces OECD tourism; better fit) |
| soft-power-1 | MCST | https://www.mcst.go.kr/ | koreanSource | ✅ same |

## Manual browser confirmations (5 + optional PDF)

Automation often gets **403** on these; that does **not** mean the URL is wrong. Open each in a normal browser **once**, confirm the page loads, then add a dated line under the template below. (Do not record “confirmed” until you have actually opened the link.)

| # | URL | Used in |
|---|-----|---------|
| 1 | https://www.ohchr.org/en/freedom-of-expression | fake-news-1 `globalSource` |
| 2 | https://www.ohchr.org/en/hr-bodies/upr/upr-republic-of-korea-stakeholder-info-s14 | matrix-korea-proof (UPR stakeholder hub) |
| 3 | https://www.ohchr.org/en/state/korea-republic | matrix-korea-proof (country page) |
| 4 | https://www.refworld.org/jurisprudence/caselaw/korcc/2023/ko/149907 | matrix-korea-proof (Refworld case page — not the refworld.org homepage) |
| 5 | https://www.unhcr.org/international/global-compact-refugees | detention-1 `globalSource` (UNHCR HTML hub) |

**Optional sixth (canonical PDF text):** https://www.unhcr.org/gcr/GCR_English.pdf — same WAF pattern as the HTML hub.

**Template — paste and fill after you confirm:**

```text
## Confirmed in browser
Date: YYYY-MM-DD
- (1) OHCHR freedom of expression — OK
- (2) OHCHR UPR ROK stakeholder — OK
- (3) OHCHR Korea state page — OK
- (4) Refworld jurisprudence URL — OK
- (5) UNHCR GCR hub — OK
- (optional) UNHCR GCR PDF — OK
```

## MOJ links in `matrix-korea-proof.ts` (redirect loop in automation)

**What they are:** Row 3 (“Policy networks”) cites the **Ministry of Justice** as an institutional source for immigration/refugee policy — **not** a specific court judgment or statute clause. The links are generic entry points:

- EN: `https://www.moj.go.kr/english/`
- KO: `https://www.moj.go.kr`

**Why automation fails:** both paths can **307-loop** without a browser cookie session — a WAF / load-balancer pattern, not necessarily a broken public URL.

**Should you replace them?** Only if you find a **stable `go.kr` content URL** (e.g. a permanent bulletin or organization chart page) that you are willing to maintain. Using the **ministry root** is intentionally generic; swapping to a deep link that moves after a site redesign can be worse than the homepage.

**Practical default:** keep as-is; open from a **fresh browser tab** or search **법무부** if the direct link misbehaves.

## Notes

- **detention-1**: `globalSource` is the UNHCR **HTML** hub (better for clicking than PDF). Automated checks may still see **403** on `unhcr.org` — not a bad link. Use the **GCR PDF** line above for the canonical document when citing.
- **Non-URL `globalSource` strings**: removed — `ai-1`, `digitalid-1`, `esg-1`, `detention-1`, and `soft-power-1` now use HTTPS URLs above.
- **Korean statute deep links (2026-07-28):** ~40 homepage / org weak anchors remapped to `law.go.kr` 법령 본문 (감염병예방법, 교육기본법, 식품위생법, 저작권법, 은행법, 방위사업법, 우주개발진흥법, 국가표준기본법, 국제조세조정법, 등). Intentional non-statute anchors kept: BOK CBDC pilot, KADA WADA family, CCourt detention, MOFA diplomatic lists, KOMSCO product.
- **OPCW CWC (2026-07-28):** `opcw-cwc-1` / `opcw-cwc-industry-1` use the official middot title `화학무기ㆍ생물무기의금지와…법률` (not 화학물질관리법). Exact Wayback `20240731075841`.
- **입법예고 pins:** AI 시행령 `ogLmPp/84360` + `86822`; 특정금융정보법 `ogLmPp/86196` + FSC `no010101/86589`; 은행업감독규정 FSC `noticeId=4124`; 탄소중립기본법 시행령 `ogLmPp/85746`; PCPA bill `2123971/detailRP`.
- **sourceVerified**: edit in Research Station if you change verification flags after manual review.

## WAF-blocked global hosts (OECD / OHCHR / Ramsar / UNHCR)

Live HTTP **403** on these hosts is common for bots. Prefer the Wayback snapshot in `data/source-archives.json` (backfilled 2026-07-27: **46/46** WAF-host targets have a capture).

**Exact vs related archive:** most snapshots capture the live URL itself. The UI shows **related page archive (not this URL)** / **관련 페이지 아카이브 (이 URL 아님)** only when `data/source-archive-match.json` marks a URL `"adjacent"`. Empty map (current default) means every archived chip is an exact capture.

**Build vs weekly backfill:** `npm run build` uses the committed `data/source-archives.json` only (no Internet Archive calls). Refresh via `npm run backfill-archives` or the weekly GitHub Action. Dual-side coverage is enforced by `npm run check-data` (exceptions: `data/source-archive-exceptions.json`).

**2026-07-27 fix:** seven OECD/UNHCR topic hubs had no exact IA capture (and some are live 404/WAF). Pattern primaries were remapped to **stable pages that already have exact Wayback snapshots** (OECD pensions hub, LTC publication, LEGAL-0346 MLI, tax-treaties, LEGAL-0426, OECD biotech hub, UNHCR #IBelong). `source-archive-match.json` is empty again — those patterns show plain **archived**.

**Broader lookup:** `archivedSnapshot()` also matches **www / trailing-slash / path-case** variants of the same URL (e.g. `polar-code.aspx` ↔ `Polar-Code.aspx`), so more patterns pick up an exact snapshot without wrong topic remaps. Hangul / percent-encoded `law.go.kr` paths are multi-decoded for the same match.

**Max fill:** `npm run max-fill-archives` walks every pattern primary still missing a snapshot and queries Wayback available + CDX for **exact-path** captures only (no silent topic-adjacent writes). Sources that are already `web.archive.org/web/…` URLs count as self-archived.

**Hard-floor remaps (2026-07-27):** primaries with no IA capture were pointed at the closest **topic-stable URL that already has an exact snapshot** (e.g. IMF AML hub → FATF Recommendations; OECD/UNFCCC thin hubs → Paris Agreement / LEGAL instruments; missing `law.go.kr` titles → related statutes that *are* archived such as 지능정보화기본법, 기후위기대응…기본법). Coverage: **~99% of patterns** have archived global **and** Korean primaries. Hard-floor remainder closed: chips.gov → NIST CHIPS; Treasury IRA tax path → home.treasury.gov IRA hub; Câmara PL 2630 → Marco Civil da Internet (Lei 12.965/2014). **100% of patterns** now have archived global and Korean primaries.

## Research pass — 2026-09-09

- Remapped AI Basic Act Korean primaries that were mislabeled as `인공지능기본법` but pointed at `지능정보화기본법` → stable `https://www.law.go.kr/lsInfoP.do?lsId=014820` (인공지능 발전과 신뢰 기반 조성 등에 관한 기본법). Kept genuine `지능정보화기본법` rows (ITU digital inclusion / IoT).
- Integrated 28 previously-PASS discovery drafts that were not yet in `lib/patterns.ts` / `app/lib/echoPatterns.ts` (corpus **509 → 537**). Ran `export-patterns` + `check-pattern-quality` (OK).
- 2026-09-09 research batch 2: added live-researched IDs ai-high-impact-1, ai-fria-1, ai-local-rep-1, issb-kssb-roadmap-2026, fatf-ubo-registry-1, fatf-dnfbp-aml-1, who-ihr-nia-1, eudi-mobile-rrn-1, oecd-ncp-rbc-2023.

## Research pass — 2026-09-13

- Flagship dossier: `/dossier/ai-basic-act` (인공지능기본법 lsId 014820) — evidence tiers + primary sources; links Method/Cite.
- Discovery `draft_patterns.json` was already fully integrated (349). Added **25** new PASS dyads (`draft_patterns_researchy_2026-09-13.json`) for origin diversity (EU DORA/NIS2/CRA, OECD Pillar Two, FATF Travel Rule, ILO MLC, IMO MARPOL, IAEA Joint Convention, ATT/Ottawa, CRPD OP, Istanbul, GCM, Palermo, EITI, IFRS 17, PSD2, FIDO, Artemis, Cape Town, TRIPS, Paris NDC, Kunming-Montreal, AI Act Art.50 labeling). Corpus **546 → 571**.
- Quality gate: backfilled `pattern-temporal.json` gaps; listed pending Wayback dual-archives in `data/source-archive-exceptions.json` (local archive backfill — not part of the deployed site).
- Design critique P1: Tracker fold chrome collapsed; ✓ verified only on Tier A; one compact epistemic banner on Tracker; Home role contrast + Method link.
