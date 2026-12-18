'use client';

import Link from 'next/link';
import { ArrowRight, ShieldCheck, ExternalLink } from 'lucide-react';
import { useLocale } from '@/lib/locale-context';
import { ECHO_CATEGORIES, archivedSnapshot, archiveMatchQuality } from '@/lib/echo-categories';
import type { EnrichedPattern, EchoSource } from '@/lib/pattern-enrichment';
import { EVIDENCE_LABELS } from '@/lib/confidence-tier';
import { highlightPaired } from '@/lib/highlight-paired';

function hostLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url.slice(0, 32);
  }
}

function catLabel(id: string, isEnglish: boolean): string {
  const c = ECHO_CATEGORIES.find(c => c.id === id);
  return c ? (isEnglish ? c.labelEn : c.labelKo) : id;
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

function dimColor(v: string): string {
  if (['strong', 'global-first', 'citation'].includes(v))
    return 'text-signal-success bg-signal-success/10 border-signal-success/20';
  if (['moderate', 'same-period', 'committee', 'agency-reference'].includes(v))
    return 'text-signal-secondary bg-signal-secondary/10 border-signal-secondary/20';
  return 'text-ink-400 bg-ink-800/60 border-ink-700/60';
}

function tierBadgeClass(tier: string): string {
  switch (tier) {
    case 'A': return 'text-signal-success bg-signal-success/10 border-signal-success/30';
    case 'B': return 'text-signal-secondary bg-signal-secondary/10 border-signal-secondary/30';
    case 'C': return 'text-signal-warning bg-signal-warning/10 border-signal-warning/30';
    default: return 'text-ink-400 bg-ink-800/60 border-ink-700/60';
  }
}

export default function EchoHeroCard({ pattern }: { pattern: EnrichedPattern }) {
  const { isEnglish } = useLocale();

  const globalText = pattern.echoData?.original.text ?? pattern.globalText;
  const koreanText = pattern.echoData?.echo.text ?? pattern.koreanText;

  const sc = pattern.evidenceScorecard;
  const tier = pattern.confidenceTier;
  const tierFull = isEnglish ? EVIDENCE_LABELS.tier[tier].en : EVIDENCE_LABELS.tier[tier].ko;
  const tierShort = tierFull.split(' — ')[0];

  const dims = [
    {
      key: 'wording',
      label: isEnglish ? 'Wording' : '표현',
      value: sc.semantic,
      short: isEnglish ? SEMANTIC_SHORT[sc.semantic].en : SEMANTIC_SHORT[sc.semantic].ko,
      full: isEnglish ? EVIDENCE_LABELS.semantic[sc.semantic].en : EVIDENCE_LABELS.semantic[sc.semantic].ko,
    },
    {
      key: 'timing',
      label: isEnglish ? 'Timing' : '시점',
      value: sc.temporal,
      short: isEnglish ? TEMPORAL_SHORT[sc.temporal].en : TEMPORAL_SHORT[sc.temporal].ko,
      full: isEnglish ? EVIDENCE_LABELS.temporal[sc.temporal].en : EVIDENCE_LABELS.temporal[sc.temporal].ko,
    },
    {
      key: 'link',
      label: isEnglish ? 'Connection' : '연결',
      value: sc.linkage,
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

  return (
    <div>
      <Link href={`/pattern/${pattern.id}`} className="block group">
        <article className="evidence-card p-4 sm:p-7 hover:border-signal-primary/30">
        {/* Header */}
        <div className="flex flex-col items-start gap-3 mb-5 sm:flex-row sm:items-center sm:justify-between">
          <span className="text-sm text-ink-500">
            {isEnglish ? 'Featured echo' : '주요 패턴'}
          </span>
          <div className="flex items-center gap-2">
            <span className="text-xs text-ink-500">
              {catLabel(pattern.echoCategory, isEnglish)}
            </span>
            <span
              className={`inline-flex items-center text-[11px] font-mono font-semibold px-2 py-0.5 rounded border ${tierBadgeClass(tier)}`}
              title={tierFull}
            >
              {tierShort}
            </span>
          </div>
        </div>

        {/* What is being echoed */}
        <h3 className="text-lg sm:text-2xl font-semibold text-ink-100 leading-snug mb-5">
          {pattern.echoTitle || pattern.topic}
        </h3>

        {/* Before / after — the echo, made unmistakable */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:gap-4 items-stretch">
          {/* Global origin */}
          <div className="min-w-0 rounded-md border border-ink-800/70 bg-ink-950/50 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="shrink-0 text-xs text-ink-400">
                {isEnglish ? 'Global origin' : '글로벌 기원'}
              </span>
              <span className="min-w-0 text-xs font-mono text-ink-600 truncate">{pattern.echoOrigin.join(' · ') || '—'}</span>
            </div>
            <p className="text-base sm:text-lg text-ink-100 leading-relaxed font-medium">
              {highlightPaired(globalText, pattern.matchedConcepts, 'global', 'mark-global')}
            </p>
          </div>

          {/* Connector */}
          <div className="flex sm:flex-col items-center justify-center gap-1.5">
            <div className="hidden sm:block w-px flex-1 bg-ink-800" />
            <span className="text-xs text-ink-500 whitespace-nowrap">
              {isEnglish ? 'echoed in' : '반향'}
            </span>
            <div className="hidden sm:block w-px flex-1 bg-ink-800" />
          </div>

          {/* Korean echo */}
          <div className="min-w-0 rounded-md border border-ink-700/70 bg-ink-950/50 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="shrink-0 text-xs text-ink-400">
                {isEnglish ? 'Korean echo' : '한국의 패턴'}
              </span>
              <span className="min-w-0 text-xs font-mono text-ink-600 truncate">{pattern.koreanAgency[0] ?? '—'}</span>
            </div>
            <p className="text-base sm:text-lg text-ink-100 leading-relaxed font-medium">
              {highlightPaired(koreanText, pattern.matchedConcepts, 'korean', 'mark-korean')}
            </p>
          </div>
        </div>

        {/* Reframe the highlights so two words don't read as the whole claim */}
        {pattern.matchedConcepts.length > 0 && (
          <p className="mt-3 text-xs text-ink-600 leading-relaxed">
            <span className="inline-block w-2 h-2 rounded-sm bg-signal-secondary/30 mr-1.5 align-[-1px]" />
            {isEnglish
              ? 'Highlighted: matched wording — the small numbers pair each global term with its Korean echo. Examples, not the whole basis.'
              : '강조 표시: 일치하는 표현 — 작은 번호가 글로벌 용어와 한국어 패턴을 짝지어 줍니다. 예시일 뿐, 근거 전부는 아닙니다.'}
          </p>
        )}

        {/* Why this counts as an echo — the triangulation */}
        <div className="mt-5 pt-4 border-t border-ink-900/60">
          <div className="text-xs text-ink-500 mb-2.5">
            {isEnglish ? 'Why this counts as an echo' : '왜 패턴으로 보는가'}
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            {dims.map(d => (
              <div key={d.key} className="rounded-md border border-ink-800/60 bg-ink-900/30 p-2.5" title={d.full}>
                <div className="text-xs text-ink-500 mb-1.5">{d.label}</div>
                <span className={`inline-block text-xs font-medium px-1.5 py-0.5 rounded border ${dimColor(d.value)}`}>
                  {d.short}
                </span>
              </div>
            ))}
          </div>
          {mechanism && (
            <p className="mt-2.5 text-xs leading-relaxed">
              <span className="text-ink-500 mr-1.5">
                {isEnglish ? 'How it travelled' : '전파 경로'}
              </span>
              <span className="text-ink-400">{mechanism}</span>
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="mt-4 pt-4 border-t border-ink-900/60 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-ink-600">
            {pattern.sourceVerified && pattern.confidenceTier === 'A' && (
              <span className="inline-flex items-center gap-1 text-signal-success">
                <ShieldCheck className="w-3 h-3" />
                {isEnglish ? 'verified' : '검증됨'}
              </span>
            )}
            {pattern.yearRange && <span>{pattern.yearRange}</span>}
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-signal-primary group-hover:gap-2 transition-all">
            {isEnglish ? 'See the full evidence' : '전체 증거 보기'}
            <ArrowRight className="w-3 h-3" />
          </span>
        </div>
        </article>
      </Link>

      {/* Exact primary sources — clickable, live, with archived fallback */}
      {sources.length > 0 && (
        <div className="mt-2.5 px-1 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-mono leading-relaxed">
          <span className="inline-flex items-center gap-1.5 font-sans text-ink-500">
            <ExternalLink className="w-3 h-3" />
            {isEnglish ? 'Primary sources' : '1차 출처'}
          </span>
          {sources.map((s, i) => {
            const arch = s.archived ?? archivedSnapshot(s.url);
            const adjacent = arch ? archiveMatchQuality(s.url) === 'adjacent' : false;
            return (
              <span key={i} className="inline-flex items-center gap-1.5">
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-signal-primary hover:underline"
                >
                  {s.label}
                </a>
                {arch && (
                  <a
                    href={arch}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-ink-600 hover:text-signal-primary"
                    title={adjacent
                      ? (isEnglish
                        ? 'Wayback snapshot of a related topic page (not this exact URL)'
                        : '이 URL이 아닌 관련 주제 페이지의 웨이백 스냅샷')
                      : (isEnglish ? 'Archived snapshot of this URL (Wayback Machine)' : '이 URL의 아카이브 스냅샷 (웨이백 머신)')}
                  >
                    ({adjacent
                      ? (isEnglish ? 'related page archive (not this URL)' : '관련 페이지 아카이브 (이 URL 아님)')
                      : (isEnglish ? 'archived' : '아카이브')})
                  </a>
                )}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
