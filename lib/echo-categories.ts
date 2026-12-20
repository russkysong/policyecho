/**
 * Light-weight shared constants and helpers that must NOT drag the full
 * `pattern-enrichment` graph into a bundle. `pattern-enrichment.ts` re-exports
 * these so existing (heavy) consumers keep their import path; the slim list/search
 * pages import them from here to stay off the enrichment module.
 */

import sourceArchives from '@/data/source-archives.json';
import sourceArchiveMatch from '@/data/source-archive-match.json';

const archiveMap = sourceArchives as Record<string, string>;
/**
 * Only non-exact entries. An empty `{}` (current default after 2026-07-27 remaps)
 * means every archived link is an **exact** URL capture — mark a row `"adjacent"`
 * only for intentional topic-fallback snapshots (see docs/SOURCES.md).
 */
const archiveMatchMap = sourceArchiveMatch as Record<string, 'adjacent'>;

export type ArchiveMatch = 'exact' | 'adjacent';

/**
 * Collapse www / trailing slash / path case so Polar-Code.aspx and polar-code.aspx
 * hit the same archive row. Does not invent cross-topic fallbacks.
 * law.go.kr paths are multi-decoded so %EC%… and 한글 paths align.
 */
function archiveLookupKey(url: string): string {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./i, '').toLowerCase();
    let path = u.pathname;
    for (let i = 0; i < 3; i++) {
      try {
        const d = decodeURIComponent(path);
        if (d === path) break;
        path = d;
      } catch {
        break;
      }
    }
    path = (path.replace(/\/+$/, '') || '/').toLowerCase();
    // law.go.kr: /법령/X and /LSW/... stay distinct; only normalize encoding
    return `${host}${path}${u.search}`.toLowerCase();
  } catch {
    return url.toLowerCase();
  }
}

/** exact map key → snapshot; plus normalized index for equivalent live URLs */
const archiveByNorm = new Map<string, { key: string; snapshot: string }>();
for (const [key, snapshot] of Object.entries(archiveMap)) {
  if (!snapshot) continue;
  const n = archiveLookupKey(key);
  if (!archiveByNorm.has(n)) archiveByNorm.set(n, { key, snapshot });
}

function parseWaybackLive(url: string): string | null {
  const m = url.match(/web\.archive\.org\/web\/\d+(?:id_|if_)?\/(https?:\/\/\S+)/i);
  return m ? m[1].replace(/[)\]>,.]+$/, '') : null;
}

function resolveArchive(url: string): { key: string; snapshot: string } | undefined {
  // Source URL is itself a Wayback snapshot (already archived primary)
  if (/web\.archive\.org\/web\/\d+/i.test(url)) {
    return { key: url, snapshot: url.replace(/^http:/, 'https:') };
  }
  const direct = archiveMap[url];
  if (direct) return { key: url, snapshot: direct };
  const norm = archiveByNorm.get(archiveLookupKey(url));
  if (norm) return norm;
  // If live was stored only under its archive.org wrapper as key
  return undefined;
}

/**
 * A *verified* Wayback Machine snapshot for a source URL, or undefined when the
 * Internet Archive has no capture. Populated by `npm run backfill-archives`.
 * We never fabricate a snapshot URL — an "archived" link is only shown when a
 * real capture exists, so it can't lead to a dead "save this page?" prompt.
 *
 * Lookup is broader than a string key: www / slash / path-case variants match.
 */
export function archivedSnapshot(url: string): string | undefined {
  return resolveArchive(url)?.snapshot;
}

/**
 * How the archived snapshot relates to the live URL.
 * - `exact` — Wayback captured this URL (or an equivalent host/encoding variant);
 *   also the default when `source-archive-match.json` is empty / omits the key
 * - `adjacent` — no usable exact capture; fallback is a related topic page
 *   (only when explicitly marked in `source-archive-match.json`)
 * - `undefined` — no archive recorded
 */
export function archiveMatchQuality(url: string): ArchiveMatch | undefined {
  const hit = resolveArchive(url);
  if (!hit) return undefined;
  // Adjacent is keyed on the map row we resolved to (or the live URL if listed).
  if (archiveMatchMap[url] === 'adjacent' || archiveMatchMap[hit.key] === 'adjacent') {
    return 'adjacent';
  }
  return 'exact';
}

/** Simple category labels — no per-category colors, just text */
export const ECHO_CATEGORIES = [
  { id: 'finance', labelEn: 'Finance', labelKo: '금융' },
  { id: 'ai', labelEn: 'AI & Digital', labelKo: 'AI·디지털' },
  { id: 'esg', labelEn: 'ESG & Disclosure', labelKo: 'ESG·공시' },
  { id: 'climate', labelEn: 'Climate', labelKo: '기후' },
  { id: 'digital-id', labelEn: 'Digital ID / DPI', labelKo: '디지털 신원·DPI' },
  { id: 'immigration', labelEn: 'Immigration', labelKo: '이민·난민' },
  { id: 'tax', labelEn: 'Tax', labelKo: '조세' },
  { id: 'trade', labelEn: 'Trade & Supply Chain', labelKo: '무역·공급망' },
  { id: 'health', labelEn: 'Health & Bio', labelKo: '보건·생명' },
  { id: 'labor', labelEn: 'Labor & Work', labelKo: '노동' },
  { id: 'rights', labelEn: 'Rights & Anti-corruption', labelKo: '인권·반부패' },
  { id: 'security', labelEn: 'Security & Arms', labelKo: '안보·군축' },
  { id: 'education', labelEn: 'Education', labelKo: '교육' },
  { id: 'environment', labelEn: 'Environment', labelKo: '환경' },
  { id: 'other', labelEn: 'Other', labelKo: '기타' },
] as const;

export function echoCategoryLabel(id: string, isEnglish: boolean): string {
  const category = ECHO_CATEGORIES.find(c => c.id === id);
  return category ? (isEnglish ? category.labelEn : category.labelKo) : id;
}
