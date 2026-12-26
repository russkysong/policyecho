#!/usr/bin/env node
/**
 * Calibrate the semantic-rescue floor for lib/ask-engine.ts.
 *
 * SEMANTIC_RESCUE_COSINE is the cosine above which a confident e5 match rescues
 * a /ask query that keyword retrieval alone would refuse. This script measures
 * the real-vs-off-topic cosine gap over the committed build-time pattern vectors
 * (data/pattern-vectors.json) using the SAME model /ask uses at runtime —
 * Xenova/multilingual-e5-small ONNX q8 via @huggingface/transformers — and writes
 * docs/rag/calibration-snapshot.json. A vitest (lib/ask-calibration.test.ts)
 * then asserts the constant still sits inside that gap, so editing the constant
 * without re-running this script — or a model/vector rebuild that moves the gap
 * — fails ci.
 *
 * Run when the embedding model, quantization, or pattern vectors change:
 *   node scripts/data/_calibrate-ask.mjs
 */
import { readFile, writeFile } from 'node:fs/promises';
import { pipeline } from '@huggingface/transformers';

const ROOT = new URL('../', import.meta.url);
const VECTORS = new URL('data/pattern-vectors.json', ROOT);
const SNAPSHOT = new URL('docs/rag/calibration-snapshot.json', ROOT);
const FLOOR = 0.83; // must match lib/ask-engine.ts SEMANTIC_RESCUE_COSINE

// The floor only gates keyword-WEAK queries (keywordStrong is checked
// first in smartAsk), so real probes must score < REFUSAL_THRESHOLD (0.5) on the
// keyword retriever — otherwise their cosine is irrelevant to the floor. Korean
// abstract paraphrases are the reliable floor-gated set; English queries naming
// a pattern are keyword-strong and would falsely pull minReal below the floor.
// lib/ask-calibration.test.ts re-checks each probe is still keyword-weak.
const REAL_QUERIES = [
  // Was "디지털화폐 패턴은…" — curated Agenda Arc purpose text made it keyword-strong (≥0.5).
  '화폐의 디지털화가 국내에 남긴 흔적',
  '국외의 기준이 우리 제도에 스며든 사례를 알려줘',
  '국외 규범을 참고하여 마련된 우리나라의 제도를 알려줘',
  '여러 나라의 약속이 우리 법제에 남긴 흔적',
  '세계적 감염병 위기에 대처하는 방식을 우리나라가 받아들인 흐름',
];
const OFF_TOPIC_QUERIES = [
  'zzqqxx',
  'quantum lighthouse regulation',
  'best ramen recipe in seoul',
  'how to fix a leaky faucet',
];

const data = JSON.parse(await readFile(VECTORS, 'utf-8'));
const pvectors = data.patterns ?? [];
if (pvectors.length === 0) throw new Error(`no pattern vectors in ${VECTORS.pathname}; run scripts/data/compute-embeddings.py`);

console.log('Loading Xenova/multilingual-e5-small (q8)…');
const extractor = await pipeline('feature-extraction', 'Xenova/multilingual-e5-small', { dtype: 'q8' });

async function topCosine(q) {
  const out = await extractor(`query: ${q}`, { pooling: 'mean', normalize: true });
  const qv = Array.from(out.data, Number);
  let bestId = pvectors[0].id, best = -1;
  for (const { id, vector } of pvectors) {
    let dot = 0;
    for (let i = 0; i < vector.length; i++) dot += qv[i] * vector[i];
    if (dot > best) { best = dot; bestId = id; }
  }
  return { topId: bestId, cosine: best };
}

const real = [];
for (const q of REAL_QUERIES) real.push({ q, ...(await topCosine(q)) });
const off = [];
for (const q of OFF_TOPIC_QUERIES) off.push({ q, ...(await topCosine(q)) });

const minReal = Math.min(...real.map(r => r.cosine));
const maxOff = Math.max(...off.map(o => o.cosine));
const inGap = maxOff < FLOOR && FLOOR < minReal;

console.log('\nreal queries (expect high cosine to a real pattern):');
for (const r of real) console.log(`  ${r.cosine.toFixed(3)}  ${r.topId.padEnd(24)} ${r.q}`);
console.log('off-topic queries (expect low cosine):');
for (const o of off) console.log(`  ${o.cosine.toFixed(3)}  ${o.topId.padEnd(24)} ${o.q}`);
console.log(`\nmin real = ${minReal.toFixed(3)}   max off-topic = ${maxOff.toFixed(3)}   floor = ${FLOOR}`);
console.log(`floor sits in gap: ${inGap}  (margin below real: ${(minReal - FLOOR).toFixed(3)}, above off-topic: ${(FLOOR - maxOff).toFixed(3)})`);

await writeFile(SNAPSHOT, JSON.stringify({
  model: 'Xenova/multilingual-e5-small-q8',
  floor: FLOOR,
  minReal, maxOffTopic: maxOff,
  realQueries: real, offTopicQueries: off,
}, null, 2) + '\n', 'utf-8');
console.log(`wrote ${SNAPSHOT.pathname}`);
if (!inGap) process.exitCode = 1;
