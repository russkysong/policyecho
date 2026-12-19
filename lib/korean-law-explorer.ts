/**
 * Korean Law Explorer — Extracts Korean law references from echo patterns
 * and generates law.go.kr links for each referenced law.
 *
 * Replaces the old MoLEG Assembly Monitor (legislative notices) with
 * a tool that shows enacted Korean laws that echo global norms.
 *
 * MCP Integration: If a korean-law-mcp server is available, it can
 * provide richer data (full law text, articles, enforcement dates).
 * Fallback: law.go.kr search links (always available, no API key needed).
 */

// ── Types ─────────────────────────────────────────────────────

export interface KoreanLawRef {
  /** Law name in Korean (e.g. "인공지능 기본법") */
  name: string;
  /** Clean name without brackets (e.g. "인공지능 기본법" from 「인공지능 기본법」) */
  cleanName: string;
  /** law.go.kr search URL (fallback) */
  searchUrl: string;
  /** Stable statute URL: preferred `lsId` deep-link, else `/법령/{name}` permalink */
  lawInfoUrl: string;
  /** Whether this is an enacted law or a bill/proposal */
  status: 'enacted' | 'bill' | 'amendment' | 'guideline' | 'discussion';
  /** Pattern IDs that reference this law */
  referencedBy: string[];
}

export interface PatternLawMapping {
  patternId: string;
  topic: string;
  echoCategory: string;
  confidence: number;
  koreanAgency: string[];
  echoText: string;
  laws: KoreanLawRef[];
  /** Search terms for law.go.kr */
  searchTerms: string[];
  /** English and Korean keywords used only to match explorer searches */
  keywords?: string[];
}

// ── Law Name Extraction ────────────────────────────────────────

/** Extract Korean law names from text using bracket pattern 「...법/령/규칙/규정」 */
const LAW_NAME_REGEX = /「([^」]+(?:법률안|법률|법|령|규칙|규정|약법|기본법|특별법|개정))」/g;

/** Detect law-like names even without brackets */
const LOOSE_LAW_REGEX = /(?:[가-힣]{2,}(?:법률안|법률|기본법|특별법|개정법|약법|법|령|규칙|규정))/g;

/** Extract law references from echo text and Korean text */
export function extractLawRefs(text: string): string[] {
  const laws = new Set<string>();

  // Bracketed law names: 「인공지능 기본법」
  let match: RegExpExecArray | null;
  LAW_NAME_REGEX.lastIndex = 0;
  while ((match = LAW_NAME_REGEX.exec(text)) !== null) {
    laws.add(match[1].trim());
  }

  // Unbracketed law names: 인공지능 기본법
  LOOSE_LAW_REGEX.lastIndex = 0;
  while ((match = LOOSE_LAW_REGEX.exec(text)) !== null) {
    let name = match[0].trim();
    // Clean up prefixes like "년 " or "및 "
    name = name.replace(/^(?:\d+년\s*|및\s*)/, '');
    if (name.length >= 3) laws.add(name);
  }

  return [...new Set([...laws].map(canonicalLawName))];
}

/**
 * Known stable `lsId` deep-links curated from the corpus (see docs/SOURCES.md).
 * Prefer these over search-query URLs — `lsId` survives title renames better than
 * fabricated `lsiSeq` values, and better than empty search hubs.
 * Keys are normalized (spaces stripped) Korean short titles + common aliases.
 */
const KNOWN_LS_IDS: Record<string, string> = {
  '인공지능기본법': '014820',
  '인공지능발전과신뢰기반조성등에관한기본법': '014820',
  '인공지능기본법시행령': '015032',
  '감염병의예방및관리에관한법률': '001792',
  '감염병예방법': '001792',
  '성폭력범죄의처벌등에관한특례법': '011187',
  '검찰청법': '001286',
  '자동차관리법': '001747',
  '정보통신망이용촉진및정보보호등에관한법률': '000030',
  '정보통신망법': '000030',
  '해양환경관리법': '001643',
};

/** Resolve only statute IDs already identified in the curated corpus. */
export function knownLawNameForId(lsId: string): string | undefined {
  return Object.entries(KNOWN_LS_IDS).find(([, id]) => id === lsId)?.[0];
}

/** Resolve curated short titles to the first recorded name for the same statute. */
export function canonicalLawName(name: string): string {
  const id = KNOWN_LS_IDS[normalizeLawNameKey(name)];
  return (id && knownLawNameForId(id)) || name;
}

/** Normalize Korean law names for alias lookup (strip brackets/spaces/middle dots). */
export function normalizeLawNameKey(name: string): string {
  return name
    .replace(/[「」『』\[\]()（）]/g, '')
    .replace(/[·・\s]/g, '')
    .trim()
    .toLowerCase();
}

/** Build law.go.kr search URL (fallback when no stable id/permalink). */
export function lawGoKrSearchUrl(query: string): string {
  const encoded = encodeURIComponent(query);
  return `https://www.law.go.kr/lsInfoP.do?lsiSeq=&searchMode=${encoded}&jiUri=&lsiNm=${encoded}&joNo=&joBrNo=&searchKeyword=${encoded}`;
}

/** Build law.go.kr lsId deep-link (stable statute id). */
export function lawGoKrLsIdUrl(lsId: string): string {
  const id = lsId.replace(/\D/g, '');
  return `https://www.law.go.kr/lsInfoP.do?lsId=${id}`;
}

/** Build law.go.kr name-path permalink (https://www.law.go.kr/법령/{name}). */
export function lawGoKrPermalinkUrl(lawName: string, kind: '법령' | '조약' | '자치법규' | '행정규칙' = '법령'): string {
  const clean = lawName.replace(/^[「」]+|[「」]+$/g, '').trim();
  return `https://www.law.go.kr/${kind}/` + encodeURIComponent(clean);
}

/**
 * @deprecated Prefer {@link lawGoKrLsIdUrl} — historic helper used numeric `lsiSeq`,
 * which agents often fabricate. Kept for call-site compatibility.
 */
export function lawGoKrInfoUrl(lawId: string): string {
  // If it looks like an lsId (leading zeros / 5–6 digits), use lsId form.
  if (/^0\d{4,5}$|^\d{5,6}$/.test(lawId) && !/^\d{7,}$/.test(lawId)) {
    return lawGoKrLsIdUrl(lawId);
  }
  return `https://www.law.go.kr/lsInfoP.do?lsiSeq=${lawId}`;
}

/** Resolve the most stable law.go.kr URL for a Korean statute name. */
export function stableLawGoKrUrl(lawName: string): string {
  const clean = lawName.replace(/^[「」]+|[「」]+$/g, '').trim();
  const key = normalizeLawNameKey(clean);
  const lsId = KNOWN_LS_IDS[key];
  if (lsId) return lawGoKrLsIdUrl(lsId);
  // Name-path permalink is the verified durable shape used by fix-app-law-urls.mjs
  return lawGoKrPermalinkUrl(clean);
}

// ── Pattern → Law Mapping (precomputed, fetched at runtime) ─────
// The mapping logic is build-deterministic; it runs once in
// `scripts/data/export-patterns-json.ts` (via `korean-law-explorer-build.ts`) and is
// serialized to `public/law-mappings.json`, fetched at runtime by
// `useLawMappings()` — keeping both `enrichedPatterns` and the mapping payload
// out of the /laws first-load bundle.

export interface LawStats {
  totalLaws: number;
  patternsWithLaws: number;
  totalPatterns: number;
  coveragePct: number;
  statusCounts: {
    enacted: number;
    amendment: number;
    bill: number;
    guideline: number;
    discussion: number;
  };
}

export interface LawMappingsData {
  mappings: PatternLawMapping[];
  uniqueLaws: KoreanLawRef[];
  stats: LawStats;
}

// ── Search ─────────────────────────────────────────────────────

/** True when a pattern's topic, cited law names or search terms contain the query. */
export function mappingMatchesQuery(mapping: PatternLawMapping, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    mapping.topic.toLowerCase().includes(q) ||
    mapping.laws.some(l => l.cleanName.toLowerCase().includes(q)) ||
    mapping.searchTerms.some(t => t.toLowerCase().includes(q)) ||
    (mapping.keywords ?? []).some(k => k.toLowerCase().includes(q))
  );
}

/**
 * Laws whose Korean name contains the query, or that are cited by a pattern
 * matching it. Law names are Korean only, so an English query ("artificial
 * intelligence") finds laws through the patterns that cite them.
 */
export function filterLawsByQuery(
  laws: KoreanLawRef[],
  mappings: PatternLawMapping[],
  query: string,
): KoreanLawRef[] {
  const q = query.trim().toLowerCase();
  if (!q) return laws;
  const matchingPatternIds = new Set(
    mappings.filter(m => mappingMatchesQuery(m, q)).map(m => m.patternId),
  );
  return laws.filter(l =>
    l.cleanName.toLowerCase().includes(q) ||
    l.name.toLowerCase().includes(q) ||
    l.referencedBy.some(pid => matchingPatternIds.has(pid)),
  );
}

// ── MCP Integration Notes ──────────────────────────────────────

/**
 * MCP Server Integration (korean-law-mcp):
 *
 * If you have the korean-law-mcp server running, you can call its tools
 * to get richer data for each law reference:
 *
 * 1. Search for a law by name → get law ID, full title, enforcement date
 * 2. Get law articles/content by law ID → see specific provisions
 * 3. Get amendment history → track how the law changed over time
 *
 * To integrate:
 * - Install the MCP server: npm install /path/to/korean-law-mcp
 * - Add to your .env.local: KOREAN_LAW_MCP_URL=http://localhost:3001
 * - Call the MCP tools from server-side API routes
 *
 * For now, the explorer prefers curated `lsId` deep-links and `/법령/{name}`
 * permalinks via `stableLawGoKrUrl()`, with search links as the last resort.
 */
