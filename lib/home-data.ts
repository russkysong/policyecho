/** Everything Home shows, computed at build time so the page needs no data request. */
import { splitByDates, summariseGaps } from '@/lib/timeline';
import { enrichedPatterns, getEnrichedPattern, ECHO_CATEGORIES } from '@/lib/pattern-enrichment';
import { matrixKoreaRows, NETWORK_CATEGORY_MAP } from '@/lib/matrix-korea-proof';
import { predictedPatterns, LIKELIHOOD_RANK } from '@/app/lib/predictedPatterns';
import { passedForecasts } from '@/lib/forecast-review';
import { passageStatus, sideTextStatus, type TextStatus } from '@/lib/text-status';
import type { ConfidenceTier } from '@/lib/confidence-tier';

export interface FacingRecord {
  id: string;
  tier: ConfidenceTier;
  gap: number | null;
  left: { title: string; by: string; year?: number; text: string; status: TextStatus };
  right: { title: string; by: string; year?: number; text: string; status: TextStatus };
  concepts: { global: string; korean: string }[];
}

/** Names of the instruments as the record gives them; the data holds only "X → agency" titles. */
const RECORDS = [
  ['fatf-001', 'FATF Travel Rule', 'Financial Action Task Force', '특정금융정보법', '금융위원회'],
  ['ai-1', 'EU AI Act', 'European Union', '인공지능기본법', '법제처'],
  ['wada-code-1', 'World Anti-Doping Code', 'World Anti-Doping Agency', '도핑방지규정', '한국도핑방지위원회'],
  ['oecd-harmful-tax-1', 'BEPS Action 5', 'OECD', '조세특례제한법', '기획재정부'],
  ['digitalid-1', 'Digital public infrastructure', 'World Economic Forum', '모바일 운전면허증', '행정안전부'],
] as const;

/** The opening pair is two provisions quoted word for word, so the first thing read is original text. */
const OPENING = {
  id: 'unclos-marine-env-1',
  left: { title: 'UN Convention on the Law of the Sea', by: 'United Nations', head: 'Article 192 General obligation' },
  right: { title: '해양환경관리법', by: '해양수산부', head: '제4조(국제협약과의 관계)' },
};

function required(id: string) {
  const p = getEnrichedPattern(id);
  if (!p) throw new Error(`Home refers to a pattern that does not exist: ${id}`);
  return p;
}

function shape(p: ReturnType<typeof required>) {
  return {
    id: p.id,
    tier: p.confidenceTier,
    gap: p.echoTimeline?.lagYears ?? null,
    years: [p.echoTimeline?.global?.year, p.echoTimeline?.korean?.year] as const,
  };
}

function openingPair() {
  const p = required(OPENING.id);
  const { id, tier, gap, years } = shape(p);
  const provision = (quotes: { text: string }[] = [], head: string) => {
    const quote = quotes.find((q) => q.text.startsWith(head) && passageStatus(q.text) === 'quotation');
    if (!quote) throw new Error(`Home opens with a quotation that is no longer in the record: ${head}`);
    return { head, text: quote.text.slice(head.length).trim() };
  };
  return {
    id,
    tier,
    gap,
    left: { ...OPENING.left, year: years[0], ...provision(p.quoteBank?.global, OPENING.left.head) },
    right: { ...OPENING.right, year: years[1], ...provision(p.quoteBank?.korean, OPENING.right.head) },
  };
}

function facingRecords(): FacingRecord[] {
  return RECORDS.map(([patternId, leftTitle, leftBy, rightTitle, rightBy]) => {
    const p = required(patternId);
    const { id, tier, gap, years } = shape(p);
    const globalText = p.echoData?.original.text ?? p.globalText;
    const koreanText = p.echoData?.echo.text ?? p.koreanText;
    return {
      id,
      tier,
      gap,
      left: { title: leftTitle, by: leftBy, year: years[0], text: globalText, status: sideTextStatus(globalText, p.quoteBank?.global) },
      right: { title: rightTitle, by: rightBy, year: years[1], text: koreanText, status: sideTextStatus(koreanText, p.quoteBank?.korean) },
      concepts: p.matchedConcepts.map(({ global, korean }) => ({ global, korean })),
    };
  });
}

/** First sentence, as written. Abbreviations in the data ("Art. 5", "U.S.") are not followed by a capitalised word of 2+ letters. */
export function firstSentence(text: string): string {
  return text.match(/^[\s\S]*?[.!?](?=\s+[A-Z][a-z]|\s*$)/)?.[0] ?? text;
}

function forecasts() {
  return passedForecasts(predictedPatterns)
    .sort((a, b) => LIKELIHOOD_RANK[a.prediction.likelihood] - LIKELIHOOD_RANK[b.prediction.likelihood])
    .map((f) => ({
      id: f.id,
      title: f.topic.split('→')[0].trim(),
      likelihood: f.prediction.likelihood,
      window: f.prediction.estimatedWindow,
      globalRule: firstSentence(f.globalTrend),
      koreaNow: firstSentence(f.domesticGapText),
      signal: f.prediction.watchSignals[0] ?? '',
    }));
}

export function buildHomeData() {
  const tiers = { A: 0, B: 0, C: 0, D: 0 } as Record<ConfidenceTier, number>;
  const origins = new Set<string>();
  const agencies = new Set<string>();
  for (const p of enrichedPatterns) {
    tiers[p.confidenceTier] += 1;
    p.echoOrigin.forEach((o) => o && origins.add(o));
    p.koreanAgency.forEach((a) => agencies.add(a.replace(/\s*\(.*\)$/, '')));
  }
  const { dated } = splitByDates(enrichedPatterns, (p) => ({
    globalYear: p.echoTimeline?.global?.year,
    koreanYear: p.echoTimeline?.korean?.year,
  }));
  return {
    total: enrichedPatterns.length,
    tiers,
    bothChecked: enrichedPatterns.filter((p) => p.sourceVerified).length,
    origins: origins.size,
    agencies: agencies.size,
    forecastTotal: predictedPatterns.length,
    gaps: summariseGaps(dated),
    opening: openingPair(),
    records: facingRecords(),
    forecasts: forecasts(),
    areas: ECHO_CATEGORIES.map((c) => ({
      id: c.id,
      label: c.labelEn,
      count: enrichedPatterns.filter((p) => p.echoCategory === c.id).length,
    }))
      .filter((c) => c.count > 0)
      .sort((a, b) => b.count - a.count),
    networks: matrixKoreaRows.map((row) => {
      const areas = NETWORK_CATEGORY_MAP[row.title] ?? [];
      const found = enrichedPatterns.filter((p) => areas.includes(p.echoCategory));
      return {
        title: row.title,
        firstArea: areas[0] ?? '',
        count: found.length,
        examples: found.slice(0, 4).map((p) => ({ id: p.id, title: p.echoTitle || p.topic })),
      };
    }),
  };
}

export type HomeData = ReturnType<typeof buildHomeData>;
