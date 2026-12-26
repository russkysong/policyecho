/** Evidence brief that only uses quotes of 100 characters or more. */
import type { EnrichedPattern } from '@/lib/pattern-enrichment';
import { EVIDENCE_LABELS } from '@/lib/confidence-tier';
import { getPilotCitations, longestGlobalQuote, longestKoreanQuote } from '@/lib/pilot-echo-evidence';
import { getDiscourseLeadsForPattern, type DiscourseLead } from '@/lib/x-discourse-leads';
import type { CitationEvidence } from '@/app/lib/echoPatterns';

function citationsFromQuoteBank(pattern: EnrichedPattern): CitationEvidence[] {
  const pack = pattern.quoteBank;
  if (!pack) return [];
  const out: CitationEvidence[] = [];
  for (const q of pack.global ?? []) {
    if (!q.text?.trim()) continue;
    out.push({ side: 'global', source: q.ref || 'Global primary', url: q.url || pattern.globalSource, quote: q.text });
  }
  for (const q of pack.korean ?? []) {
    if (!q.text?.trim()) continue;
    out.push({
      side: 'korean',
      source: q.ref || 'Korean primary',
      url: q.url || pattern.koreanSource,
      quote: q.text,
      quoteKo: q.text,
    });
  }
  return out;
}

export interface EchoEvidenceBriefContent {
  summaryEn: string;
  summaryKo: string;
  /** Side-by-side echo comparison drawn from curated pattern body text. */
  comparisonEn: string;
  comparisonKo: string;
  /** Curated pattern bodies for highlighted side-by-side display. */
  globalBody: string;
  koreanBody: string;
  matchedConcepts: { global: string; korean: string }[];
  origin: string;
  agency: string;
  timeline: string;
  temporal: keyof typeof EVIDENCE_LABELS.temporal;
  globalQuote: CitationEvidence | null;
  koreanQuote: CitationEvidence | null;
  discourseLeads: DiscourseLead[];
  hasContent: boolean;
}

export function buildEchoEvidenceBrief(pattern: EnrichedPattern): EchoEvidenceBriefContent {
  // Single resolver: pilots (SSR ≥100-char gate) → quote-bank → mechanistic.
  // Detail UI still reads `pattern.quoteBank` directly; brief prefers pilots when present.
  const pilotCites = getPilotCitations(pattern.id);
  const fromBank = citationsFromQuoteBank(pattern);
  const citations =
    pilotCites.length > 0
      ? pilotCites
      : fromBank.length > 0
        ? fromBank
        : (pattern.mechanisticEvidence?.citations ?? []);
  const globalQuote = longestGlobalQuote(citations) as CitationEvidence | null;
  const koreanQuote = longestKoreanQuote(citations) as CitationEvidence | null;
  const discourseLeads = getDiscourseLeadsForPattern(pattern.id);

  const globalBody = pattern.echoData?.original.text ?? pattern.globalText;
  const koreanBody = pattern.echoData?.echo.text ?? pattern.koreanText;

  const origin = pattern.echoOrigin[0] ?? pattern.agendaTags[0] ?? 'Global body';
  const agency = pattern.koreanAgency[0] ?? 'Korean agency';
  const timeline = pattern.yearRange || pattern.date;
  const concepts = pattern.matchedConcepts
    .slice(0, 3)
    .map(mc => `"${mc.global}" ↔ "${mc.korean}"`)
    .join('; ');

  const temporal = pattern.evidenceScorecard.temporal;
  const temporalEn = EVIDENCE_LABELS.temporal[temporal].en;
  const temporalKo = EVIDENCE_LABELS.temporal[temporal].ko;

  const comparisonEn =
    `Global (${origin}): ${globalBody} ` +
    `→ Korean echo (${agency}): ${koreanBody}`;

  const comparisonKo =
    `글로벌(${origin}): ${globalBody} ` +
    `→ 한국 패턴(${agency}): ${koreanBody}`;

  const conceptClauseEn = concepts ? ` Matched terms: ${concepts}.` : '';
  const conceptClauseKo = concepts ? ` 일치 용어: ${concepts}.` : '';

  const summaryEn = pattern.echoData?.agenda_arc?.reasoningEcho ??
    `Compare ${origin} and ${agency} (${temporalEn}; ${timeline}).${conceptClauseEn}`;

  const summaryKo = pattern.echoData?.agenda_arc?.reasoningEchoKo ??
    `${origin}과 ${agency}을 비교합니다(${temporalKo}; ${timeline}).${conceptClauseKo}`;

  const globalQuoteLen = globalQuote?.quote.trim().length ?? 0;
  const koreanQuoteLen = (koreanQuote?.quoteKo ?? koreanQuote?.quote)?.trim().length ?? 0;

  const hasContent =
    Boolean(globalBody.trim() && koreanBody.trim()) &&
    globalQuoteLen > 0 &&
    koreanQuoteLen > 0;

  return {
    summaryEn,
    summaryKo,
    comparisonEn,
    comparisonKo,
    globalBody,
    koreanBody,
    matchedConcepts: pattern.matchedConcepts,
    origin,
    agency,
    timeline,
    temporal,
    globalQuote,
    koreanQuote,
    discourseLeads,
    hasContent,
  };
}
