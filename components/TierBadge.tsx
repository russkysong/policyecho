'use client';

import { EVIDENCE_LABELS, type ConfidenceTier } from '@/lib/confidence-tier';
import { useLocale } from '@/lib/locale-context';

/* Strength is shown as an evidence tier (A strongest), never a percentage.
   Single source of truth for the tier mark used across the app. */
/** Fill colours for the same tiers in charts. */
export const TIER_COLOR: Record<ConfidenceTier, string> = {
  A: '#17150f',
  B: '#69645a',
  C: '#a39c8d',
  D: '#cfcac0',
};

export default function TierBadge({
  tier,
  showLabel = false,
  className = '',
}: {
  tier: ConfidenceTier;
  showLabel?: boolean;
  className?: string;
}) {
  const { isEnglish } = useLocale();
  const full = isEnglish ? EVIDENCE_LABELS.tier[tier].en : EVIDENCE_LABELS.tier[tier].ko;
  const short = full.split(' — ')[0];
  return (
    <span
      className={`text-sm font-semibold whitespace-nowrap text-ink-100 ${className}`}
      title={full}
    >
      {showLabel ? `${tier}: ${short}` : tier}
    </span>
  );
}
