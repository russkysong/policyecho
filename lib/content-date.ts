import { createHash } from 'node:crypto';
import type { EnrichedPattern } from '@/lib/pattern-enrichment';

export interface ContentDate {
  /** SHA-256 of the published pattern content. */
  digest: string;
  /** YYYY-MM-DD on which that content was first exported. */
  date: string;
}

/** Fingerprint of what a reader sees in the record. Computed similarity scores are left out. */
export function contentDigest(patterns: EnrichedPattern[]): string {
  const content = patterns.map((p) => [
    p.id, p.topic, p.date, p.yearRange, p.echoCategory, p.confidenceTier, p.confidence, p.sourceVerified,
    p.globalText, p.globalTextKo, p.koreanText, p.echoData?.original?.text, p.echoData?.echo?.text,
    p.globalSource, p.koreanSource, p.echoOrigin, p.koreanAgency, p.matchedConcepts,
    p.temporalPrecision, p.quoteBank, p.mechanisticEvidence,
  ]);
  return createHash('sha256').update(JSON.stringify(content)).digest('hex');
}

/** Keep the recorded date while the content is the same, so repeated builds write the same sitemap. */
export function resolveContentDate(recorded: ContentDate, digest: string, today: string): ContentDate {
  return recorded.digest === digest ? recorded : { digest, date: today };
}
