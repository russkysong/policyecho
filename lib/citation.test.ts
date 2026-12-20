import { describe, expect, it } from 'vitest';
import { patternCitation, siteCitation, SITE_URL } from '@/lib/citation';

describe('citations', () => {
  const when = new Date(2026, 11, 21, 23, 30);

  it('gives the same accessed date in both forms', () => {
    const c = patternCitation({ id: 'cbdc-1', title: 'BIS CBDC {x}', dateText: '2020–2025' }, when);
    expect(c.prose).toBe(`PolicyEcho. “BIS CBDC x”. Pattern cbdc-1. ${SITE_URL}/pattern/cbdc-1 (accessed 21 Dec 2026).`);
    expect(c.bibtex).toContain('title        = {BIS CBDC x}');
    expect(c.bibtex).toContain('year         = {2020}');
    expect(c.bibtex).toContain('accessed 2026-12-21');
  });

  it('cites the live address of the site', () => {
    const c = siteCitation(when);
    expect(c.prose).toContain(`${SITE_URL}/`);
    expect(c.bibtex).toContain(`\\url{${SITE_URL}/}`);
    expect(SITE_URL).toBe('https://policyecho.russkysong.com');
  });
});
