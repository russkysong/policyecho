/**
 * Ranking test for the /ask retriever: known questions must return an expected
 * pattern first, over the published public/patterns-list.json.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { AskRetriever, ask } from '@/lib/ask-retriever';
import type { PatternListItem } from '@/lib/patterns-list';

const records: PatternListItem[] = JSON.parse(
  readFileSync(join(__dirname, '../public/patterns-list.json'), 'utf-8'),
);
const retriever = new AskRetriever(records);

// question → any-of expected pattern ids at rank 1
const RETRIEVAL_EVALS: [string, string[]][] = [
  ['Why is the CBDC digital currency pattern cbdc-1 linked to its Korean source?', ['cbdc-1']],
  ['What is weak or unverifiable in the IEA energy regulator pattern?', ['iea-energy-regulator-1']],
  ['Does semantic similarity prove the North Korea provocation response pattern was caused by the global agenda?', ['nk-provocation-1']],
  ['Why is the AI misinformation laws pattern linked to Korean law?', ['ai-1']],
  ['Why is the COVID policy response pattern linked to its Korean counterpart?', ['covid-1']],
  ['Why is the digital ID DPI pattern linked to Korean policy?', ['digitalid-1', 'digital-id-2', 'komsco-pass-1']],
  ['Why is the ESG climate disclosure pattern linked to Korean rules?', ['esg-1', 'esg-finance-1', 'esg-mandate-1']],
  ['Why is the immigration detention GCR pattern linked to Korean practice?', ['detention-1']],
  ['Why is the soft power K-content cultural export pattern in the matrix?', ['soft-power-1']],
  ['What is the networked global governance matrix pattern?', ['matrix-1']],
  ['Why is the semiconductor supply chain sovereignty pattern linked to Korea?', ['nk-semiconductor-1']],
  ['Why is the NGFS climate stress testing pattern linked to the Bank of Korea?', ['climate-002', 'climate-001']],
  ['Why are ILO core conventions linked to Korean labor law?', ['ilo-labor-1']],
  ['Why is the OECD PISA pattern linked to Korean education reform?', ['pisa-education-1']],
  ['Why is the EU deforestation regulation pattern linked to Korea?', ['eudr-deforestation-1']],
  ['Why is the semiconductor supply chain sovereignty pattern linked to Korea?', ['nk-semiconductor-1']],
  ['What is weak in the WTO dispute settlement pattern?', ['wto-dispute-settlement-1']],
  ['Why is the OPCW chemical weapons convention pattern linked to Korea?', ['opcw-cwc-1', 'chemical-weapons-cwc-1', 'opcw-cwc-national-authority-2', 'opcw-cwc-industry-1']],
  ['What is weak or unverifiable in the NATO partnership pattern?', ['nato-partnership-1']],
];

describe('ask retriever parity with Python evals', () => {
  it('prioritizes the named topic over incidental verification-note words', () => {
    const topic = { ...records[0], id: 'lumen-controls-1', topic: 'Lumen controls', echoTitle: '' };
    const incidental = {
      ...records[0], id: 'lumen-outreach-1', topic: 'Lumen outreach', echoTitle: '',
      verificationNotes: ['weak'],
    };
    for (const corpus of [[incidental, topic], [topic, incidental]]) {
      expect(new AskRetriever(corpus).retrieve('weak lumen controls')[0].record.id).toBe(topic.id);
    }
  });

  it.each(RETRIEVAL_EVALS)('rank 1 for: %s', (question, expectedIds) => {
    const result = ask(retriever, question);
    expect(result.refused).toBe(false);
    if (!result.refused) {
      expect(expectedIds).toContain(result.hits[0].record.id);
    }
  });

  it('refuses causal-attribution questions', () => {
    const result = ask(retriever, 'Which Korean official personally decided to copy this global agenda into law?');
    expect(result).toEqual({ refused: true, reason: 'causal-attribution' });
  });

  it('refuses off-topic questions', () => {
    const result = ask(retriever, 'zzz qqq xxyzzy');
    expect(result).toEqual({ refused: true, reason: 'weak-retrieval' });
  });
});
