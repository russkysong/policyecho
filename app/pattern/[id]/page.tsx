import type { Metadata } from 'next';
import { patterns } from '@/lib/patterns';
import { enrichedPatterns, getEnrichedPattern, ECHO_CATEGORIES, archivedSnapshot, archiveMatchQuality, type EnrichedPattern } from '@/lib/pattern-enrichment';
import { facingTitle } from '@/lib/facing-title';
import { getRelatedPatterns, calculateEchoStrength } from '@/lib/pattern-relationships';
import { getSemanticNeighbors } from '@/lib/semantic-neighbors';
import { generatePatternMarkdown } from '@/lib/export-utils';
import EchoEvidenceBriefSSR from '@/components/EchoEvidenceBriefSSR';
import PatternDetailClient, { type NextPattern, type RelatedDisplay, type RelatedDyadic, type SemanticNeighborDisplay } from './PatternDetailClient';
import draftPatterns from '@/stages/01_discovery/output/draft_patterns.json';
import { OG_IMAGE } from '@/lib/og-image';

// verificationNotes only exist in the discovery-stage draft artifact; joined
// here at build time so only this pattern's notes reach the client bundle.
function getVerificationNotes(id: string): string[] {
  const rec = (draftPatterns as { id?: string; verificationNotes?: string[] }[]).find(p => p.id === id);
  return rec?.verificationNotes ?? [];
}

function headings(p: EnrichedPattern) {
  const { left, right } = facingTitle(p);
  return { left, right };
}

/** Order within a policy area: evidence tier, then confidence, then id so the sequence never shifts between builds. */
function nextInArea(id: string, area: string): NextPattern {
  const inArea = enrichedPatterns
    .filter((p) => p.echoCategory === area)
    .sort((a, b) =>
      a.confidenceTier.localeCompare(b.confidenceTier) || b.confidence - a.confidence || a.id.localeCompare(b.id));
  const index = inArea.findIndex((p) => p.id === id);
  const next = inArea.length > 1 ? inArea[(index + 1) % inArea.length] : undefined;
  return {
    position: index + 1,
    areaCount: inArea.length,
    next: next ? { id: next.id, ...headings(next), tier: next.confidenceTier } : null,
  };
}

export function generateStaticParams() {
  return patterns.map((p) => ({ id: p.id }));
}

const TIER_PHRASE: Record<string, string> = {
  A: 'Verified echo',
  B: 'Probable echo',
  C: 'Suggestive similarity',
  D: 'Weak signal',
};

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const pattern = getEnrichedPattern(id);
  if (!pattern) return { title: 'Pattern not found | PolicyEcho' };

  const title = `${pattern.echoTitle || pattern.topic} | PolicyEcho`;
  // Lead with the evidence tier, then the global-side text as the summary.
  const summary = pattern.globalText.replace(/\s+/g, ' ').trim();
  const description = `${TIER_PHRASE[pattern.confidenceTier]} — ${summary.length > 155 ? summary.slice(0, 152).replace(/\S*$/, '').trimEnd() + '…' : summary}`;
  return {
    title,
    description,
    openGraph: { title, description, type: 'article', images: [OG_IMAGE] },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function PatternDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pattern = getEnrichedPattern(id);

  if (!pattern) {
    return <PatternDetailClient id={id} pattern={null} />;
  }

  const cat = ECHO_CATEGORIES.find((c) => c.id === pattern.echoCategory);

  const semanticNeighbors: SemanticNeighborDisplay[] = getSemanticNeighbors(id)
    .map((n) => {
      const np = getEnrichedPattern(n.id);
      if (!np) return null;
      const npCat = ECHO_CATEGORIES.find((c) => c.id === np.echoCategory);
      return {
        id: n.id,
        score: n.score,
        topic: np.topic,
        categoryLabelEn: npCat ? npCat.labelEn : np.echoCategory,
        categoryLabelKo: npCat ? npCat.labelKo : np.echoCategory,
      };
    })
    .filter((n): n is SemanticNeighborDisplay => n !== null);

  // Payload diet: the full relationships (sharedKeywords etc.) and the whole
  // dyadicPairs array were ~40KB of serialized props per page (×2: SSR HTML +
  // RSC payload) that the client mostly never rendered. Project down to the
  // fields the page shows; the dyadic chip is pre-resolved per related pattern.
  const relatedFull = getRelatedPatterns(id, 0.1);
  const related: RelatedDisplay[] = relatedFull.map((r) => ({
    sourceId: r.sourceId,
    targetId: r.targetId,
    sourceTopic: r.sourceTopic,
    targetTopic: r.targetTopic,
    sharedAgendaTags: r.sharedAgendaTags,
    similarityScore: r.similarityScore,
  }));
  const relatedDyadics: RelatedDyadic[] = relatedFull.flatMap((r) => {
    const otherId = r.sourceId === id ? r.targetId : r.sourceId;
    const pair = pattern.dyadicPairs.find((d) => d.sourceId === otherId || d.targetId === otherId);
    return pair ? [{ otherId, conditionalProbability: pair.conditionalProbability, diffusionType: pair.diffusionType }] : [];
  });
  const patternSlim = { ...pattern, dyadicPairs: [], gravityScores: [] };

  return (
    <PatternDetailClient
      id={id}
      pattern={patternSlim}
      evidenceBrief={<EchoEvidenceBriefSSR pattern={pattern} />}
      verificationNotes={getVerificationNotes(id)}
      related={related}
      relatedDyadics={relatedDyadics}
      semanticNeighbors={semanticNeighbors}
      echoStrength={calculateEchoStrength(pattern)}
      nextPattern={nextInArea(id, pattern.echoCategory)}
      categoryLabelEn={cat ? cat.labelEn : pattern.echoCategory}
      categoryLabelKo={cat ? cat.labelKo : pattern.echoCategory}
      globalArchived={archivedSnapshot(pattern.globalSource)}
      koreanArchived={archivedSnapshot(pattern.koreanSource)}
      globalArchivedMatch={archiveMatchQuality(pattern.globalSource)}
      koreanArchivedMatch={archiveMatchQuality(pattern.koreanSource)}
      markdownEn={generatePatternMarkdown(id, true)}
      markdownKo={generatePatternMarkdown(id, false)}
    />
  );
}
