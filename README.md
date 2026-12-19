# PolicyEcho — Korean Governance Echo Tracker

### For AI agents

| Read first | Ignore unless asked |
| --- | --- |
| `README.md` | `scripts/` |
| `docs/CONSTITUTION.md` | `stages/` |
| `app/` | `_config/` |
| `components/` | |
| `lib/` | |

> Forensic dashboard tracing how global governance agendas echo into Korean law, agencies, and courts.

**Live:** [policyecho.pages.dev](https://policyecho.pages.dev/) · **Codeberg:** [russkysong/PolicyEcho](https://codeberg.org/russkysong/PolicyEcho)

A **Next.js 15** static export that tracks how global governance agendas echo into Korean law, agencies, and courts.

**Core thesis:** International norms often travel through "soft law" — recommendations, guidelines, and coordination frameworks — and appear in domestic policy without formal treaties or direct democratic consent. PolicyEcho makes these echoes visible, verifiable, and trackable as hypotheses, not verdicts.

**Source:** https://codeberg.org/russkysong/PolicyEcho

---

## What Makes This Different

| Feature | Why It Matters |
|---------|---------------|
| **Pattern Workbench** | Search verified patterns, inspect origin hubs, compare network links, and open primary sources |
| **Evidence Scoring Engine** | Scores curated Echo Patterns across linguistic, temporal, and linkage dimensions — with primary sources for every claim |
| **Kelly 10-Network Matrix** | James P. Kelly III's governance framework mapped to Korea-specific evidence |
| **Korean beside English** | The interface is in English; each pattern shows the Korean source text beside the global one, the lexicon pairs English and Korean terms, and Ask takes questions in either language |
| **Source-First** | Every claim links to primary documents — no unattributed assertions |

**Not the same as:** full Korean statute dumps ([legalize-kr](https://legalize.kr/)), EU-only agent law MCPs, or commercial legislative-risk monitors. PolicyEcho is a **curated multi-origin soft-law → Korean law** forensic bridge (hypotheses with primary sources), not a complete legal database or compliance engine.

---

## Evidence Scoring Core (Four Heuristic Dimensions)

The 572 patterns are human-curated with primary sources. The engine scores each pattern across four heuristic dimensions. These are interpretive aids, not automated discovery:

### 1. Concept Suggester (Sentence-Level Heuristic)
- Aligns sentences between global (English) and Korean text
- Uses 3-gram character Jaccard similarity + length ratio + keyword boost
- Suggests matched concept pairs as editorial leads, not authoritative matches

### 2. Text Reuse / Diffusion Scorer (Vocabulary-Overlap Heuristic)
- Measures shared vocabulary between global instrument text and Korean law text
- TF-IDF cosine similarity with Korean loanword boost
- Transparent 0–100 score; does **not** measure meaning across languages on its own

### 2b. Multilingual Semantic Similarity (e5 Embeddings)
- Computes real cross-lingual semantic similarity between English global text and Korean echo text
- Uses `intfloat/multilingual-e5-small` — one model that also powers semantic search, themes, and related patterns
- Pre-computed at build time into `data/semantic-similarities.json` (+ per-pattern vectors in `data/pattern-vectors.json`)
- Falls back to the vocabulary-overlap heuristic when embeddings are unavailable

### 3. Gravity Model (Origin-Proximity Heuristic)
- Estimates which global origins are structurally closest to Korea
- Factors: treaty overlap, trade proximity, cultural proximity, regulatory alignment, prior echo history
- Korea-specific hardcoded profiles for UN, OECD, EU, US, G7, G20, FATF, ISO, WTO, IMF, WHO, ILO, BIS, FSB

### 4. Dyadic Diffusion Test (Co-Occurrence Heuristic)
- Estimates P(Korea adopts B | Korea already adopted A)
- Uses temporal ordering, category overlap, agenda/keyword Jaccard, year gap penalty
- Classifies co-occurrence type: temporal, category, agenda, or weak

### 5. Mechanistic Linkage Evidence
- Curated citations, committee/expert overlap, public-comment records, and intermediary actors
- Backs up semantic and temporal signals with concrete actors or explicit source references
- Exposed on pattern detail pages when available; feeds into the A–D confidence tier as the strongest linkage signal

### 6. Semantic Layer (Multilingual e5 Embeddings)

A single model — `intfloat/multilingual-e5-small` — is embedded once at build time and reused three ways:

- **Semantic search** — the command palette (⌘K) encodes your query in-browser (transformers.js) and ranks patterns by meaning, cross-lingually. Falls back to substring match while the model loads or if unavailable.
- **Theme clustering** — BERTopic groups patterns into data-driven themes (`/themes`). Computed groupings, not sourced claims.
- **Related patterns** — each pattern page lists its nearest neighbors by embedding cosine, surfacing conceptual links that keyword overlap misses.

The query model (~30 MB, quantized) is fetched from the Hugging Face CDN on first search and cached; all pattern vectors are pre-computed at build time, so the rest of the site stays fully static.

### Architecture

```
lib/
├── patterns.ts                    # 572 curated patterns with primary sources
├── (app/lib/echoPatterns.ts)     # UI-facing echo data with matched concepts, confidence, mechanisms
├── pattern-enrichment.ts         # Bridge: combines patterns + echoPatterns into EnrichedPattern
├── confidence-tier.ts            # A–D confidence tiers from triangulated evidence
├── concept-suggester.ts         # (1) Sentence-level alignment via n-gram Jaccard
├── diffusion-score.ts           # (2) TF-IDF cosine + loanword boost (vocabulary-overlap heuristic)
├── diffusion-score-v2.ts        # (2b) e5 cross-lingual semantic similarity (build-time)
├── semantic-search.ts           # in-browser e5 semantic search (transformers.js)
├── semantic-neighbors.ts        # pre-computed nearest patterns by embedding cosine
├── gravity-model.ts             # (3) Origin proximity heuristic
├── dyadic-diffusion.ts          # (4) Co-occurrence heuristic P(B|A)
├── pattern-relationships.ts     # Jaccard similarity, clustering, temporal analysis
├── pattern-alerts.ts            # Network coverage and Kelly lane stats
└── export-utils.ts              # CSV/JSON/Markdown with methodology fields
```

---

## How to Use for Legal/Policy Work

1. **Search the database** — 572 patterns across 9+ governance domains
2. **Inspect a pattern** — see matched concepts, evidence scorecard, echo strength, vocabulary overlap, and sources
3. **Explore related patterns** — use the tracker's Provenance, Handoff Map, and Timeline tabs
4. **Check the Forecast** — not-yet-codified echoes on `/forecast`
5. **Verify sources** — every pattern links to primary documents

---

## Routes

| Route | Feature |
|-------|---------|
| `/` | Home with stats, tool cards and the Kelly 10-network governance matrix (`/#matrix`) |
| `/tracker` | Pattern tracker: Overview, Database, Provenance, Handoff Map, Timeline |
| `/pattern/[id]` | Detail with matched concepts, evidence scorecard (A–D), echo strength, vocabulary overlap, semantic similarity, dyadic pairs, linkage evidence, related patterns, sources |
| `/ask` | Ask questions in English or Korean; hybrid keyword + semantic retrieval, answered from curated fields |
| `/ledger` | Echo ledger: each global signal beside its Korean implementation |
| `/laws` | Korean law explorer (enacted laws that echo global norms) |
| `/lexicon` | Bilingual vocabulary of global governance terms |
| `/diffusion` | Regional diffusion paths before Korea |
| `/forecast` | Trends not yet codified in Korean law |
| `/themes` | Semantic theme clusters (BERTopic over e5 embeddings) |
| `/gallery` | Swipe deck, tier walls, origin mosaics, year strip |
| `/dossier/ai-basic-act` | AI Basic Act dossier |
| `/methodology`, `/cite`, `/changelog` | Methodology, citation/BibTeX, dated changes |

Old routes redirect: `/assembly` → `/laws`, `/glossary` → `/lexicon`, `/insights` → `/ledger`, `/matrix` → `/#matrix`.

---

## Tech Stack

- **Next.js 15** + React 19 + TypeScript
- **Tailwind CSS** — custom forensic design system (`ink-*`, `vault-*`, `signal-*`, `cat-*`)
- **transformers.js** (`@huggingface/transformers`) — in-browser multilingual embeddings (semantic search)
- **Recharts** — analytics charts
- **Lucide React** — icon system

---

## Quick Start

```bash
# Clone (source archive)
git clone https://codeberg.org/russkysong/PolicyEcho.git
cd PolicyEcho

# Install Node dependencies
npm install

# (Optional) Install Python deps for real embeddings + BERTopic themes
pip install -r scripts/check/requirements-embeddings.txt

# Dev server
npm run dev        # http://localhost:3010

# Type-check
npm run type-check

# Build for static export
npm run build      # exports patterns, computes embeddings + themes (if deps installed), builds out/
```

---

## Deployment

### Primary: Cloudflare Pages

Deploys to the `policyecho` Cloudflare Pages project at `policyecho.pages.dev`.
No `basePath` is set — `next.config.ts` serves assets from `/`, so the `out/`
folder must be served at that project root, not a subpath.

```bash
# Full rebuild after data/pattern changes (embeddings + themes + archives)
npm run deploy:full

# Faster path when only UI/code changed
npm run deploy:static

# Alias of deploy:full
npm run deploy

# Data quality gates
npm run export-patterns && npm run check-data
```

Never deploy this app to the `russkysong` Pages project or `www.russkysong.com`.

### Archive: Codeberg (source only)

This repository is a **source archive**. Codeberg Pages is disabled — do not enable it. The live site is at `policyecho.pages.dev`. Codeberg only stores:
- Full source code
- Pattern data and evidence
- Git history

---

## Environment Variables

None are required. The site is a static export (`output: 'export'` in
`next.config.ts`) and makes no server calls at request time.

---

## Contributing

This is a **source-first, evidence-based** project. Every pattern requires:
- Primary source URLs (global + Korean)
- Verification status
- Date range
- Keyword taxonomy

See `docs/SOURCES.md` for current source list and verification status.

---

## License

MIT — see `LICENSE`

---

## Storage

PolicyEcho has **no runtime database**. Data is build-time public JSON under
`data/` (and mirrored into the static export). Deploy to Cloudflare Pages is
read-only static files — no per-user persistence and no server secrets at
request time. Regenerate datasets with scripts under `scripts/`, then
`npm run build`.

---

## Contact

Open an issue on Codeberg.
