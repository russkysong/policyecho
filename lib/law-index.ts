/**
 * Korean laws by the official links in the record. A pattern is filed under a
 * law only when one of its Korean sources is that law's page on law.go.kr, so
 * every entry is a real statute or rule with an address that opens it. Names
 * pulled out of free text are not used: they include generic words such as
 * 대통령령 or 방법.
 */
import { enrichedPatterns } from '@/lib/pattern-enrichment';
import { knownLawNameForId, normalizeLawNameKey } from '@/lib/korean-law-explorer';

export type LawEntry = { key: string; name: string; url: string; ids: string[] };

/** Short titles used in the record for the same statute. */
const SHORT_TITLES: Record<string, string> = {
  탄소중립기본법: '기후위기대응을위한탄소중립녹색성장기본법',
  자본시장법: '자본시장과금융투자업에관한법률',
  재난안전법: '재난및안전관리기본법',
  정보통신망법: '정보통신망이용촉진및정보보호등에관한법률',
  특정금융정보법: '특정금융거래정보의보고및이용등에관한법률',
};

/** The law a law.go.kr address opens, if it names one. */
export function lawFromUrl(url: string | undefined): { kind: '법령' | '행정규칙'; name: string } | null {
  if (!url) return null;
  let u: string;
  try {
    u = decodeURIComponent(url);
  } catch {
    u = url;
  }
  const path = u.match(/law\.go\.kr\/(법령|행정규칙)\/([^/?#]+)/);
  if (path) return { kind: path[1] as '법령' | '행정규칙', name: path[2].trim() };
  const id = u.match(/law\.go\.kr\/[^?]*\?(?:[^#]*&)?lsId=(\d+)/)?.[1];
  const name = id ? knownLawNameForId(id) : undefined;
  return name ? { kind: '법령', name } : null;
}

export function lawKey(name: string): string {
  const k = normalizeLawNameKey(name);
  return SHORT_TITLES[k] ?? k;
}

export function buildLawIndex(
  patterns: { id: string; koreanSource?: string; echoSources?: { url?: string }[]; quoteBank?: { korean: { url?: string }[] } }[]
): LawEntry[] {
  const byKey = new Map<string, { names: Map<string, number>; urls: Map<string, string>; ids: Set<string> }>();
  for (const p of patterns) {
    const urls = [p.koreanSource, ...(p.echoSources ?? []).map((s) => s.url), ...(p.quoteBank?.korean ?? []).map((q) => q.url)];
    for (const url of urls) {
      const law = lawFromUrl(url);
      if (!law) continue;
      const key = lawKey(law.name);
      const entry = byKey.get(key) ?? { names: new Map(), urls: new Map(), ids: new Set() };
      entry.names.set(law.name, (entry.names.get(law.name) ?? 0) + 1);
      if (url && !entry.urls.has(law.name)) entry.urls.set(law.name, url);
      entry.ids.add(p.id);
      byKey.set(key, entry);
    }
  }
  return [...byKey.entries()]
    .map(([key, e]) => {
      // The full title, spaced as law.go.kr prints it when the record has that form.
      const full = [...e.names.keys()].filter((n) => normalizeLawNameKey(n) === key);
      const pool = full.length ? full : [...e.names.keys()];
      const name = pool.sort((a, b) => (b.split(' ').length - a.split(' ').length) || (e.names.get(b)! - e.names.get(a)!))[0];
      return { key, name, url: e.urls.get(name)!, ids: [...e.ids].sort() };
    })
    .sort((a, b) => b.ids.length - a.ids.length || a.name.localeCompare(b.name, 'ko'));
}

export function lawIndex(): LawEntry[] {
  return buildLawIndex(enrichedPatterns as unknown as Parameters<typeof buildLawIndex>[0]);
}
