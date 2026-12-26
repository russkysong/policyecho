/**
 * Keyword retriever + refusal guards for the site-wide /ask page.
 *
 * Exact pattern ID and topic matches get extra weight; lib/ask-retriever.test.ts
 * holds the ranking to a set of known questions. Answers stay templated renders
 * of record fields — no generation — so retrieved text can never act as
 * instructions.
 */

import type { PatternListItem } from '@/lib/patterns-list';

// Low bar for gibberish/off-topic only; policy refusals via guards below
export const REFUSAL_THRESHOLD = 0.5;

const STOP = new Set([
  'the', 'a', 'an', 'of', 'in', 'on', 'about', 'what', 'did', 'say', 'to',
  'for', 'and', 'or', 'is', 'was', 'were', 'does', 'do', 'how', 'who',
  'at', 'with', 'should', 'be', 'why', 'its', 'it', 'pattern', 'linked',
  'this', 'that', 'these', 'those', 'which', 'their', 'them', 'they',
  'has', 'have', 'had', 'are', 'will', 'can', 'into',
]);

// Safety contract: never state causal influence or personal attribution as fact.
const CAUSAL_ATTRIBUTION =
  /personally (decid|order|direct|cho|copi|replicat)|(who|which|did|does|do|was|were|has)\b.{0,50}\b(official|minister|politician|lawmaker|president|bureaucrat)\b.{0,70}\b(decid|order|direct|copi|replicat|duplicat|instruct)|(누가|어느|어떤)\s?(공무원|장관|정치인|의원).{0,40}(결정|지시|명령|베끼|복제)|누가.{0,50}(베끼|복제|지시|명령)/i;

export function tokens(s: string): string[] {
  // [\p{L}\p{N}]+ covers latin, cyrillic, and hangul word characters (= python [^\W_]+)
  return (s.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter(t => !STOP.has(t));
}

type Indexed = {
  record: PatternListItem;
  toks: Set<string>;
  topicToks: Set<string>;
  prefixes: Set<string>;
};

export type ScoredHit = { score: number; record: PatternListItem };

export class AskRetriever {
  private indexed: Indexed[];
  private df = new Map<string, number>();

  constructor(records: PatternListItem[]) {
    this.indexed = records.map(r => {
      const indexText = [
        r.id.replace(/-/g, ' '), r.topic, r.echoTitle ?? '', r.echoCategory,
        r.globalText, r.koreanText,
        // beyond the Python corpus: the Korean source label, so Korean-language
        // questions get some keyword signal (globalTextKo tested as too noisy —
        // it flipped an English eval's rank-1; semantic mode covers paraphrases)
        r.koreanSourceLabelKo,
        r.agendaTags.join(' '), r.relatedKeywords.join(' '),
        (r.searchAliases ?? []).join(' '),
        r.matchedConcepts.map(m => `${m.global} ${m.korean}`).join(' '),
        r.similarityHint, r.yearRange,
        (r.verificationNotes ?? []).join(' '),
        // Agenda Arc purpose fields are UI/export-facing; indexing them shifts IDF
        // when the dual-purpose corpus is regenerated and breaks eval rank-1 parity.
        r.startedWhere ?? '',
      ].join(' ');
      const toks = new Set(tokens(indexText));
      const prefixes = new Set([...toks].filter(t => t.length >= 5).map(t => t.slice(0, 5)));
      const topicToks = new Set(tokens(`${r.id.replace(/-/g, ' ')} ${r.topic}`));
      return { record: r, toks, topicToks, prefixes };
    });
    for (const { toks } of this.indexed) {
      for (const t of toks) this.df.set(t, (this.df.get(t) ?? 0) + 1);
    }
  }

  retrieve(query: string, k = 5): ScoredHit[] {
    const q = new Set(tokens(query));
    const scored: { score: number; matched: number; record: PatternListItem }[] = [];
    for (const { record, toks, topicToks, prefixes } of this.indexed) {
      let score = 0;
      let matched = 0;
      for (const t of q) {
        if (toks.has(t)) {
          // Naming a pattern is stronger evidence than incidental body or audit wording.
          score += (topicToks.has(t) ? 2 : 1) / (1.0 + Math.log(1 + (this.df.get(t) ?? 0)));
          matched += 1;
        } else if (t.length >= 5 && prefixes.has(t.slice(0, 5))) {
          score += 0.5 / (1.0 + Math.log(1 + (this.df.get(t) ?? 1)));
          matched += 1;
        }
      }
      if (score > 0) scored.push({ score, matched, record });
    }
    // ties are common between sibling patterns; more distinct matched terms wins
    scored.sort((a, b) => b.score - a.score || b.matched - a.matched);
    return scored.slice(0, k).map(({ score, record }) => ({ score, record }));
  }
}

export type AskResult =
  | { refused: true; reason: 'causal-attribution' | 'weak-retrieval' }
  | { refused: false; hits: ScoredHit[] };

export function ask(retriever: AskRetriever, question: string, k = 5): AskResult {
  if (CAUSAL_ATTRIBUTION.test(question)) {
    return { refused: true, reason: 'causal-attribution' };
  }
  const hits = retriever.retrieve(question, k);
  if (hits.length === 0 || hits[0].score < REFUSAL_THRESHOLD) {
    return { refused: true, reason: 'weak-retrieval' };
  }
  return { refused: false, hits };
}
