import { describe, expect, it } from 'vitest';
import { countLabel } from '@/lib/count-label';

describe('countLabel', () => {
  it('uses the singular only for one', () => {
    expect(countLabel(0, 'result')).toBe('0 results');
    expect(countLabel(1, 'result')).toBe('1 result');
    expect(countLabel(2, 'result')).toBe('2 results');
    expect(countLabel(1200, 'pattern')).toBe('1,200 patterns');
  });
});
