'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useLocale } from '@/lib/locale-context';
import { enrichedPatterns, type EnrichedPattern } from '@/lib/pattern-enrichment';
import { originFamily, ministryOf } from '@/lib/provenance-taxonomy';
import type { ConfidenceTier } from '@/lib/confidence-tier';
import { TIER_COLOR } from '@/components/TierBadge';

interface Cell {
  count: number;
  tierCounts: Record<string, number>;
  patterns: EnrichedPattern[];
}

function dominantTier(tc: Record<string, number>): ConfidenceTier {
  let best: ConfidenceTier = 'D';
  let n = -1;
  for (const t of ['A', 'B', 'C', 'D'] as ConfidenceTier[]) if ((tc[t] ?? 0) > n) { best = t; n = tc[t] ?? 0; }
  return best;
}

function buildMatrix() {
  // family → ministryShort → Cell
  const grid = new Map<string, Map<string, Cell>>();
  const rowTot = new Map<string, number>();
  const colTot = new Map<string, number>();
  const colName = new Map<string, string>(); // short → full en
  let included = 0;

  const cell = (fam: string, min: string): Cell => {
    let row = grid.get(fam);
    if (!row) { row = new Map(); grid.set(fam, row); }
    let c = row.get(min);
    if (!c) { c = { count: 0, tierCounts: {}, patterns: [] }; row.set(min, c); }
    return c;
  };

  for (const p of enrichedPatterns) {
    const originRaw = p.echoOrigin[0];
    const agencyRaw = p.koreanAgency[0];
    if (!originRaw || !agencyRaw) continue;
    const min = ministryOf(agencyRaw);
    if (!min) continue;
    const fam = originFamily(originRaw);
    const c = cell(fam, min.short);
    c.count += 1;
    c.tierCounts[p.confidenceTier] = (c.tierCounts[p.confidenceTier] ?? 0) + 1;
    c.patterns.push(p);
    rowTot.set(fam, (rowTot.get(fam) ?? 0) + 1);
    colTot.set(min.short, (colTot.get(min.short) ?? 0) + 1);
    colName.set(min.short, min.en);
    included += 1;
  }

  // Cap columns to top 14 by volume; fold the rest into "Other".
  const topCols = [...colTot.entries()].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k]) => k);
  const keepCols = new Set(topCols);
  if (keepCols.size < colTot.size) {
    for (const [, row] of grid) {
      let otherCount = 0;
      const otherTiers: Record<string, number> = {};
      const otherPatterns: EnrichedPattern[] = [];
      for (const [min, c] of [...row]) {
        if (!keepCols.has(min)) {
          otherCount += c.count;
          for (const [t, n] of Object.entries(c.tierCounts)) otherTiers[t] = (otherTiers[t] ?? 0) + n;
          otherPatterns.push(...c.patterns);
          row.delete(min);
        }
      }
      if (otherCount > 0) row.set('Other', { count: otherCount, tierCounts: otherTiers, patterns: otherPatterns });
    }
    colName.set('Other', 'Other ministries');
  }

  const rows = [...rowTot.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
  const cols = [...topCols];
  if (keepCols.size < colTot.size) cols.push('Other');
  const max = Math.max(1, ...[...grid.values()].flatMap((r) => [...r.values()].map((c) => c.count)));

  return { grid, rows, cols, colName, max, included, total: enrichedPatterns.length };
}

export function OriginMinistryMatrix() {
  const { isEnglish } = useLocale();
  const { grid, rows, cols, colName, max, included, total } = useMemo(() => buildMatrix(), []);
  const [sel, setSel] = useState<{ family?: string; ministry?: string } | null>(null);

  const filtered = useMemo(() => {
    if (!sel) return [] as EnrichedPattern[];
    const out: EnrichedPattern[] = [];
    for (const [fam, row] of grid) {
      if (sel.family && fam !== sel.family) continue;
      for (const [min, c] of row) {
        if (sel.ministry && min !== sel.ministry) continue;
        out.push(...c.patterns);
      }
    }
    return out;
  }, [grid, sel]);

  const pick = (family?: string, ministry?: string) => {
    const same = sel?.family === family && sel?.ministry === ministry;
    setSel(same ? null : { family, ministry });
  };

  const isColSel = (m: string) => sel && !sel.family && sel.ministry === m;
  const isRowSel = (f: string) => sel && sel.family === f && !sel.ministry;

  const originName = sel?.family ?? (isEnglish ? 'All origins' : '전체 기원');
  const ministryName = sel?.ministry ? colName.get(sel.ministry) : isEnglish ? 'All ministries' : '전체 부처';

  return (
    <div className="space-y-10">
      <div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="border-b border-ink-700">
                <th className="sticky left-0 z-10 bg-vault-base" />
                {cols.map((m) => (
                  <th key={m} scope="col" className="px-1 pb-2 align-bottom font-normal">
                    <button
                      type="button"
                      onClick={() => pick(undefined, m)}
                      title={colName.get(m)}
                      className={isColSel(m) ? 'font-semibold text-ink-100 underline underline-offset-4' : 'text-ink-500 hover:text-ink-100'}
                    >
                      {m}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((f) => {
                const row = grid.get(f);
                return (
                  <tr key={f} className="border-b border-ink-800">
                    <th scope="row" className="sticky left-0 z-10 bg-vault-base pr-3 text-left font-normal">
                      <button
                        type="button"
                        onClick={() => pick(f, undefined)}
                        className={`whitespace-nowrap ${isRowSel(f) ? 'font-semibold text-ink-100 underline underline-offset-4' : 'text-ink-300 hover:text-ink-100'}`}
                      >
                        {f}
                      </button>
                    </th>
                    {cols.map((m) => {
                      const c = row?.get(m);
                      if (!c) return <td key={m} />;
                      const active = sel && (!sel.family || sel.family === f) && (!sel.ministry || sel.ministry === m);
                      const wash = 12 + 43 * (c.count / max);
                      return (
                        <td key={m} className="p-0">
                          <button
                            type="button"
                            aria-pressed={Boolean(active)}
                            onClick={() => pick(f, m)}
                            title={`${f} → ${colName.get(m)}: ${c.count}`}
                            className={`h-9 w-full min-w-[2.75rem] text-ink-100 font-mono-num hover:outline hover:outline-1 hover:outline-ink-100 ${
                              active ? 'font-semibold outline outline-2 -outline-offset-2 outline-ink-100' : ''
                            }`}
                            style={{ background: `color-mix(in srgb, ${TIER_COLOR[dominantTier(c.tierCounts)]} ${wash}%, transparent)` }}
                          >
                            {c.count}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-500">
          <span>{isEnglish ? 'Most common evidence tier in the cell:' : '셀에서 가장 많은 증거 등급:'}</span>
          {(['A', 'B', 'C', 'D'] as ConfidenceTier[]).map((t) => (
            <span key={t} className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5" style={{ background: TIER_COLOR[t] }} />
              {t}
            </span>
          ))}
          <span className="sm:ml-auto">
            {isEnglish ? `${included} of ${total} patterns name both an origin and a ministry` : `${total}건 중 ${included}건에 기원과 부처가 모두 기록됨`}
          </span>
        </div>
      </div>

      <section className="doc-section">
        <h3 className="section-title">
          {sel ? `${originName} → ${ministryName}` : isEnglish ? 'No cell selected' : '선택된 셀 없음'}
        </h3>
        {sel && (
          <>
            <p className="mb-4 text-sm text-ink-500">
              {isEnglish ? `${filtered.length} ${filtered.length === 1 ? 'pattern' : 'patterns'}` : `패턴 ${filtered.length}개`}
            </p>
            <ul className="grid grid-cols-1 gap-x-10 border-t border-ink-700 md:grid-cols-2">
              {filtered.map((p) => (
                <li key={p.id} className="border-b border-ink-800 py-3">
                  <Link href={`/pattern/${p.id}`} className="text-sm font-medium leading-snug text-ink-100 hover:underline underline-offset-4">
                    {p.echoTitle || p.topic}
                  </Link>
                  <p className="mt-0.5 text-sm text-ink-500 line-clamp-2">{isEnglish ? p.globalText : p.koreanText}</p>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </div>
  );
}
