import { enrichedPatterns } from '@/lib/pattern-enrichment';
import { facingTitle } from '@/lib/facing-title';
import { splitByDates } from '@/lib/timeline';
import type { ConfidenceTier } from '@/lib/confidence-tier';

const TIERS: ConfidenceTier[] = ['A', 'B', 'C', 'D'];

/** Figures quoted on How we grade, from the same scorecards that set the tiers. */
export function gradeStats() {
  const tiers = { A: 0, B: 0, C: 0, D: 0 } as Record<ConfidenceTier, number>;
  const timing = { globalFirst: 0, samePeriod: 0, unclear: 0, koreaFirst: 0 };
  const key = { 'global-first': 'globalFirst', 'same-period': 'samePeriod', unclear: 'unclear', 'korea-first': 'koreaFirst' } as const;
  for (const p of enrichedPatterns) {
    tiers[p.confidenceTier] += 1;
    timing[key[p.evidenceScorecard.temporal]] += 1;
  }
  const examples = Object.fromEntries(
    TIERS.map((t) => {
      const p = enrichedPatterns.find((x) => x.confidenceTier === t)!;
      return [t, { id: p.id, title: facingTitle(p).left }];
    })
  ) as Record<ConfidenceTier, { id: string; title: string }>;
  const { dated } = splitByDates(enrichedPatterns, (p) => ({
    globalYear: p.echoTimeline?.global?.year,
    koreanYear: p.echoTimeline?.korean?.year,
  }));
  return {
    total: enrichedPatterns.length,
    tiers,
    examples,
    timing,
    dated: dated.length,
    koreanYear2026: dated.filter((d) => d.koreanYear === 2026).length,
  };
}
