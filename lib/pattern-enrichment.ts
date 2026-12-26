/**
 * Pattern Enrichment Bridge
 * Combines the base Pattern data with the curated EchoPattern data
 * so all pages can display matched concepts, confidence, influence mechanism, etc.
 */

import { patterns, type Pattern } from '@/lib/patterns';
import { echoPatterns, type EchoPattern } from '@/app/lib/echoPatterns';
import { resolveAgendaArcForPattern, type ResolvedAgendaArc } from '@/lib/derive-agenda-arc';
import { mechanisticEvidenceMap } from '@/app/lib/echo-pattern-evidence';
import { suggestConcepts, type SuggestedConcept } from '@/lib/concept-suggester';
import { computeDiffusionScore } from '@/lib/diffusion-score';
import { computeGravityScore, type GravityScore } from '@/lib/gravity-model';
import { findDyadicPairs, type DyadicResult } from '@/lib/dyadic-diffusion';
import { assignConfidenceTier, inferScorecardFromFields, type EvidenceScorecard, type ConfidenceTier } from '@/lib/confidence-tier';
import { computeSemanticDiffusionScore, type SemanticDiffusionResult } from '@/lib/diffusion-score-v2';
import { archivedSnapshot, archiveMatchQuality, type ArchiveMatch } from '@/lib/echo-categories';
import { buildEchoTimeline, type EchoTimelineModel, type ExplicitTemporal } from '@/lib/echo-timeline';
import patternTemporal from '@/data/pattern-temporal.json';
import patternQuoteBank from '@/data/pattern-quote-bank.json';
import reverifyOverridesRaw from '@/data/reverify-overrides.json';

// Re-verify overrides: honest confidence/concepts for patterns that had no echo
// layer, from the content-verification pass. Applied only when echoData is absent.
const reverifyOverrides = reverifyOverridesRaw as Record<
  string,
  { confidence: number; verified: boolean; matchedConcepts: { global: string; korean: string }[] }
>;

// Upstream concept extraction occasionally leaked URL fragments as concept pairs
// (e.g. "https //www" ↔ "https //www", "https //taxation-customs" ↔ "https //www law").
// No legitimate concept contains a URL marker, so this filter is precise: it
// drops the garbage from the build export, the retriever index, and the answer
// UI regardless of which upstream source introduced it.
const URL_FRAGMENT = /https?|www|\/\//i;
const isRealConcept = (c: { global: string; korean: string }): boolean =>
  !URL_FRAGMENT.test(c.global) && !URL_FRAGMENT.test(c.korean);

// Re-exported from the light module so existing consumers keep this import path
// while the slim list/search pages import them without pulling in this module.
export { archivedSnapshot, archiveMatchQuality, ECHO_CATEGORIES } from '@/lib/echo-categories';
export type { ArchiveMatch } from '@/lib/echo-categories';

// ── Extended Types ──────────────────────────────────────────

export interface MatchedConcept {
  global: string;
  korean: string;
}

export interface EchoSource {
  label: string;
  url: string;
  side?: 'global' | 'korean';
  /** Optional archived snapshot (e.g. Wayback) for when the live link rots. */
  archived?: string;
  /** Exact URL capture vs topic-adjacent fallback (see source-archive-match.json). */
  archiveMatch?: ArchiveMatch;
}

export interface EnrichedPattern extends Pattern {
  echoCategory: string;
  echoData?: EchoPattern;
  confidence: number;
  matchedConcepts: MatchedConcept[];
  influenceMechanism: string[];
  softLawType: string;
  koreanAgency: string[];
  echoSources: EchoSource[];
  yearRange: string;
  echoOrigin: string[];
  /** Human-readable echo title: Origin Topic → Korean Agency */
  echoTitle: string;
  // ── Computed methodology fields ──
  diffusionScore: number;
  diffusionSharedTerms: string[];
  suggestedConcepts: SuggestedConcept[];
  gravityScores: GravityScore[];
  dyadicPairs: DyadicResult[];
  // ── Evidence triangulation ──
  evidenceScorecard: EvidenceScorecard;
  confidenceTier: ConfidenceTier;
  // ── Multilingual semantic similarity ──
  semanticDiffusion: SemanticDiffusionResult;
  // ── Mechanistic linkage evidence ──
  mechanisticEvidence?: EchoPattern['mechanistic_evidence'];
  /** Purpose + precursor pathway (curated or derived from echo fields). */
  agendaArc?: ResolvedAgendaArc;
  /** Global → Korean year spine for EchoTimeline. */
  echoTimeline?: EchoTimelineModel;
  /** Explicit temporal precision pack (optional). */
  temporalPrecision?: ExplicitTemporal & { firstKoreanMention?: string };
  /** Verbatim bilingual quote bank (optional). */
  quoteBank?: {
    global: { text: string; ref?: string; url?: string }[];
    korean: { text: string; ref?: string; url?: string }[];
  };
}

// ── Topic Matching ──────────────────────────────────────────

function normalizeTopic(topic: string): string {
  return topic.toLowerCase().replace(/[^a-z0-9가-힣\s]/g, '').replace(/\s+/g, ' ').trim();
}

// ── Echo Title Helpers ──────────────────────────────────────

export const AGENCY_EN_MAP: Record<string, string> = {
  '개인정보보호위원회': 'Personal Information Protection Commission',
  '고용노동부': 'Ministry of Employment and Labor',
  '공정거래위원회': 'Fair Trade Commission',
  '과학기술정보통신부': 'Ministry of Science and ICT',
  '관세청': 'Korea Customs Service',
  '교육부': 'Ministry of Education',
  '국가유산청': 'Korea Heritage Service',
  '국방부': 'Ministry of National Defense',
  '국세청': 'National Tax Service',
  '국토교통부': 'Ministry of Land, Infrastructure and Transport',
  '국회': 'National Assembly',
  '금융감독원': 'Financial Supervisory Service',
  '금융위원회': 'Financial Services Commission',
  '기획재정부': 'Ministry of Economy and Finance',
  '기후에너지환경부': 'Ministry of Climate, Energy and Environment',
  '농림축산식품부': 'Ministry of Agriculture, Food and Rural Affairs',
  '문화체육관광부': 'Ministry of Culture, Sports and Tourism',
  '방송통신위원회': 'Korea Communications Commission',
  '방위사업청': 'Defense Acquisition Program Administration',
  '법무부': 'Ministry of Justice',
  '법제처': 'Ministry of Government Legislation',
  '보건복지부': 'Ministry of Health and Welfare',
  '산업통상자원부': 'Ministry of Trade, Industry and Energy',
  '소방청': 'Korea Fire Service',
  '식품의약품안전처': 'Ministry of Food and Drug Safety',
  '외교부': 'Ministry of Foreign Affairs',
  '원자력안전위원회': 'Nuclear Safety and Security Commission',
  '지자체': 'Local Governments',
  '한국거래소': 'Korea Exchange',
  '한국교통연구원': 'Korea Transport Institute',
  '한국소비자원': 'Korea Consumer Agency',
  '한국은행': 'Bank of Korea',
  '한국전력': 'Korea Electric Power Corporation',
  '한국항공우주청': 'Korea AeroSpace Administration',
  '해양수산부': 'Ministry of Oceans and Fisheries',
  '해양환경관리공단': 'Korea Marine Environment Management Corp.',
  '행정안전부': 'Ministry of the Interior and Safety',
  '헌법재판소': 'Constitutional Court of Korea',
  '환경부': 'Ministry of Environment',
};

function cleanOrigin(raw: string): string {
  if (!raw) return '';
  return raw.replace(/\s*\(.*?\)/g, '').trim();
}

function cleanTopic(raw: string): string {
  return raw
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\s*\/\s*/g, ' · ')
    .trim();
}

function cleanAgency(raw: string): string {
  if (!raw) return '';
  const stripped = raw.replace(/\s*\([^)]*\)/g, '').trim();
  if (AGENCY_EN_MAP[stripped]) return AGENCY_EN_MAP[stripped];
  const prefix = raw.replace(/\s*\(.*$/, '').trim();
  if (AGENCY_EN_MAP[prefix]) return AGENCY_EN_MAP[prefix];
  return stripped;
}

function hostLabel(url: string): string {
  try {
    const u = new URL(url);
    return u.hostname.replace(/^www\./, '');
  } catch {
    return url.slice(0, 35);
  }
}

function buildEchoTitle(p: { topic: string; agendaTags: string[]; echoOrigin?: string[]; koreanAgency?: string[] }): string {
  const originRaw = p.echoOrigin?.[0] || p.agendaTags?.[0] || '';
  const agencyRaw = p.koreanAgency?.[0] || '';
  const topicClean = cleanTopic(p.topic);
  if (!originRaw && !agencyRaw) return topicClean;
  const originName = cleanOrigin(originRaw);
  // Don't double the origin when the topic already leads with it as a word
  // ("UN" + "UN CRC → …" was rendering "UN UN CRC"; 354/508 titles doubled).
  // Boundary = any non-alphanumeric (space, ·, hyphen, en-dash: "ITU-T", "EU–Korea"),
  // so "UN" does not swallow "UNESCO …".
  const leadsWithOrigin =
    !!originName &&
    topicClean.startsWith(originName) &&
    (topicClean.length === originName.length || !/[A-Za-z0-9]/.test(topicClean[originName.length]));
  const origin = leadsWithOrigin ? '' : originName;
  const agency = cleanAgency(agencyRaw);
  if (origin && agency) return `${origin} ${topicClean} → ${agency}`;
  if (origin) return `${origin} ${topicClean}`;
  if (agency) return `${topicClean} → ${agency}`;
  return topicClean;
}

function buildEchoLookup(): Map<string, EchoPattern> {
  const lookup = new Map<string, EchoPattern>();
  for (const ep of echoPatterns) {
    lookup.set(normalizeTopic(ep.topic), ep);
  }
  return lookup;
}

const echoLookup = buildEchoLookup();

const ID_MAP: Record<string, string> = {
  'cbdc-1': 'cbdc-001',
  'ai-1': 'ai-001',
  'digitalid-1': 'dpi-001',
  'esg-1': 'esg-001',
  'detention-1': 'refugee-001',
  'unesco-heritage-1': 'unesco-heritage-001',
  'basel-banking-1': 'basel-banking-001',
  'who-mental-health-1': 'who-mental-health-001',
  'imf-fiscal-1': 'imf-fiscal-001',
  'unesco-sdg4-1': 'unesco-sdg4-001',
  'iaea-nuclear-1': 'iaea-nuclear-001',
  'icao-corsia-1': 'icao-corsia-001',
  'imo-sulphur-1': 'imo-sulphur-001',
  'codex-food-1': 'codex-food-001',
  'oecd-beps-1': 'oecd-beps-001',
  'wipo-copyright-1': 'wipo-copyright-001',
  'ilo-forced-labor-1': 'ilo-forced-labor-001',
  'itu-radio-1': 'itu-radio-001',
  'nato-cyber-1': 'nato-cyber-001',
  'eu-digital-1': 'eu-digital-001',
  'unfccc-ndc-1': 'unfccc-ndc-001',
  'imdrf-medical-1': 'imdrf-medical-001',
  'fatf-crypto-1': 'fatf-crypto-001',
  'oecd-ai-1': 'oecd-ai-001',
  'who-fctc-1': 'who-fctc-001',
  'fsb-macroprudential-1': 'fsb-macroprudential-001',
  'wco-safe-1': 'wco-safe-001',
  'cpmi-iosco-1': 'cpmi-iosco-001',
  'mtcr-space-1': 'mtcr-space-001',
  'iais-insurance-1': 'iais-insurance-001',
  'oecd-crs-1': 'oecd-crs-001',
  'eu-cra-1': 'eu-cra-001',
  'eu-nzia-1': 'eu-nzia-001',
  'eu-ai-office-1': 'eu-ai-office-001',
  'unesco-ai-ethics-1': 'unesco-ai-ethics-001',
  'ilo-c190-1': 'ilo-c190-001',
  'brazil-kr-info-offence-1': 'brazil-kr-info-001',
  'eu-ai-liability-1': 'eu-ai-liability-001',
  'who-pandemic-agreement-1': 'who-pandemic-agreement-001',
  'un-sdg-ksdg-1': 'un-sdg-ksdg-001',
  'eu-korea-framework-1': 'eu-korea-framework-001',
  'foreign-ngo-civil-society-1': 'foreign-ngo-civil-society-001',
  'who-infodemic-1': 'who-infodemic-001',
  'oecd-civic-space-1': 'oecd-civic-space-001',
};

export function findEchoPattern(pattern: Pattern): EchoPattern | undefined {
  const directMatch = echoPatterns.find(ep => ep.id === pattern.id);
  if (directMatch) return directMatch;
  const mappedId = ID_MAP[pattern.id];
  if (mappedId) {
    const mapped = echoPatterns.find(ep => ep.id === mappedId);
    if (mapped) return mapped;
  }
  const normalizedTopic = normalizeTopic(pattern.topic);
  for (const [key, ep] of echoLookup) {
    if (key === normalizedTopic || key.includes(normalizedTopic) || normalizedTopic.includes(key)) return ep;
  }
  return undefined;
}

// ── Category Inference ───────────────────────────────────────

function inferCategory(pattern: Pattern): string {
  const topic = pattern.topic.toLowerCase();
  const tags = pattern.agendaTags.join(' ').toLowerCase();
  const keywords = pattern.relatedKeywords.join(' ').toLowerCase();
  const aliases = (pattern.searchAliases ?? []).join(' ').toLowerCase();
  const corpus = `${topic} ${tags} ${keywords} ${aliases}`;
  // ── Specific domains first (so they win over the generic buckets below) ──
  if (/\bwho\b|\bfctc\b|\bihr\b|\bpandemic\b|\bamr\b|\bantimicrobial\b|\bvaccin|\bimmuniz|\btuberculosis\b|\btb\b|\bhepatitis\b|\bdisease\b|\bmedical\b|\bcodex\b|\bfood safety\b|\bwada\b|\bdoping\b|\bmental health\b|\bpalliative\b|\btobacco\b|\bhealth\b|\bbio(?:security|safety)\b|\bfda\b|\bcgmp\b|\bgmp\b|\bgcp\b|\bhaccp\b|\bfsma\b|\bkgmp\b|clinical trial|pharmaceutical|long-?term care|\bltc\b|consumer product safety|global ?recalls|food security/.test(corpus)) return 'health';
  if (/\bilo\b|\bforced labor\b|\bforced labour\b|\bosh\b|\boccupational safety\b|\bseafarer\b|\bplatform worker\b|\blabor standard\b|\blabour standard\b|\bemployment insurance\b|\bcollective bargaining\b|\bc190\b|\bchild labor\b|\bchild labour\b|\bdecent work\b|\bwage\b/.test(corpus)) return 'labor';
  if (/\biaea\b|\bnuclear\b|\bopcw\b|\bchemical weapon\b|\bcwc\b|\bmtcr\b|\bmissile\b|\bnato\b|\bouter space treaty\b|\bartemis\b|\barms trade\b|\bnon-proliferation\b|\bnonproliferation\b|\bproliferation\b|\bcyber-?defense\b|\bcyber-?defence\b|\bdisarmament\b|\bcybercrime\b|\bbudapest\b|\bicrp\b|radiolog|radiation protection|aviation security|\bicao\b|aviation safety|open skies|\bsarps\b|chicago convention|\bwp\.?29\b|\br155\b|\bisps\b|information security|\b27001\b|post-quantum|cryptograph|\bnist\b|\bsendai\b|\bundrr\b|disaster(?:\s|&| and )*safety|mass code|autonomous ship/.test(corpus)) return 'security';
  if (/\bunesco\b|\bsdg4\b|\bpisa\b|\bhigher education\b|\badult skill\b|\beducation 2030\b|\binclusive education\b|\bglobal citizenship\b|\bcurriculum\b|\blifelong learning\b|\beducation\b/.test(corpus)) return 'education';
  if (/\bcbd\b|\bbiodiversity\b|\bbasel convention\b|\bstockholm convention\b|\bpops\b|\bminamata\b|\brotterdam convention\b|\bhazardous waste\b|\bchemicals?\b|\bramsar\b|\bwetland\b|\bballast\b|\bmarine\b|\bunclos\b|\beez\b|continental shelf|territorial sea|\bimo\b|polar (?:code|activit)|iuu|port state measures|distant water|\bwildlife\b|\bcites\b|\bplastics?\b|\bdeforestation\b|\beudr\b|circular economy|waste hierarchy|e-waste|\bweee\b|\brohs\b|environmental (?:law|management|policy)|montevideo|unece water|물관리|iso 14001/.test(corpus)) return 'environment';
  if (/\bcrc\b|\bcrpd\b|\bcedaw\b|\bcat\b|\btorture\b|\brefugee\b|\bunhcr\b|\bundrip\b|\bindigenous\b|\bdisabilit|\bgender\b|\buncac\b|\banti-?corruption\b|\bbribery\b|\bwhistleblower\b|\bcivic space\b|\bhuman rights\b|judicial (?:independence|pressure)|press freedom|media consolidat|soft power|cultural export|k-content|\boda\b|\bdac\b|development cooperation|국제개발협력|regulatory (?:policy|reform)|행정규제|apostille|document authentication/.test(corpus)) return 'rights';
  if (/\bcbdc\b|\bdigital currency|\bstablecoin\b|\bbank.*digital\b|\btokenized deposit\b|\bvat\b|\btax\b|\bpillar\b|\bglobe\b|\bfatf\b|\biosco\b|\biais\b|\bk-ics\b|\bsolvency\b|securities regulation|\bmifid\b|corporate governance|stewardship|crypto-asset|\bcarf\b|\bpension\b|open banking|\bpsd2\b|mydata|\bbasel iii\b|liquidity coverage|net stable funding|leverage ratio|large exposures|state-led development|insolvency|debtor rehabilitation/.test(corpus)) return 'finance';
  // Platforms, spectrum, and digital-market rules sit under AI & Digital
  if (/\bai\b|\bartificial intelligence\b|\bdeepfake\b|\balgorithm\b|\brecommender system\b|\bsafety institute\b|\bbletchley\b|\bseoul summit\b|\bdma\b|\bdsa\b|digital markets|digital services|platform (?:fairness|regulation|competition)|gatekeeper|\bitu\b|radio regulations|spectrum|전파|\btta\b|telecommunications/.test(corpus)) return 'ai';
  if (/\besg\b|\bsustainability\b|\btaxonomy\b|\bdisclosure\b|\btcfd\b|\btnfd\b|\bgreen deal\b|\bfit for 55\b|\bcbam\b|\bcsrd\b|\bcsdd\b|\bbasel.*climate\b|\bjust transition\b|\bsdg\b|지속가능발전|sustainable cities/.test(corpus)) return 'esg';
  if (/\bclimate\b|\bcarbon\b|\bngfs\b|\bemission\b|\bparis agreement\b|\bgreen deal\b|\bcorsia\b|methane|\bunfccc\b/.test(corpus)) return 'climate';
  if (/\bdigital[- ]?id\b|\bdpi\b|\bdigital wallet\b|\bcredential\b|\bmobile license\b|\binteroperability\b|\bdigital compact\b|\bdfft\b|\bgdpr\b|data protection|\bprivacy\b|personal information|\bpipa\b|data subject|cross-border data|breach notification/.test(corpus)) return 'digital-id';
  if (/\bimmigration\b|\bdetention\b|\brefugee\b|\basylum\b|\bunhcr\b/.test(corpus)) return 'immigration';
  if (/\bsupply chain\b|\bmineral\b|\braw material\b|\bexport control\b|\btrade\b|\bbattery\b|\bchip\b|\bsemiconductor\b|\bwco\b|harmonized system|\bcustoms\b|government procurement|\bgpa\b|copyright|\bwipo\b|\bipr\b|intellectual property|\bupov\b|\bfta\b|\bwct\b|\bwppt\b|electronic commerce|전자문서|uncitral|iso 9001|quality management|plant genetic|seed industry/.test(corpus)) return 'trade';
  return 'other';
}

// ── Enriched Patterns ───────────────────────────────────────

// First pass: basic enrichment + single-pattern methodologies
const baseEnriched: EnrichedPattern[] = patterns.map(p => {
  const echoData = findEchoPattern(p);
  const globalText = echoData?.original.text ?? p.globalText;
  const koreanText = echoData?.echo.text ?? p.koreanText;
  const origins = echoData?.origin ?? [];

  const diffusion = computeDiffusionScore(globalText, koreanText);
  const suggestions = suggestConcepts(globalText, koreanText, 5);
  const gravity = computeGravityScore(origins);
  const koreanAgency = echoData?.korean_agency ?? [];

  const mechanisticEvidence = mechanisticEvidenceMap[echoData?.id ?? '']
    ?? mechanisticEvidenceMap[p.id]
    ?? echoData?.mechanistic_evidence;
  // Override layer for the no-echoData patterns re-verified via content check.
  const rv = reverifyOverrides[p.id];
  const effConfidence = rv?.confidence ?? echoData?.confidence ?? 0;
  const effVerified = rv?.verified ?? echoData?.verified ?? p.sourceVerified;
  const effConcepts = (rv?.matchedConcepts ?? echoData?.matched_concepts ?? []).filter(isRealConcept);

  const temporalPack = (patternTemporal as Record<string, ExplicitTemporal & { firstKoreanMention?: string }>)[p.id]
    ?? (echoData?.id ? (patternTemporal as Record<string, ExplicitTemporal & { firstKoreanMention?: string }>)[echoData.id] : undefined);
  const quotePack = (patternQuoteBank as Record<string, { global: { text: string; ref?: string; url?: string }[]; korean: { text: string; ref?: string; url?: string }[] }>)[p.id]
    ?? (echoData?.id ? (patternQuoteBank as Record<string, { global: { text: string; ref?: string; url?: string }[]; korean: { text: string; ref?: string; url?: string }[] }>)[echoData.id] : undefined);

  // echoData.evidence_scorecard is a curated-scorecard escape hatch.
  // 0 of 546 patterns currently set it, so inferScorecardFromFields is the
  // de-facto single tier path for the whole corpus. If a curated scorecard is
  // ever added upstream, this branch activates automatically — no change here.
  const evidenceScorecard: EvidenceScorecard = echoData?.evidence_scorecard ?? inferScorecardFromFields({
    verified: effVerified,
    confidence: effConfidence,
    matchedConcepts: effConcepts,
    sources: echoData?.sources ?? [{ label: hostLabel(p.globalSource), url: p.globalSource }, { label: p.koreanSourceLabelKo || hostLabel(p.koreanSource), url: p.koreanSource }],
    globalDateText: echoData?.year_range ?? p.date,
    koreanDateText: echoData?.year_range ?? p.date,
    explicitYears: temporalPack
      ? { globalYear: temporalPack.globalYear, koreanYear: temporalPack.koreanYear }
      : undefined,
    mechanistic: mechanisticEvidence ? {
      hasCitation: (mechanisticEvidence.citations ?? []).length > 0,
      hasCommitteeOverlap: (mechanisticEvidence.committeeOverlap ?? []).length > 0,
    } : undefined,
  });
  const confidenceTier = assignConfidenceTier(evidenceScorecard);
  const semanticDiffusion = computeSemanticDiffusionScore(p.id, globalText, koreanText);

  const yearRange = echoData?.year_range ?? p.date;
  const echoTimeline = buildEchoTimeline({
    date: p.date,
    yearRange,
    globalSource: p.globalSource,
    koreanSource: p.koreanSource,
    globalLabelEn: origins[0] || hostLabel(p.globalSource),
    globalLabelKo: origins[0] || hostLabel(p.globalSource),
    koreanLabelEn: p.koreanSourceLabelKo || hostLabel(p.koreanSource),
    koreanLabelKo: p.koreanSourceLabelKo || hostLabel(p.koreanSource),
    explicit: temporalPack,
  });

  const partial = {
    ...p,
    echoData,
    echoCategory: (echoData?.category && echoData.category !== 'other') ? echoData.category : inferCategory(p),
    confidence: effConfidence,
    matchedConcepts: effConcepts.map(mc => ({ global: mc.global, korean: mc.korean })),
    influenceMechanism: echoData?.influence_mechanism ?? [],
    softLawType: echoData?.soft_law_type ?? '',
    koreanAgency,
    echoSources: echoData?.sources?.map(s => {
      const archived = s.archived ?? archivedSnapshot(s.url);
      return {
        label: s.label,
        url: s.url,
        side: s.side,
        archived,
        archiveMatch: archived ? (archiveMatchQuality(s.url) ?? 'exact') : undefined,
      };
    }) ?? [],
    yearRange,
    echoOrigin: origins,
  } as EnrichedPattern;

  return {
    ...partial,
    echoTitle: buildEchoTitle(partial),
    diffusionScore: diffusion.score,
    diffusionSharedTerms: diffusion.sharedTerms,
    suggestedConcepts: suggestions,
    gravityScores: gravity,
    dyadicPairs: [],
    evidenceScorecard,
    confidenceTier,
    semanticDiffusion,
    mechanisticEvidence,
    agendaArc: resolveAgendaArcForPattern(echoData, p),
    echoTimeline,
    temporalPrecision: temporalPack,
    quoteBank: quotePack,
  };
});

// Second pass: compute dyadic pairs (needs full dataset)
export const enrichedPatterns: EnrichedPattern[] = baseEnriched.map(p => ({
  ...p,
  dyadicPairs: findDyadicPairs(p.id, baseEnriched),
}));

export function getEnrichedPattern(id: string): EnrichedPattern | undefined {
  return enrichedPatterns.find(p => p.id === id);
}

export function getPatternsByCategory(category: string): EnrichedPattern[] {
  return enrichedPatterns.filter(p => p.echoCategory === category);
}
