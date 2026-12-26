/**
 * Pins SEMANTIC_RESCUE_COSINE to a committed calibration snapshot so the rescue
 * floor cannot silently drift. Regenerate the snapshot with:
 *   node scripts/data/_calibrate-ask.mjs
 * (loads Xenova/multilingual-e5-small q8 — the same model /ask uses at runtime —
 * over data/pattern-vectors.json, and writes docs/rag/calibration-snapshot.json).
 *
 * Two failure modes this catches:
 *  - the constant is edited without re-running the calibration script → the
 *    snapshot's `floor` no longer matches the constant;
 *  - the embedding model or pattern vectors change and move the real/off-topic
 *    gap → the constant no longer sits inside it.
 * Plus a probe-validity guard: the floor only gates keyword-WEAK queries, so
 * each real probe must still score below REFUSAL_THRESHOLD on the keyword
 * retriever. If pattern drift makes a probe keyword-strong, its cosine is no
 * longer floor-relevant and the calibration must be redone with a replacement.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { AskRetriever, REFUSAL_THRESHOLD } from '@/lib/ask-retriever';
import { SEMANTIC_RESCUE_COSINE } from '@/lib/ask-engine';
import type { PatternListItem } from '@/lib/patterns-list';

const snapshot = JSON.parse(
  readFileSync(join(__dirname, '../docs/rag/calibration-snapshot.json'), 'utf-8'),
) as {
  floor: number;
  minReal: number;
  maxOffTopic: number;
  realQueries: { q: string; cosine: number }[];
  offTopicQueries: { q: string; cosine: number }[];
};

const records: PatternListItem[] = JSON.parse(
  readFileSync(join(__dirname, '../public/patterns-list.json'), 'utf-8'),
);
const retriever = new AskRetriever(records);

describe('semantic rescue floor calibration', () => {
  it('the constant matches the committed snapshot floor', () => {
    expect(SEMANTIC_RESCUE_COSINE).toBe(snapshot.floor);
  });

  it('the floor sits inside the measured real/off-topic gap', () => {
    expect(snapshot.maxOffTopic).toBeLessThan(SEMANTIC_RESCUE_COSINE);
    expect(SEMANTIC_RESCUE_COSINE).toBeLessThan(snapshot.minReal);
  });

  it('every real probe is still keyword-weak (floor-gated)', () => {
    // One check per probe — the smallest thing that fails if pattern
    // drift promotes a probe to keyword-strong and invalidates the calibration.
    for (const { q } of snapshot.realQueries) {
      const top = retriever.retrieve(q, 1)[0];
      const score = top?.score ?? 0;
      expect(score, `probe "${q}" keyword score ${score.toFixed(3)} is floor-gated`).toBeLessThan(REFUSAL_THRESHOLD);
    }
  });
});