import { describe, expect, it } from 'vitest';
import { DICTIONARY_PAGES } from '@/lib/navigation';
import { DICTIONARY, countWord, corpusSize, officialPassages, passageFor, sourceKind } from '@/lib/dictionary';

describe('dictionary of borrowed words', () => {
  it('has the four agreed entries', () => {
    expect(DICTIONARY.map((w) => w.word)).toEqual(['글로벌', '인프라', '모니터링', '컨설팅']);
    expect(new Set(DICTIONARY.map((w) => w.slug)).size).toBe(4);
    expect(DICTIONARY_PAGES.map((p) => p.href)).toEqual(DICTIONARY.map((w) => `/lexicon/${w.slug}`));
    expect(DICTIONARY_PAGES.map((p) => p.label)).toEqual(DICTIONARY.map((w) => `${w.word} “${w.english}”`));
  });

  it('finds every example sentence, word for word, in an official passage of its pattern', () => {
    for (const w of DICTIONARY) {
      for (const e of w.examples) {
        const p = passageFor(e);
        expect(p, `${w.word}: ${e.excerpt}`).toBeDefined();
        const words = e.verdict === 'plain' ? w.alternatives.map((a) => a.pattern) : [w.pattern];
        expect(words.some((re) => re.test(e.excerpt)), `${w.word}: ${e.excerpt}`).toBe(true);
      }
    }
  });

  it('counts each passage once and only official ones', () => {
    const texts = officialPassages.map((p) => p.text);
    expect(new Set(texts).size).toBe(texts.length);
    const size = corpusSize();
    expect(size.law + size.agency).toBe(officialPassages.length);
    expect(size.law).toBeGreaterThan(700);
  });

  it('sorts sources by where they were published', () => {
    expect(sourceKind({ url: 'https://www.law.go.kr/법령/의료기기법', text: '제25조의4(의료기기광고 모니터링) 자율심의기구는 총리령으로 정하는 바에 따라' })).toBe('law');
    expect(sourceKind({ url: 'https://www.law.go.kr/법령/x', text: '「인공지능 기본법」 생성형 AI 표시 의무 — EU AI법 투명성 어휘를 국내 조문으로 전환.' })).toBeNull();
    expect(sourceKind({ url: 'https://www.fsc.go.kr/no010101/86209', text: '④ 글로벌 정합성 개선 의 4개 주요과제를 추진할 예정이다.' })).toBe('agency');
    expect(sourceKind({ url: 'https://www.fsc.go.kr/x', text: 'English only text' })).toBeNull();
  });

  it('keeps the figures the entries were written from', () => {
    expect(countWord(/글로벌/)).toMatchObject({ law: 5, agency: 3 });
    const intl = countWord(/국제/);
    expect(intl.law + intl.agency).toBeGreaterThan(300);
  });
});
