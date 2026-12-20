import type { Metadata } from 'next';
import { enrichedPatterns, type EnrichedPattern } from '@/lib/pattern-enrichment';
import { calculateEchoStrength } from '@/lib/pattern-relationships';
import { analyzePatternNetworks } from '@/lib/pattern-alerts';
import LedgerContent from './LedgerContent';

export const metadata: Metadata = {
  title: 'Strongest evidence | PolicyEcho',
  description:
    'Global and Korean policy texts side by side, with matched wording, evidence tier and primary sources.',
};

/* Build-time hero pick — replicates the client's `exactEchoes[0]` ranking:
   most matched concepts first, then strongest echo. Passing the full pattern as a
   prop keeps `enrichedPatterns` out of the /ledger client bundle. */
function pickHero(): EnrichedPattern | undefined {
  return [...enrichedPatterns].sort((a, b) => {
    const conceptDelta = b.matchedConcepts.length - a.matchedConcepts.length;
    if (conceptDelta !== 0) return conceptDelta;
    return calculateEchoStrength(b).score - calculateEchoStrength(a).score;
  })[0];
}

export default function LedgerPage() {
  return (
    <LedgerContent
      hero={pickHero() ?? null}
      networkAnalysis={analyzePatternNetworks()}
    />
  );
}
