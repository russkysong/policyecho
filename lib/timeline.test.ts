import { describe, expect, it } from 'vitest';
import patternTemporal from '@/data/pattern-temporal.json';
import { buildHomeData } from '@/lib/home-data';
import { enrichedPatterns } from '@/lib/pattern-enrichment';
import { sortDated, splitByDates, summariseGaps, timeAxis, type Years } from '@/lib/timeline';

const YEARS = patternTemporal as Record<string, Years>;

describe('timeline of dated patterns', () => {
  const { dated, undated } = splitByDates(enrichedPatterns, (p) => YEARS[p.id]);

  it('counts every pattern once, drawn or listed as missing a year', () => {
    expect(dated.length + undated.length).toBe(enrichedPatterns.length);
    expect(undated.every((u) => !u.globalYear || !u.koreanYear)).toBe(true);
  });

  it('reports the figures the record supports', () => {
    expect(summariseGaps(dated)).toEqual({ total: 405, globalFirst: 368, sameYear: 31, koreaFirst: 6, median: 7 });
    expect(undated.length).toBe(167);
    expect(buildHomeData().gaps).toEqual(summariseGaps(dated));
  });

  it('draws the same years the pattern pages state', () => {
    for (const { pattern, globalYear, koreanYear, gap } of dated) {
      const onPage = pattern.echoTimeline;
      expect([onPage?.global?.year, onPage?.korean?.year, onPage?.lagYears], pattern.id).toEqual([globalYear, koreanYear, gap]);
    }
  });

  it('keeps every line inside the axis', () => {
    const axis = timeAxis(dated);
    for (const r of dated) for (const y of [r.globalYear, r.koreanYear]) {
      expect(axis.at(y)).toBeGreaterThanOrEqual(0);
      expect(axis.at(y)).toBeLessThanOrEqual(100);
    }
    expect(axis.ticks.length).toBeLessThanOrEqual(10);
    expect(timeAxis([{ globalYear: 2024, koreanYear: 2024 }])).toMatchObject({ from: 2020, to: 2040 });
  });

  it('never treats one known year as a pair', () => {
    const one = splitByDates([{ id: 'a' }, { id: 'b' }], (p) => (p.id === 'a' ? { koreanYear: 2026 } : undefined));
    expect(one.dated).toEqual([]);
    expect(one.undated).toHaveLength(2);
  });

  it('sorts and takes the median of an even count', () => {
    const rows = splitByDates([{ id: 'a' }, { id: 'b' }], (p) => ({ globalYear: p.id === 'a' ? 2000 : 2010, koreanYear: 2013 })).dated;
    expect(sortDated(rows, 'newest').map((r) => r.pattern.id)).toEqual(['b', 'a']);
    expect(sortDated(rows, 'longest').map((r) => r.pattern.id)).toEqual(['a', 'b']);
    expect(summariseGaps(rows).median).toBe(8);
    expect(summariseGaps([]).median).toBeNull();
  });
});
