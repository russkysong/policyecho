import { enrichedPatterns, ECHO_CATEGORIES } from '@/lib/pattern-enrichment';
import { calculateEchoStrength } from '@/lib/pattern-relationships';
export { triggerDownload } from '@/lib/download';

function escapeCsv(val: string | number): string {
  const s = String(val ?? '').replace(/"/g, '""');
  if (s.includes(',') || s.includes('\n') || s.includes('"')) {
    return `"${s}"`;
  }
  return s;
}

export function exportPatternsCsv(isEnglish: boolean): string {
  const headers = [
    'id', 'topic', 'category', 'confidence', 'verified',
    'echo_strength', 'diffusion_score', 'matched_concepts', 'suggested_concepts',
    'global_text', 'korean_text', 'origin', 'mechanism', 'year_range',
    'soft_law_type', 'korean_source', 'global_source',
    'confidence_tier', 'evidence_scorecard', 'evidence_notes', 'sources',
  ];
  const rows = enrichedPatterns.map((p) => {
    const cat = ECHO_CATEGORIES.find((c) => c.id === p.echoCategory);
    const catLabel = cat ? (isEnglish ? cat.labelEn : cat.labelKo) : p.echoCategory;
    return [
      p.id,
      p.topic,
      catLabel,
      p.confidence,
      p.sourceVerified ? 'yes' : 'no',
      calculateEchoStrength(p).score,
      p.diffusionScore,
      p.matchedConcepts.map((m) => `${m.global} → ${m.korean}`).join('; '),
      p.suggestedConcepts.map((s) => `${s.global} → ${s.korean} (${s.score}%)`).join('; '),
      p.globalText.replace(/\s+/g, ' '),
      p.koreanText.replace(/\s+/g, ' '),
      p.echoOrigin.join('; '),
      p.influenceMechanism.join('; '),
      p.yearRange || p.date,
      p.softLawType || '',
      p.koreanSource,
      p.globalSource,
      p.confidenceTier,
      JSON.stringify(p.evidenceScorecard),
      p.echoData?.notes ?? '',
      JSON.stringify(p.echoSources),
    ];
  });
  return [headers.join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\n');
}

export function exportPatternsJson(): string {
  const data = enrichedPatterns.map((p) => ({
    id: p.id,
    topic: p.topic,
    category: p.echoCategory,
    confidence: p.confidence,
    confidenceTier: p.confidenceTier,
    evidenceScorecard: p.evidenceScorecard,
    evidenceNotes: p.echoData?.notes,
    sources: p.echoSources,
    verified: p.sourceVerified,
    echoStrength: calculateEchoStrength(p).score,
    diffusionScore: p.diffusionScore,
    diffusionSharedTerms: p.diffusionSharedTerms,
    matchedConcepts: p.matchedConcepts,
    suggestedConcepts: p.suggestedConcepts,
    gravityScores: p.gravityScores,
    dyadicPairs: p.dyadicPairs,
    globalText: p.globalText,
    koreanText: p.koreanText,
    origin: p.echoOrigin,
    mechanism: p.influenceMechanism,
    yearRange: p.yearRange || p.date,
    softLawType: p.softLawType,
    koreanSource: p.koreanSource,
    globalSource: p.globalSource,
    keywords: p.relatedKeywords,
    koreanAgency: p.koreanAgency,
  }));
  return JSON.stringify(data, null, 2);
}

export function generatePatternMarkdown(patternId: string, isEnglish: boolean): string | null {
  const p = enrichedPatterns.find((x) => x.id === patternId);
  if (!p) return null;

  const cat = ECHO_CATEGORIES.find((c) => c.id === p.echoCategory);
  const catLabel = cat ? (isEnglish ? cat.labelEn : cat.labelKo) : p.echoCategory;

  const lines: string[] = [];
  lines.push(`# ${p.topic}`);
  lines.push('');
  lines.push(`**ID:** ${p.id}`);
  lines.push(`**Category:** ${catLabel}`);
  lines.push(`**Evidence tier:** ${p.confidenceTier}`);
  lines.push(`**Record completeness:** ${calculateEchoStrength(p).score}%`);
  lines.push(`**Diffusion Score:** ${p.diffusionScore}%`);
  lines.push(`**Year Range:** ${p.yearRange || p.date}`);
  lines.push(`**Soft Law Type:** ${p.softLawType || 'N/A'}`);
  lines.push('');
  lines.push('## Original (Global)');
  lines.push('');
  lines.push(`> ${p.globalText}`);
  lines.push('');
  lines.push('## Echo (Korea)');
  lines.push('');
  lines.push(`> ${p.koreanText}`);
  lines.push('');

  if (p.echoData?.notes) {
    lines.push('## Evidence findings');
    lines.push('');
    lines.push(isEnglish ? p.echoData.notes : p.agendaArc?.reasoningEchoKo ?? p.echoData.notes);
    lines.push('');
  }

  if (p.matchedConcepts.length > 0) {
    lines.push('## Matched Concepts');
    lines.push('');
    for (const mc of p.matchedConcepts) {
      lines.push(`- **${mc.global}** → ${mc.korean}`);
    }
    lines.push('');
  }

  if (p.suggestedConcepts.length > 0) {
    lines.push('## Suggested Concepts (Algorithmic)');
    lines.push('');
    for (const sc of p.suggestedConcepts) {
      lines.push(`- **${sc.global}** → ${sc.korean} _(score: ${sc.score}%, method: ${sc.method})_`);
    }
    lines.push('');
  }

  if (p.echoOrigin.length > 0) {
    lines.push('## Origin');
    lines.push('');
    for (const o of p.echoOrigin) {
      lines.push(`- ${o}`);
    }
    lines.push('');
  }

  if (p.influenceMechanism.length > 0) {
    lines.push('## Influence Mechanism');
    lines.push('');
    for (const m of p.influenceMechanism) {
      lines.push(`- ${m}`);
    }
    lines.push('');
  }

  if (p.dyadicPairs.length > 0) {
    lines.push('## Dyadic Diffusion Pairs');
    lines.push('');
    for (const d of p.dyadicPairs.slice(0, 8)) {
      lines.push(`- **${d.sourceTopic}** → ${d.targetTopic}: P(B|A) = ${Math.round(d.conditionalProbability * 100)}% (${d.diffusionType})`);
    }
    lines.push('');
  }

  lines.push('## Sources');
  lines.push('');
  lines.push(`- **Korean:** ${p.koreanSource}`);
  lines.push(`- **Global:** ${p.globalSource}`);
  for (const source of p.echoSources) {
    if (source.url !== p.globalSource && source.url !== p.koreanSource) {
      lines.push(`- **${source.label}:** ${source.url}`);
    }
  }
  lines.push('');

  lines.push('---');
  lines.push('*Generated by PolicyEcho — Global Governance → Korean Law Echo Tracker*');

  return lines.join('\n');
}



export function generatePatternBibtex(patternId: string): string | null {
  const p = enrichedPatterns.find((x) => x.id === patternId);
  if (!p) return null;
  const year = (p.yearRange || p.date || '2026').match(/\d{4}/)?.[0] || '2026';
  const key = `policyecho-${p.id}`.replace(/[^a-zA-Z0-9-]/g, '');
  const title = (p.topic).replace(/[{}]/g, '');
  return `@misc{${key},
  title        = {${title}},
  author       = {{PolicyEcho}},
  howpublished = {\\url{https://policyecho.russkysong.com/pattern/${p.id}}},
  year         = {${year}},
  note         = {Echo pattern; verify primary sources before reuse}
}`;
}
