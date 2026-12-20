import { createElement } from 'react';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import PatternDetailClient from '@/app/pattern/[id]/PatternDetailClient';
import { buildHomeData } from '@/lib/home-data';
import { LocaleProvider } from '@/lib/locale-context';
import { enrichedPatterns, getEnrichedPattern } from '@/lib/pattern-enrichment';
import { passageReference, passageStatus, sideTextStatus, TEXT_STATUS_LABEL } from '@/lib/text-status';

describe('summary and quotation labels', () => {
  it('treats only provisions that open with their own number as quotations', () => {
    expect(passageStatus('제31조(인공지능 투명성 확보 의무) ① 인공지능사업자는 …')).toBe('quotation');
    expect(passageStatus('② 인공지능사업자는 …')).toBe('quotation');
    expect(passageStatus('Article 192 General obligation States have the obligation …')).toBe('quotation');
    expect(passageStatus('「인공지능 기본법」 및 시행령: 생성형 AI 산출물 라벨링·고지 의무')).toBe('recorded');
    expect(passageStatus('Central banks worldwide are researching and piloting …')).toBe('recorded');
    expect(passageStatus('2024 saw three pilots')).toBe('recorded');
  });

  it('calls a side text a quotation only when a quoted provision contains it', () => {
    const provision = { text: '제1조(목적) 이 법은 문화산업의 지원에 필요한 사항을 정한다.' };
    expect(sideTextStatus('이 법은 문화산업의 지원에 필요한 사항을 정한다.', [provision])).toBe('quotation');
    expect(sideTextStatus('문화산업을 지원하는 법이다.', [provision])).toBe('summary');
    expect(sideTextStatus('같은 문장', [{ text: '같은 문장' }])).toBe('summary');
    expect(sideTextStatus('', [provision])).toBe('summary');
  });

  it('never presents a stored side text as a quotation without a provision behind it', () => {
    for (const p of enrichedPatterns) {
      const sides = [
        [p.echoData?.original.text ?? p.globalText, p.quoteBank?.global],
        [p.echoData?.echo.text ?? p.koreanText, p.quoteBank?.korean],
      ] as const;
      for (const [text, passages] of sides) {
        if (sideTextStatus(text, passages) === 'quotation') {
          expect(passages?.some((q) => passageStatus(q.text) === 'quotation'), p.id).toBe(true);
        }
      }
    }
  });

  it('labels both sides of a pattern page', () => {
    for (const id of ['cbdc-1', 'ai-1']) {
      const pattern = getEnrichedPattern(id)!;
      const { container, unmount } = render(createElement(LocaleProvider, null, createElement(PatternDetailClient, { id, pattern })));
      const labels = [...container.querySelectorAll('#texts [data-text-status="summary"]')];
      expect(labels.map((l) => l.textContent)).toEqual([TEXT_STATUS_LABEL.summary.en, TEXT_STATUS_LABEL.summary.en]);
      unmount();
    }
  });

  it('opens Home with two quotations, and every later record is a summary', () => {
    const { opening, records } = buildHomeData();
    expect(opening.left.text).toBe('States have the obligation to protect and preserve the marine environment.');
    expect(opening.right.text).toContain('국제협약의 효력을 우선한다');
    for (const r of records) expect([r.left.status, r.right.status], r.id).toEqual(['summary', 'summary']);
  });

  it('keeps working notes out of references', () => {
    const url = 'https://www.law.go.kr/LSW/lsInfoR.do?lsiSeq=1';
    expect(passageReference('Current CustomsAct complete 제255조의2(수출입', '제255조의2(공인) ① 관세청장은', url)).toBe('제255조의2(공인), law.go.kr');
    expect(passageReference('항공안전법 제6조 제1항', '제6조(수립) ①', url)).toBe('항공안전법 제6조 제1항');
  });
});
