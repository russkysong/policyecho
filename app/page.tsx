import type { Metadata } from 'next';
import { HomeContent } from '@/components/HomeContent';
import { enrichedPatterns, type EnrichedPattern } from '@/lib/pattern-enrichment';

const HOME_TITLE = 'PolicyEcho: How Global Rules Echo Into Korean Law';
const HOME_DESCRIPTION = `Trace how UN, EU, OECD and BIS agendas become Korean law: ${enrichedPatterns.length} echo patterns linking global instruments to Korean statutes, each with primary sources.`;

export const metadata: Metadata = {
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
  alternates: { canonical: '/' },
  openGraph: { title: HOME_TITLE, description: HOME_DESCRIPTION, type: 'website', images: [{ url: '/og.png', width: 1200, height: 630, alt: 'PolicyEcho' }] },
  twitter: { card: 'summary_large_image', title: HOME_TITLE, description: HOME_DESCRIPTION, images: ['/og.png'] },
};

const FAQ_JSON_LD = "{\"@context\": \"https://schema.org\", \"@type\": \"FAQPage\", \"mainEntity\": [{\"@type\": \"Question\", \"name\": \"What is PolicyEcho?\", \"acceptedAnswer\": {\"@type\": \"Answer\", \"text\": \"PolicyEcho traces how global governance agendas show up in Korean law, agencies and courts. It holds 572 curated echo patterns that link global instruments, such as UN, OECD, EU and BIS texts, to Korean statutes and policies. It presents these echoes as hypotheses to verify, not verdicts.\"}}, {\"@type\": \"Question\", \"name\": \"Where does PolicyEcho's data come from?\", \"acceptedAnswer\": {\"@type\": \"Answer\", \"text\": \"The patterns are human-curated, and every pattern links to primary source documents for both the global instrument and the Korean text. Each pattern is scored on heuristic measures such as vocabulary overlap, cross-lingual semantic similarity, origin proximity and co-occurrence, and is given an evidence tier from A to D.\"}}, {\"@type\": \"Question\", \"name\": \"What can I do on PolicyEcho?\", \"acceptedAnswer\": {\"@type\": \"Answer\", \"text\": \"You can search the pattern database, open a pattern to see its matched concepts, evidence scorecard and sources, and explore the tracker, echo ledger, Korean law explorer, bilingual lexicon, diffusion paths, forecast and theme clusters. The Ask page answers questions in English or Korean from the curated pattern data.\"}}, {\"@type\": \"Question\", \"name\": \"Is PolicyEcho free, and do I need an account?\", \"acceptedAnswer\": {\"@type\": \"Answer\", \"text\": \"PolicyEcho is free to use and needs no account. It is a static site with no per-user storage.\"}}]}";

/* Evidence-tier ordering for featuring the best-documented echo first. */
const TIER_RANK: Record<string, number> = { A: 0, B: 1, C: 2, D: 3 };

/* Candidates: verified, scored echoes whose matched terms actually appear in the text
   (so the highlight renders). Ranked by evidence tier first (A strongest), then
   confidence — the hero should be the best-documented case, not just the highest number.
   Computed at build time so HomeContent never pulls in enrichedPatterns. */
function pickFeatured(): EnrichedPattern | undefined {
  return [...enrichedPatterns]
    .filter(p => {
      if (!p.sourceVerified || p.confidence <= 0 || p.matchedConcepts.length === 0) return false;
      const g = (p.echoData?.original.text ?? p.globalText).toLowerCase();
      const k = p.echoData?.echo.text ?? p.koreanText;
      return p.matchedConcepts.some(
        c => (c.global && g.includes(c.global.toLowerCase())) || (c.korean && k.includes(c.korean))
      );
    })
    .sort(
      (a, b) =>
        (TIER_RANK[a.confidenceTier] - TIER_RANK[b.confidenceTier]) ||
        (b.confidence - a.confidence) ||
        (b.diffusionScore - a.diffusionScore)
    )[0];
}

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: FAQ_JSON_LD }}
      />
      <HomeContent featured={pickFeatured() ?? null} />
    </>
  );
}
