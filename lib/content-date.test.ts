import { describe, expect, it } from 'vitest';
import recorded from '@/data/content-date.json';
import { contentDigest, resolveContentDate } from '@/lib/content-date';
import { enrichedPatterns } from '@/lib/pattern-enrichment';

describe('sitemap content date', () => {
  it('keeps the date while the content is unchanged', () => {
    const old = { digest: 'a', date: '2026-01-02' };
    expect(resolveContentDate(old, 'a', '2027-05-06')).toEqual(old);
    expect(resolveContentDate(old, 'b', '2027-05-06')).toEqual({ digest: 'b', date: '2027-05-06' });
  });

  it('notices a changed text', () => {
    const [first, ...rest] = enrichedPatterns;
    expect(contentDigest([{ ...first, topic: `${first.topic}.` }, ...rest])).not.toBe(contentDigest(enrichedPatterns));
  });

  it('is recorded for the current patterns', () => {
    expect(recorded.digest, 'Pattern content changed: run "npm run export-patterns" and commit data/content-date.json and public/').toBe(
      contentDigest(enrichedPatterns),
    );
  });
});
