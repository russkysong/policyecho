export interface Years {
  globalYear?: number;
  koreanYear?: number;
}

export type Dated<T> = { pattern: T; globalYear: number; koreanYear: number; gap: number };
export type Undated<T> = { pattern: T } & Years;

/** Both years recorded, or not. A single known year is never stretched into a pair. */
export function splitByDates<T extends { id: string }>(patterns: T[], yearsOf: (p: T) => Years | undefined) {
  const dated: Dated<T>[] = [];
  const undated: Undated<T>[] = [];
  for (const pattern of patterns) {
    const { globalYear, koreanYear } = yearsOf(pattern) ?? {};
    if (globalYear && koreanYear) dated.push({ pattern, globalYear, koreanYear, gap: koreanYear - globalYear });
    else undated.push({ pattern, globalYear, koreanYear });
  }
  return { dated, undated };
}

export function summariseGaps(rows: { gap: number }[]) {
  const gaps = rows.map((r) => r.gap).sort((a, b) => a - b);
  const mid = gaps.length / 2;
  return {
    total: gaps.length,
    globalFirst: gaps.filter((g) => g > 0).length,
    sameYear: gaps.filter((g) => g === 0).length,
    koreaFirst: gaps.filter((g) => g < 0).length,
    median: gaps.length === 0 ? null : Number.isInteger(mid) ? (gaps[mid - 1] + gaps[mid]) / 2 : gaps[Math.floor(mid)],
  };
}

/** Whole decades around every year shown, so no line is cut off at the edge. */
export function timeAxis(rows: { globalYear: number; koreanYear: number }[]) {
  const years = rows.flatMap((r) => [r.globalYear, r.koreanYear]);
  const from = years.length ? Math.floor(Math.min(...years) / 10) * 10 : 2000;
  const to = Math.max(from + 20, years.length ? Math.ceil((Math.max(...years) + 1) / 10) * 10 : 0);
  const step = to - from > 90 ? 20 : 10;
  const ticks: number[] = [];
  for (let y = from; y <= to; y += step) ticks.push(y);
  return { from, to, ticks, at: (year: number) => ((year - from) / (to - from)) * 100 };
}

export type TimelineSort = 'newest' | 'oldest' | 'longest' | 'shortest';

export function sortDated<T extends { id: string }>(rows: Dated<T>[], sort: TimelineSort): Dated<T>[] {
  const by: Record<TimelineSort, (a: Dated<T>, b: Dated<T>) => number> = {
    newest: (a, b) => b.globalYear - a.globalYear || b.koreanYear - a.koreanYear,
    oldest: (a, b) => a.globalYear - b.globalYear || a.koreanYear - b.koreanYear,
    longest: (a, b) => b.gap - a.gap || a.globalYear - b.globalYear,
    shortest: (a, b) => a.gap - b.gap || b.globalYear - a.globalYear,
  };
  return [...rows].sort((a, b) => by[sort](a, b) || a.pattern.id.localeCompare(b.pattern.id));
}
