import { describe, expect, it } from 'vitest';
import { facingTitle } from '@/lib/facing-title';
import { enrichedPatterns } from '@/lib/pattern-enrichment';
import { sourceSide } from '@/lib/source-side';

describe('which page a source belongs on', () => {
  it('follows an explicit side, then a Korean address, then list order', () => {
    expect(sourceSide({ url: 'https://www.law.go.kr/x', side: 'global' }, 0, 1)).toBe('global');
    expect(sourceSide({ url: 'https://www.law.go.kr/x' }, 0, 2)).toBe('korean');
    expect(sourceSide({ url: 'https://www.who.int/x' }, 1, 2)).toBe('global');
    expect(sourceSide({ url: 'https://www.who.int/x' }, 2, 2)).toBe('korean');
    expect(sourceSide({ url: 'not a url' }, 0, 0)).toBe('global');
  });
});

describe('headings of the two pages', () => {
  it('splits the recorded title', () => {
    const base = { topic: 't', koreanAgency: ['한국은행 (Bank of Korea)'] };
    expect(facingTitle({ ...base, echoTitle: 'BIS CBDC · Digital Currency → Bank of Korea' })).toEqual({
      left: 'BIS CBDC, Digital Currency', right: 'Bank of Korea', agency: '한국은행',
    });
    expect(facingTitle({ ...base, echoTitle: 'A → B → C' })).toEqual({ left: 'A', right: 'B', agency: 'C' });
  });

  it('gives every pattern a heading on both sides', () => {
    for (const p of enrichedPatterns) {
      const { left, right } = facingTitle(p);
      expect(left && right, p.id).toBeTruthy();
    }
  });
});
