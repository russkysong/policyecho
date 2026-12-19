# PolicyEcho RAG Plan

Date: 2026-07-02

## Goal

Add evidence-grounded Q&A/FAQ over curated policy echo patterns. The system should explain why a pattern is linked, what sources support it, what the confidence limits are, and where evidence is weak.

## Current Assets

- `lib/patterns.ts`: curated pattern records. Note: `confidenceTier`, `matchedConcepts`, and `verificationNotes` are not fields on `Pattern` — see the next three entries.
- `lib/confidence-tier.ts` and `lib/pattern-enrichment.ts`: computed confidence tiers and matched concepts.
- `stages/01_discovery/output/draft_patterns.json`: only home of `verificationNotes`. This is a draft-stage artifact; cross-check against `stages/01_discovery/output/reverify_results_*.json` before treating it as authoritative.
- `data/patterns-export.json` and `data/reverify-overrides.json`: build-time exports. `reverify-overrides.json` carries per-pattern `matchedConcepts` and `confidence` and is fresher than the draft-stage artifact.
- `data/pattern-vectors.json`: precomputed multilingual e5 vectors.
- `data/semantic-similarities.json`: semantic similarity records.
- `data/source-archives.json`: source archive metadata.
- `docs/SOURCES.md`: source list and verification status.
- `lib/semantic-search.ts`: in-browser semantic search over pattern vectors.
- `stages/01_discovery/output/*`: verification and reverify outputs.

## RAG Shape

This should not start as a chatbot over the whole repo. Start with pattern evidence records:

- Pattern summary.
- Global source text and URL.
- Korean source text and URL.
- Matched concepts.
- Verification notes.
- Confidence tier and reason.
- Mechanistic linkage evidence where present.

## Safety Contract

- Present echo claims as hypotheses, not verdicts.
- Cite primary sources for every substantive claim.
- Surface low-confidence and unverifiable-source warnings.
- Never state causal influence unless mechanistic evidence supports it.
- Separate semantic similarity from legal or political proof.

## First Implementation

1. Done 2026-07-03: `docs/rag/export_corpus.py` exports 560 records to `docs/rag/corpus.jsonl` (gitignored) by joining `public/patterns-list.json` (the build's own enriched export — carries `confidenceTier`, `similarityHint`, `matchedConcepts`; regenerate with `npm run export-patterns`), `verificationNotes` from `draft_patterns.json`, and the untrusted fixture `docs/rag/fixtures/injected.md`.
2. Deferred: e5 vectors. Keyword retrieval passes the gate at 100%; reuse the vectors when a failing eval needs semantic matching.
3. Done 2026-07-03: `docs/rag/retriever.py` — keyword retrieval over topics, texts, concepts, sources, and Korean terms (hangul-aware tokenizer, matched-count tie-break for sibling patterns).
4. Done 2026-07-03: 20 seed evals (why-linked, what-is-weak, methodology-boundary, refusal, injection); 19/19 retrieval hits at rank 1, all field checks pass. Run: `python3 docs/rag/rag_eval.py`.
5. Done as CLI 2026-07-03: `docs/rag/ask.py` — templated renders of the record's own fields (tier + label, matched concept pairs, sources, verification notes, tier C/D hypothesis caveat) — no LLM generation, per the roadmap's self-engine decision. Refusals: safety-contract guard for personal/causal-attribution questions, plus a weak-retrieval threshold.
6. Done 2026-07-05: pattern-scoped web panel — `components/EvidenceQA.tsx` on every pattern detail page. Six preset questions (why linked / which came first / how influence flowed / sources / weaknesses / how scored) rendered from the record's own fields — scorecard legs with `EVIDENCE_LABELS`, e5 similarity score, mechanistic evidence, archived sources, `alternativeExplanations`. `verificationNotes` joined from `draft_patterns.json` at build time. No free-text input, no generation, fully static.
7. Done 2026-07-05: site-wide `/ask` (`app/ask/page.tsx`) — free-text Q&A over all 559 patterns. `lib/ask-retriever.ts` is a TypeScript port of `retriever.py` (hangul-aware tokens, matched-count tie-break) over `public/patterns-list.json`; `lib/ask-retriever.test.ts` mirrors the 19 Python retrieval evals so the port cannot drift.
8. Done 2026-07-05: smart engine (`lib/ask-engine.ts`, tested in `lib/ask-engine.test.ts`) — (a) hybrid retrieval: keyword + in-browser e5 semantic fused with reciprocal rank fusion; (b) intent detection (why/weak/sources/timeline/scored/mechanism, bilingual) selects the answer template; (c) family synthesis for sibling patterns. Keyword stays the refusal authority; a semantic rescue floor (0.83 cosine, calibrated on the real vectors — real EN/KO queries 0.855–0.900, off-topic 0.757–0.810) lets a confident e5 match answer a terse/Korean query that keyword alone would refuse. Load UX: `lib/semantic-search.ts` exposes `onModelStatus` (transformers.js download progress) so `/ask` shows a one-time-download progress bar; a 12s timeout falls back to keyword-only so the answer never hangs.

Note: `retriever.py` has a hash-order-dependent tie that intermittently flips `pe_002` (sibling `iea-public-engagement-1` vs `iea-energy-regulator-1`); fix is a deterministic id tie-break in the sort. The TS port already ranks deterministically.

## Deployment Fit

Cloudflare Pages can keep static pattern data. If server-side Q&A is needed, use a Worker with a narrow retrieval API and no write privileges. A Worker is a new deployment surface: AGENTS.md mandates static export with no server side for the app, so this option requires an AGENTS.md rule update before any build work.
