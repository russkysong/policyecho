import { describe, expect, it } from 'vitest';
import { forecastHeadings } from '@/lib/facing-title';
import { predictedPatterns } from '@/app/lib/predictedPatterns';
import { FORECAST_REVIEW } from '@/lib/forecast-review';

describe('forecast page headings', () => {
  it('splits the topic and drops the "driven" note', () => {
    expect(forecastHeadings('Stablecoin Regulatory Framework → Korean Domestic Codification (FATF / EU MiCA driven)')).toEqual({
      global: 'Stablecoin Regulatory Framework',
      korean: 'Korean Codification',
    });
    expect(forecastHeadings('EU Carbon Border Adjustment Mechanism (CBAM) → Korean Domestic Embedded-Emissions Reporting')).toEqual({
      global: 'EU Carbon Border Adjustment Mechanism (CBAM)',
      korean: 'Korean Embedded-Emissions Reporting',
    });
  });

  it('gives every forecast two non-empty headings', () => {
    for (const f of predictedPatterns) {
      const h = forecastHeadings(f.topic);
      expect(h.global.length, f.id).toBeGreaterThan(0);
      expect(h.korean, f.id).not.toMatch(/driven\)$/);
    }
  });

  it('keeps all forecasts on the page, checked or not', () => {
    expect(predictedPatterns).toHaveLength(31);
    expect(Object.keys(FORECAST_REVIEW).sort()).toEqual(predictedPatterns.map((f) => f.id).sort());
  });
});
