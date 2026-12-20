import { describe, expect, it } from 'vitest';
import { predictedPatterns } from '@/app/lib/predictedPatterns';
import { FORECAST_REVIEW, passedForecasts } from '@/lib/forecast-review';
import { buildHomeData } from '@/lib/home-data';

describe('forecast review', () => {
  it('covers every forecast and names no other', () => {
    expect(Object.keys(FORECAST_REVIEW).sort()).toEqual(predictedPatterns.map((p) => p.id).sort());
  });

  it('hides a forecast nobody has reviewed', () => {
    expect(passedForecasts([{ id: 'pred-new' }, { id: 'pred-cbam' }])).toEqual([{ id: 'pred-cbam' }]);
  });

  it('puts only passed forecasts on Home', () => {
    const shown = buildHomeData().forecasts;
    expect(shown.length).toBe(7);
    for (const f of shown) expect(FORECAST_REVIEW[f.id], f.id).toBe('passed');
  });
});
