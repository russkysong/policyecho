/**
 * Shared aggregation layer for the Provenance Flow and Origin×Ministry views.
 *
 * The raw corpus has ~167 distinct origin strings (with duplicate parenthetical
 * variants like `OECD` vs `OECD (Organisation…)`) and ~215 agency strings.
 * That is far too many axes to read, so both views collapse them here into a
 * small, stable set of origin families + Korean ministries.
 *
 * Ordered keyword map, first match wins — not a fuzzy matcher.
 * Tune the FAMILY table if a real variant lands in "Other" more than it should;
 * `originFamilyTail()` reports how much is being bucketed away.
 */

import { AGENCY_EN_MAP } from '@/lib/pattern-enrichment';

/** Strip parenthetical variants: `OECD (Organisation…)` → `OECD`. */
function stripParen(raw: string): string {
  return raw.replace(/\s*\([^)]*\)/g, '').trim();
}

// ── Origin families ─────────────────────────────────────────
// Each family matches if the paren-stripped, upper-cased origin contains any of
// its keywords. Order matters (first match wins), so put specific bodies that
// would otherwise be swallowed by a broader keyword earlier.

export const OTHER_FAMILY = 'Other';

interface Family {
  key: string;
  keywords: string[];
}

const FAMILIES: Family[] = [
  { key: 'WHO', keywords: ['WHO', 'WORLD HEALTH'] },
  { key: 'ILO', keywords: ['ILO', 'LABOUR ORGANIZATION'] },
  { key: 'Food & Ag', keywords: ['CODEX', 'FAO'] },
  { key: 'UN', keywords: ['UN', 'UNITED NATIONS', 'UNESCO', 'UNFCCC', 'UNDRR', 'UNEP', 'UNODC', 'UNHCR', 'OHCHR', 'UNICEF', 'UNCTAD', 'IPCC'] },
  { key: 'OECD', keywords: ['OECD', 'G20'] },
  { key: 'EU', keywords: ['EU', 'EUROPEAN'] },
  { key: 'Financial', keywords: ['BIS', 'FSB', 'BCBS', 'BASEL', 'IOSCO', 'IAIS', 'NGFS', 'CPMI', 'FATF', 'IMF', 'WORLD BANK', 'IBRD'] },
  { key: 'Trade & Customs', keywords: ['WTO', 'WCO'] },
  { key: 'Transport', keywords: ['IMO', 'ICAO'] },
  { key: 'Standards', keywords: ['ITU', 'ISO', 'IEC', 'WIPO'] },
  { key: 'Energy', keywords: ['IEA', 'IRENA'] },
  { key: 'Security', keywords: ['IAEA', 'OPCW', 'MTCR', 'NATO', 'CCDCOE', 'WASSENAAR'] },
  { key: 'Sport', keywords: ['WADA'] },
  { key: 'US / Alliance', keywords: ['US', 'USTR'] },
];

/** Display order for rows/columns (families with no data are dropped by callers). */
export const FAMILY_ORDER: string[] = [...FAMILIES.map((f) => f.key), OTHER_FAMILY];

/** Bucket a raw origin string into one of the families (or "Other"). */
export function originFamily(raw: string): string {
  if (!raw) return OTHER_FAMILY;
  const s = stripParen(raw).toUpperCase();
  const tokens = s.split(/[^A-Z0-9]+/).filter(Boolean);
  for (const fam of FAMILIES) {
    for (const kw of fam.keywords) {
      // Multi-word keyword → substring; single token → exact token match so
      // "UN" doesn't swallow "UNI-PASS" and "US" doesn't swallow "USTR"'s bucket.
      if (kw.includes(' ')) {
        if (s.includes(kw)) return fam.key;
      } else if (tokens.includes(kw)) {
        return fam.key;
      }
    }
  }
  return OTHER_FAMILY;
}

// ── Korean ministries ───────────────────────────────────────

/** Agencies present in the corpus but not in the enrichment AGENCY_EN_MAP. */
const AGENCY_EXTRA: Record<string, string> = {
  '질병관리청': 'Korea Disease Control and Prevention Agency',
  '한국도핑방지위원회': 'Korea Anti-Doping Agency',
  '국가기술표준원': 'Korean Agency for Technology and Standards',
  '특허청': 'Korean Intellectual Property Office',
  '여성가족부': 'Ministry of Gender Equality and Family',
  '국민권익위원회': 'Anti-Corruption and Civil Rights Commission',
  '국가정보원': 'National Intelligence Service',
  '조달청': 'Public Procurement Service',
  '금융정보분석원': 'Korea Financial Intelligence Unit',
  '국가인권위원회': 'National Human Rights Commission',
};

/** Short codes for the top ministries (stable set). Falls back to a trimmed
 *  English name. Used as compact column/row headers; full name shown on hover. */
const MINISTRY_SHORT: Record<string, string> = {
  'Ministry of Trade, Industry and Energy': 'MOTIE',
  'Ministry of Environment': 'ME',
  'Ministry of Oceans and Fisheries': 'MOF',
  'Ministry of Justice': 'MOJ',
  'Ministry of Health and Welfare': 'MOHW',
  'Ministry of Science and ICT': 'MSIT',
  'Ministry of Food and Drug Safety': 'MFDS',
  'Ministry of Foreign Affairs': 'MOFA',
  'Ministry of Education': 'MOE',
  'Ministry of Employment and Labor': 'MOEL',
  'National Tax Service': 'NTS',
  'Financial Services Commission': 'FSC',
  'Ministry of Economy and Finance': 'MOEF',
  'Ministry of Climate, Energy and Environment': 'MCEE',
  'Ministry of Land, Infrastructure and Transport': 'MOLIT',
  'Ministry of Gender Equality and Family': 'MOGEF',
  'Personal Information Protection Commission': 'PIPC',
  'Korea Communications Commission': 'KCC',
  'Fair Trade Commission': 'FTC',
  'Nuclear Safety and Security Commission': 'NSSC',
  'Korea Disease Control and Prevention Agency': 'KDCA',
  'Korea Anti-Doping Agency': 'KADA',
  'Korean Agency for Technology and Standards': 'KATS',
  'Korean Intellectual Property Office': 'KIPO',
  'Korea Customs Service': 'KCS',
  'Bank of Korea': 'BOK',
  'Ministry of the Interior and Safety': 'MOIS',
  'Ministry of National Defense': 'MND',
  'Ministry of Agriculture, Food and Rural Affairs': 'MAFRA',
  'Ministry of Culture, Sports and Tourism': 'MCST',
};

export interface Ministry {
  /** Canonical English name (the bucket key). */
  en: string;
  /** Compact display code. */
  short: string;
}

/** Normalize a raw agency string to a canonical ministry. Compound entries
 *  ("금융위원회 / 금융감독원") collapse to their lead agency; the lead is
 *  paren-stripped and mapped to English via AGENCY_EN_MAP / AGENCY_EXTRA.
 *  Empty raw → null (skip). */
export function ministryOf(raw: string): Ministry | null {
  if (!raw) return null;
  const lead = stripParen(raw.split('/')[0]);
  if (!lead) return null;
  const en = AGENCY_EN_MAP[lead] ?? AGENCY_EXTRA[lead] ?? lead;
  return { en, short: MINISTRY_SHORT[en] ?? en };
}

// ── Domains (echoCategory) ──────────────────────────────────

/** Bilingual labels for the 14 echo categories used as the flow's final column. */
export const DOMAIN_LABELS: Record<string, { en: string; ko: string }> = {
  finance: { en: 'Finance', ko: '금융' },
  ai: { en: 'AI', ko: 'AI' },
  'digital-id': { en: 'Digital ID', ko: '디지털 ID' },
  esg: { en: 'ESG', ko: 'ESG' },
  immigration: { en: 'Immigration', ko: '이민' },
  tax: { en: 'Tax', ko: '조세' },
  climate: { en: 'Climate', ko: '기후' },
  trade: { en: 'Trade', ko: '무역' },
  health: { en: 'Health', ko: '보건' },
  labor: { en: 'Labor', ko: '노동' },
  rights: { en: 'Rights', ko: '인권' },
  security: { en: 'Security', ko: '안보' },
  education: { en: 'Education', ko: '교육' },
  environment: { en: 'Environment', ko: '환경' },
  other: { en: 'Other', ko: '기타' },
};

export function domainLabel(category: string, isEnglish: boolean): string {
  const d = DOMAIN_LABELS[category] ?? DOMAIN_LABELS.other;
  return isEnglish ? d.en : d.ko;
}
