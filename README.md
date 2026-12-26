# PolicyEcho: Korean Governance Echo Tracker

PolicyEcho traces how global governance agendas show up in Korean law, agencies, and courts.

Live: [policyecho.russkysong.com](https://policyecho.russkysong.com/)

International norms often travel through "soft law" such as recommendations, guidelines, and coordination frameworks, and appear in domestic policy without formal treaties or direct democratic consent. PolicyEcho makes these echoes visible and checkable, and presents them as hypotheses to verify, not verdicts.

## What it offers

| Feature | What it does |
|---------|--------------|
| Pattern workbench | Search 572 curated patterns, inspect origin hubs, compare network links, and open primary sources |
| Evidence scoring | Scores curated patterns across linguistic, temporal, and linkage dimensions, with primary sources for every claim |
| Kelly 10-network matrix | James P. Kelly III's governance framework mapped to Korea-specific evidence |
| Korean beside English | The interface is in English; each pattern shows the Korean source text beside the global one, the lexicon pairs English and Korean terms, and Ask takes questions in either language |
| Source first | Every claim links to primary documents |

## Evidence scoring

The 572 patterns are human-curated with primary sources. Each pattern is scored across four heuristic dimensions. These scores are interpretive aids, not automated discovery.

### 1. Concept suggester (sentence-level heuristic)

- Aligns sentences between global (English) and Korean text
- Uses 3-gram character Jaccard similarity, length ratio, and a keyword boost
- Suggests matched concept pairs as editorial leads, not authoritative matches

### 2. Text reuse and diffusion scorer (vocabulary-overlap heuristic)

- Measures shared vocabulary between global instrument text and Korean law text
- TF-IDF cosine similarity with a Korean loanword boost
- A transparent 0 to 100 score that does not measure meaning across languages on its own

### 2b. Multilingual semantic similarity (e5 embeddings)

- Computes cross-lingual semantic similarity between English global text and Korean echo text
- Uses `intfloat/multilingual-e5-small`, one model that also powers semantic search, themes, and related patterns
- Pre-computed at build time into `data/semantic-similarities.json` (plus per-pattern vectors in `data/pattern-vectors.json`)
- Falls back to the vocabulary-overlap heuristic when embeddings are unavailable

### 3. Gravity model (origin-proximity heuristic)

- Estimates which global origins are structurally closest to Korea
- Factors: treaty overlap, trade proximity, cultural proximity, regulatory alignment, and prior echo history
- Korea-specific profiles for UN, OECD, EU, US, G7, G20, FATF, ISO, WTO, IMF, WHO, ILO, BIS, and FSB

### 4. Dyadic diffusion test (co-occurrence heuristic)

- Estimates P(Korea adopts B | Korea already adopted A)
- Uses temporal ordering, category overlap, agenda and keyword Jaccard, and a year gap penalty
- Classifies co-occurrence type: temporal, category, agenda, or weak

### 5. Mechanistic linkage evidence

- Curated citations, committee and expert overlap, public-comment records, and intermediary actors
- Backs up semantic and temporal signals with concrete actors or explicit source references
- Shown on pattern detail pages when available; feeds into the A to D confidence tier as the strongest linkage signal

### 6. Semantic layer (multilingual e5 embeddings)

A single model, `intfloat/multilingual-e5-small`, is embedded once at build time and reused three ways:

- Semantic search: the command palette (⌘K) encodes your query in the browser (transformers.js) and ranks patterns by meaning across languages. It falls back to substring match while the model loads or if it is unavailable.
- Theme clustering: BERTopic groups patterns into data-driven themes (`/themes`). These are computed groupings, not sourced claims.
- Related patterns: each pattern page lists its nearest neighbors by embedding cosine, surfacing conceptual links that keyword overlap misses.

The query model (about 30 MB, quantized) is fetched from the Hugging Face CDN on first search and cached. All pattern vectors are pre-computed at build time, so the rest of the site stays fully static.

### Code layout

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

## How to use it for legal and policy work

1. Search the database of 572 patterns across 9 or more governance domains.
2. Inspect a pattern to see matched concepts, the evidence scorecard, echo strength, vocabulary overlap, and sources.
3. Explore related patterns with the tracker's Provenance, Handoff Map, and Timeline tabs.
4. Check the Forecast for echoes not yet written into Korean law (`/forecast`).
5. Verify sources. Every pattern links to primary documents.

## Routes

| Route | Feature |
|-------|---------|
| `/` | Home with stats, tool cards, and the Kelly 10-network governance matrix (`/#matrix`) |
| `/tracker` | Pattern tracker: Overview, Database, Provenance, Handoff Map, Timeline |
| `/pattern/[id]` | Detail with matched concepts, evidence scorecard (A to D), echo strength, vocabulary overlap, semantic similarity, dyadic pairs, linkage evidence, related patterns, and sources |
| `/ask` | Ask questions in English or Korean; hybrid keyword and semantic retrieval, answered from curated fields |
| `/ledger` | Echo ledger: each global signal beside its Korean implementation |
| `/laws` | Korean law explorer (enacted laws that echo global norms) |
| `/lexicon` | Bilingual vocabulary of global governance terms |
| `/diffusion` | Regional diffusion paths before Korea |
| `/forecast` | Trends not yet codified in Korean law |
| `/themes` | Semantic theme clusters (BERTopic over e5 embeddings) |
| `/gallery` | Swipe deck, tier walls, origin mosaics, year strip |
| `/dossier/ai-basic-act` | AI Basic Act dossier |
| `/methodology`, `/cite`, `/changelog` | Methodology, citation and BibTeX, dated changes |

Old routes redirect: `/assembly` to `/laws`, `/glossary` to `/lexicon`, `/insights` to `/ledger`, `/matrix` to `/#matrix`.

## Tech stack

- Next.js 15, React 19, and TypeScript
- Tailwind CSS for styling
- transformers.js (`@huggingface/transformers`) for in-browser multilingual embeddings (semantic search)
- Recharts for charts
- Lucide React for icons

## Quick start

```bash
git clone https://github.com/russkysong/policyecho.git
cd policyecho

npm install

# Optional: Python dependencies for embeddings and BERTopic themes
pip install -r scripts/check/requirements-embeddings.txt

npm run dev        # http://localhost:3010
npm run type-check
npm run build      # exports patterns, computes embeddings and themes (if installed), builds out/
```

## Deployment

The site is a static export hosted on Cloudflare Pages at [policyecho.russkysong.com](https://policyecho.russkysong.com/). `next.config.ts` serves assets from `/`, so the `out/` folder must be served at the site root, not a subpath.

```bash
# Full rebuild after data or pattern changes (embeddings, themes, archives)
npm run deploy:full

# Faster path when only UI or code changed
npm run deploy:static

# Alias of deploy:full
npm run deploy

# Data quality gates
npm run export-patterns && npm run check-data
```

## Environment variables

None are required. The site is a static export (`output: 'export'` in `next.config.ts`) and makes no server calls at request time.

`NEXT_PUBLIC_POSTHOG_KEY` (optional) turns on anonymous usage counts through PostHog's US servers. `lib/usage-counts.ts` lists everything that can be sent: a search was used, a source was opened (site name only), a file was saved, a citation was copied. Search words are never sent, nothing is stored in the browser, and visitors with Global Privacy Control or Do Not Track are not counted. Without the key, nothing is sent.

## Contributing

Every pattern needs:

- Primary source URLs (global and Korean)
- Verification status
- Date range
- Keyword taxonomy

See [docs/SOURCES.md](docs/SOURCES.md) for the current source list and verification status.

## Storage

PolicyEcho has no runtime database. Data is build-time public JSON under `data/`, mirrored into the static export. The deployed site is read-only static files, with no per-user storage and no server secrets at request time. Regenerate datasets with the scripts under `scripts/`, then run `npm run build`.

## License

[MIT](LICENSE)

## Contact

[admin@russkysong.com](mailto:admin@russkysong.com)
