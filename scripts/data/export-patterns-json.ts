#!/usr/bin/env tsx
/**
 * Export the combined pattern dataset (base + echo) as JSON so that
 * Python embedding scripts can read it without a TypeScript parser.
 *
 * Usage:
 *   npx tsx scripts/data/export-patterns-json.ts
 *
 * Output:
 *   data/patterns-export.json
 */

import fs from 'fs';
import path from 'path';

import { contentDigest, resolveContentDate, type ContentDate } from '@/lib/content-date';
import { enrichedPatterns } from '@/lib/pattern-enrichment';
import { DICTIONARY_PAGES } from '@/lib/navigation';
import { calculateEchoStrength } from '@/lib/pattern-relationships';
import { buildPatternLawMappings, getUniqueLaws, getLawStats } from '@/lib/korean-law-explorer-build';

/** Repo-relative path for log lines, so build logs never record a home folder. */
const rel = (p: string) => path.relative(process.cwd(), p);

const outDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

const exportData = enrichedPatterns.map(p => ({
  id: p.id,
  topic: p.topic,
  globalText: p.echoData?.original?.text ?? p.globalText,
  globalTextKo: p.globalTextKo,
  koreanText: p.echoData?.echo?.text ?? p.koreanText,
  original: p.echoData?.original,
  echo: p.echoData?.echo,
  agendaTags: p.agendaTags,
  relatedKeywords: p.relatedKeywords,
  searchAliases: p.searchAliases,
  globalSource: p.globalSource,
  koreanSource: p.koreanSource,
  koreanSourceLabelKo: p.koreanSourceLabelKo,
  date: p.date,
  yearRange: p.yearRange,
  sourceVerified: p.sourceVerified,
  confidence: p.confidence,
  matchedConcepts: p.matchedConcepts,
  echoCategory: p.echoCategory,
  echoOrigin: p.echoOrigin,
  koreanAgency: p.koreanAgency,
}));

const outPath = path.join(outDir, 'patterns-export.json');
fs.writeFileSync(outPath, JSON.stringify(exportData, null, 2), 'utf-8');
console.log(`Wrote ${rel(outPath)} with ${exportData.length} patterns.`);

// ── Slim list projection (lib/patterns-list.ts consumes this) ──
// Only the fields the list/search pages need, plus pre-computed scalars, so the
// client bundle for those pages never pulls in the full enrichment graph.
// verificationNotes only exist in the discovery-stage draft; sparse (~72
// patterns) and short, carried so /ask can index and answer weakness questions.
const draftNotes: Record<string, string[]> = Object.fromEntries(
  (JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'stages/01_discovery/output/draft_patterns.json'), 'utf-8'),
  ) as { id?: string; verificationNotes?: string[] }[])
    .filter(r => r.id && r.verificationNotes?.length)
    .map(r => [r.id!, r.verificationNotes!]),
);

const listData = enrichedPatterns.map(p => ({
  id: p.id,
  topic: p.topic,
  echoTitle: p.echoTitle,
  echoCategory: p.echoCategory,
  globalText: p.echoData?.original?.text ?? p.globalText,
  globalTextKo: p.globalTextKo,
  koreanText: p.echoData?.echo?.text ?? p.koreanText,
  confidence: p.confidence,
  confidenceTier: p.confidenceTier,
  ...(p.echoData?.evidence_scorecard ? {
    evidenceScorecard: p.evidenceScorecard,
    evidenceNotes: p.echoData.notes,
    evidenceNotesKo: p.agendaArc?.reasoningEchoKo,
  } : {}),
  temporalEvidence: p.evidenceScorecard.temporal,
  sourceVerified: p.sourceVerified,
  echoOrigin: p.echoOrigin,
  koreanAgency: p.koreanAgency,
  agendaTags: p.agendaTags,
  relatedKeywords: p.relatedKeywords,
  searchAliases: p.searchAliases,
  matchedConcepts: p.matchedConcepts,
  influenceMechanism: p.influenceMechanism,
  softLawType: p.softLawType,
  yearRange: p.yearRange,
  date: p.date,
  similarityHint: p.similarityHint,
  globalSource: p.globalSource,
  koreanSource: p.koreanSource,
  koreanSourceLabelKo: p.koreanSourceLabelKo,
  echoSources: p.echoSources,
  echoStrength: calculateEchoStrength(p).score,
  diffusionScore: p.diffusionScore,
  semanticScore: p.semanticDiffusion.score,
  semanticMethod: p.semanticDiffusion.method,
  // Regional diffusion layer — only ~10 patterns carry it (negligible bytes);
  // the /diffusion page reads it from the slim list instead of enrichedPatterns.
  ...(p.diffusion ? { diffusion: p.diffusion } : {}),
  ...(draftNotes[p.id] ? { verificationNotes: draftNotes[p.id] } : {}),
  ...(p.agendaArc
    ? {
        purpose: p.agendaArc.purpose,
        purposeKo: p.agendaArc.purposeKo,
        koreanPurpose: p.agendaArc.koreanPurpose,
        koreanPurposeKo: p.agendaArc.koreanPurposeKo,
        startedWhere: p.agendaArc.startedWhere,
        agendaArcProvenance: p.agendaArc.provenance,
        agendaArcStages: p.agendaArc.stages.length,
      }
    : {}),
}));

// Served as a static asset (public/* is copied to the site root by the static
// export), fetched at runtime from `/patterns-list.json` so it stays out of the
// list pages' First Load JS bundle.
const publicDir = path.join(process.cwd(), 'public');
if (!fs.existsSync(publicDir)) fs.mkdirSync(publicDir, { recursive: true });
// Annotate instrument families: same globalSource shared by 2+ patterns.
const byGlobal = new Map<string, string[]>();
for (const p of listData as { id: string; globalSource?: string }[]) {
  const g = (p.globalSource || '').trim();
  if (!g) continue;
  const arr = byGlobal.get(g) || [];
  arr.push(p.id);
  byGlobal.set(g, arr);
}
const listDataWithFamily = (listData as Record<string, unknown>[]).map((p) => {
  const g = String(p.globalSource || '').trim();
  const sibs = byGlobal.get(g) || [];
  if (sibs.length < 2) return p;
  return {
    ...p,
    sourceFamilyKey: g,
    sourceFamilySiblings: sibs.filter((id) => id !== p.id),
  };
});

const listPath = path.join(publicDir, 'patterns-list.json');
fs.writeFileSync(listPath, JSON.stringify(listDataWithFamily), 'utf-8');
console.log(`Wrote ${rel(listPath)} with ${listDataWithFamily.length} patterns.`);
const familyGroups = [...byGlobal.values()].filter((a) => a.length >= 2).length;
console.log(`Source families: ${familyGroups} shared globalSource groups.`);

// ── Korean-law mappings (app/laws / KoreanLawExplorer consumes this) ──
// The mapping logic in lib/korean-law-explorer.ts is fully build-deterministic;
// precompute it once here so KoreanLawExplorer never pulls enrichedPatterns at
// runtime. Keep the return shapes identical to the exported functions.
const lawMappings = buildPatternLawMappings();
const uniqueLaws = getUniqueLaws();
const lawStats = getLawStats();

const lawMappingsPath = path.join(publicDir, 'law-mappings.json');
fs.writeFileSync(
  lawMappingsPath,
  JSON.stringify({ mappings: lawMappings, uniqueLaws, stats: lawStats }),
  'utf-8',
);
console.log(`Wrote ${rel(lawMappingsPath)} with ${lawMappings.length} mappings, ${uniqueLaws.length} laws.`);

// ── Sitemap ──
// Generated here (runs on every build) so it always covers the full corpus —
// the previous hand-written public/sitemap.xml froze at 104 pattern pages.
const SITE = 'https://policyecho.russkysong.com';
const staticRoutes = ['', '/tracker', '/diffusion', '/ledger', '/forecast', '/themes', '/lexicon', ...DICTIONARY_PAGES.map(p => p.href), '/ask', '/laws'];
const sitemapUrls = [
  ...staticRoutes.map(r => `${SITE}${r}`),
  ...enrichedPatterns.map(p => `${SITE}/pattern/${p.id}`),
];
// <lastmod> moves only when the pattern content does. Reading it from git would
// give a different date in a shallow clone, or after a commit that only reformats data.
const contentDatePath = path.join(outDir, 'content-date.json');
const recordedDate = JSON.parse(fs.readFileSync(contentDatePath, 'utf-8')) as ContentDate;
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
const contentDate = resolveContentDate(recordedDate, contentDigest(enrichedPatterns), today);
fs.writeFileSync(contentDatePath, `${JSON.stringify(contentDate, null, 2)}\n`, 'utf-8');
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${
  sitemapUrls.map(u => `  <url><loc>${u}</loc><lastmod>${contentDate.date}</lastmod></url>`).join('\n')
}\n</urlset>\n`;
const sitemapPath = path.join(publicDir, 'sitemap.xml');
fs.writeFileSync(sitemapPath, sitemap, 'utf-8');
console.log(`Wrote ${rel(sitemapPath)} with ${sitemapUrls.length} URLs.`);
