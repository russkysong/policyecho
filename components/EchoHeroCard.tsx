'use client';

import Link from 'next/link';
import { useLocale } from '@/lib/locale-context';
import { archivedSnapshot, archiveMatchQuality, echoCategoryLabel } from '@/lib/echo-categories';
import type { EnrichedPattern, EchoSource } from '@/lib/pattern-enrichment';
import { EVIDENCE_LABELS } from '@/lib/confidence-tier';
import TierBadge from '@/components/TierBadge';
import { highlightPaired } from '@/lib/highlight-paired';

function hostLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url.slice(0, 32);
  }
}

/* Short, plain-language values for each evidence dimension (the full sentence
   lives on the detail page; here we want a glanceable chip). */
const SEMANTIC_SHORT: Record<string, { en: string; ko: string }> = {
  strong: { en: 'Strong wording match', ko: '강한 표현 일치' },
  moderate: { en: 'Keyword overlap', ko: '키워드 중복' },
  weak: { en: 'Weak overlap', ko: '약한 중복' },
  none: { en: 'No alignment', ko: '정렬 없음' },
};
const TEMPORAL_SHORT: Record<string, { en: string; ko: string }> = {
  'global-first': { en: 'Global came first', ko: '글로벌 선행' },
  'same-period': { en: 'Same period', ko: '동일 기간' },
  unclear: { en: 'Timing unclear', ko: '시점 불명확' },
  'korea-first': { en: 'Korea came first', ko: '한국 선행' },
};
const LINKAGE_SHORT: Record<string, { en: string; ko: string }> = {
  citation: { en: 'Cited in Korean source', ko: '한국 출처 인용' },
  committee: { en: 'Shared committee', ko: '위원회 중복' },
  'agency-reference': { en: 'Official agency source', ko: '공식 기관 출처' },
  none: { en: 'No documented link', ko: '문서화된 연결 없음' },
};

export default function EchoHeroCard({ pattern }: { pattern: EnrichedPattern }) {
  const { isEnglish } = useLocale();

  const globalText = pattern.echoData?.original.text ?? pattern.globalText;
  const koreanText = pattern.echoData?.echo.text ?? pattern.koreanText;

  const sc = pattern.evidenceScorecard;
  const tier = pattern.confidenceTier;
  const dims = [
    {
      key: 'wording',
      label: isEnglish ? 'Wording' : '표현',
      short: isEnglish ? SEMANTIC_SHORT[sc.semantic].en : SEMANTIC_SHORT[sc.semantic].ko,
      full: isEnglish ? EVIDENCE_LABELS.semantic[sc.semantic].en : EVIDENCE_LABELS.semantic[sc.semantic].ko,
    },
    {
      key: 'timing',
      label: isEnglish ? 'Timing' : '시점',
      short: isEnglish ? TEMPORAL_SHORT[sc.temporal].en : TEMPORAL_SHORT[sc.temporal].ko,
      full: isEnglish ? EVIDENCE_LABELS.temporal[sc.temporal].en : EVIDENCE_LABELS.temporal[sc.temporal].ko,
    },
    {
      key: 'link',
      label: isEnglish ? 'Connection' : '연결',
      short: isEnglish ? LINKAGE_SHORT[sc.linkage].en : LINKAGE_SHORT[sc.linkage].ko,
      full: isEnglish ? EVIDENCE_LABELS.linkage[sc.linkage].en : EVIDENCE_LABELS.linkage[sc.linkage].ko,
    },
  ];

  const mechanism = pattern.influenceMechanism.slice(0, 3).join(' · ');

  /* Exact primary sources, so readers can verify the claim themselves. Falls back to
     the base global/Korean source URLs when no curated source list exists. */
  const sources: EchoSource[] = pattern.echoSources.length > 0
    ? pattern.echoSources
    : [
        ...(pattern.globalSource ? [{ label: hostLabel(pattern.globalSource), url: pattern.globalSource }] : []),
        ...(pattern.koreanSource ? [{ label: pattern.koreanSourceLabelKo || hostLabel(pattern.koreanSource), url: pattern.koreanSource }] : []),
      ];

  const sides = [
    {
      key: 'global',
      label: isEnglish ? 'Global side, our summary' : '글로벌, 자체 요약',
      who: pattern.echoOrigin.join(', '),
      body: highlightPaired(globalText, pattern.matchedConcepts, 'global', 'mark-global'),
    },
    {
      key: 'korean',
      label: isEnglish ? 'Korean side, our summary' : '한국, 자체 요약',
      who: pattern.koreanAgency[0] ?? '',
      body: highlightPaired(koreanText, pattern.matchedConcepts, 'korean', 'mark-korean'),
    },
  ];

  return (
    <article className="surface">
      <header className="px-4 pt-4 pb-4 sm:px-6 sm:pt-5">
        <h3 className="font-display text-xl sm:text-2xl font-semibold text-ink-100 leading-snug">
          <Link href={`/pattern/${pattern.id}`} className="hover:underline decoration-1 underline-offset-4">
            {pattern.echoTitle || pattern.topic}
          </Link>
        </h3>
        <p className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-500">
          <TierBadge tier={tier} showLabel />
          <span>{echoCategoryLabel(pattern.echoCategory, isEnglish)}</span>
          {pattern.yearRange && <span className="min-w-0 font-mono-num">{pattern.yearRange}</span>}
        </p>
      </header>

      {/* The evidence pair */}
      <div className="grid grid-cols-1 md:grid-cols-2 border-y border-ink-800 bg-ink-950 divide-y md:divide-y-0 md:divide-x divide-ink-800">
        {sides.map(side => (
          <div key={side.key} className="min-w-0 px-4 py-4 sm:px-6 sm:py-5">
            <p className="text-sm text-ink-500">
              <span className="font-semibold text-ink-100">{side.label}</span>
              {side.who && <span className="ml-2">{side.who}</span>}
            </p>
            <p className="mt-2 font-display text-[1.0625rem] sm:text-lg leading-[1.65] text-ink-100">{side.body}</p>
          </div>
        ))}
      </div>

      <div className="px-4 py-4 sm:px-6 sm:py-5 text-sm">
        <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-3">
          {dims.map(d => (
            <div key={d.key} title={d.full}>
              <dt className="text-ink-500">{d.label}</dt>
              <dd className="font-semibold text-ink-100">{d.short}</dd>
            </div>
          ))}
        </dl>
        {mechanism && (
          <p className="mt-3 text-ink-400">
            <span className="text-ink-500">{isEnglish ? 'Route: ' : '전파 경로: '}</span>
            {mechanism}
          </p>
        )}
        {pattern.matchedConcepts.length > 0 && (
          <p className="mt-1 text-ink-500">
            {isEnglish
              ? 'Raised letters pair each global term with its Korean counterpart. They are examples, not the whole basis.'
              : '글자는 글로벌 용어와 한국어 표현을 짝지어 줍니다. 예시일 뿐 근거 전부는 아닙니다.'}
          </p>
        )}

        {/* Exact primary sources, with archived fallback */}
        {sources.length > 0 && (
          <p className="mt-4 pt-4 border-t border-ink-800 flex flex-wrap gap-x-5 gap-y-1.5">
            <span className="text-ink-500">{isEnglish ? 'Primary sources' : '1차 출처'}</span>
            {sources.map((s, i) => {
              const arch = s.archived ?? archivedSnapshot(s.url);
              const adjacent = arch ? archiveMatchQuality(s.url) === 'adjacent' : false;
              return (
                <span key={i} className="min-w-0 break-words">
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-link">{s.label}</a>
                  {arch && (
                    <a
                      href={arch}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ml-1.5 text-ink-500 hover:text-ink-100 hover:underline"
                      title={adjacent
                        ? (isEnglish
                          ? 'Wayback snapshot of a related topic page (not this exact URL)'
                          : '이 URL이 아닌 관련 주제 페이지의 웨이백 스냅샷')
                        : (isEnglish ? 'Archived snapshot of this URL (Wayback Machine)' : '이 URL의 아카이브 스냅샷 (웨이백 머신)')}
                    >
                      ({adjacent
                        ? (isEnglish ? 'related page archive, not this URL' : '관련 페이지 아카이브, 이 URL 아님')
                        : (isEnglish ? 'archived' : '아카이브')})
                    </a>
                  )}
                </span>
              );
            })}
          </p>
        )}
      </div>
    </article>
  );
}
