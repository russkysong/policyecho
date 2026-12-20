'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { useLocale } from '@/lib/locale-context';
import { usePatternList } from '@/lib/use-pattern-list';
import type { EnrichedPattern } from '@/lib/pattern-enrichment';
import { ECHO_CATEGORIES } from '@/lib/echo-categories';
import dynamic from 'next/dynamic';
import BarRows from '@/components/BarRows';
import PageHeader from '@/components/PageHeader';

// Lazy — keeps recharts (~250 kB) out of the /ledger first-load bundle.
const TimelineBarChart = dynamic(() => import('@/components/TimelineBarChart'), {
  ssr: false,
  loading: () => <div className="h-[220px]" />,
});
import EpistemicBanner from '@/components/EpistemicBanner';
import EchoHeroCard from '@/components/EchoHeroCard';
import TierBadge from '@/components/TierBadge';
import { TIER_A_COUNT } from '@/lib/navigation';
import { facingTitle } from '@/lib/facing-title';
import { langOf } from '@/components/Facing';

function StatHeading({ title, note }: { title: string; note: string }) {
  return (
    <div className="mb-4">
      <h3 className="font-semibold text-ink-100">{title}</h3>
      <p className="text-sm text-ink-500">{note}</p>
    </div>
  );
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function textTerms(text: string, terms: string[]): string[] {
  const lower = text.toLowerCase();
  return [...new Set(terms.filter(term => term.length > 1 && lower.includes(term.toLowerCase())))]
    .sort((a, b) => b.length - a.length)
    .slice(0, 10);
}

function HighlightedText({ text, terms, className }: { text: string; terms: string[]; className: string }) {
  if (terms.length === 0) return <>{text}</>;
  const matcher = new RegExp(`(${terms.map(escapeRegExp).join('|')})`, 'gi');
  return (
    <>
      {text.split(matcher).map((part, index) => {
        const matched = terms.some(term => term.toLowerCase() === part.toLowerCase());
        if (!matched) return <span key={`${part}-${index}`}>{part}</span>;
        return (
          <mark key={`${part}-${index}`} className={className}>
            {part}
          </mark>
        );
      })}
    </>
  );
}

export interface NetworkStat {
  network: string;
  count: number;
  percentage: number;
  patterns: string[];
}

export default function LedgerContent({
  hero,
  networkAnalysis,
}: {
  hero: EnrichedPattern | null;
  networkAnalysis: NetworkStat[];
}) {
  const { isEnglish } = useLocale();
  const { patterns, loading } = usePatternList();

  // ── Core Metrics ─────────────────────────────────
  const verifiedCount = patterns.filter(p => p.sourceVerified).length;
  const tierACount = patterns.filter(p => p.confidenceTier === 'A').length;
  const tierBCount = patterns.filter(p => p.confidenceTier === 'B').length;

  // ── Category Breakdown ──────────────────────────
  const categoryBreakdown = useMemo(() => {
    const result: Array<{ id: string; labelEn: string; labelKo: string; count: number; tierA: number; tierB: number; tierC: number; tierD: number; verified: number }> = [];
    for (const cat of ECHO_CATEGORIES) {
      const catPatterns = patterns.filter(p => p.echoCategory === cat.id);
      if (catPatterns.length === 0) continue;
      result.push({
        id: cat.id, labelEn: cat.labelEn, labelKo: cat.labelKo, count: catPatterns.length,
        tierA: catPatterns.filter(p => p.confidenceTier === 'A').length,
        tierB: catPatterns.filter(p => p.confidenceTier === 'B').length,
        tierC: catPatterns.filter(p => p.confidenceTier === 'C').length,
        tierD: catPatterns.filter(p => p.confidenceTier === 'D').length,
        verified: catPatterns.filter(p => p.sourceVerified).length,
      });
    }
    return result;
  }, [patterns]);

  // ── Origin Distribution ──────────────────────────
  const originDist = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of patterns) {
      for (const o of p.echoOrigin) counts.set(o, (counts.get(o) || 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [patterns]);

  // ── Influence Mechanism Distribution ─────────────
  const mechanismDist = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of patterns) {
      for (const m of p.influenceMechanism) counts.set(m, (counts.get(m) || 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [patterns]);

  // ── Tier A ──────────────────────
  const topEchoes = useMemo(() => {
    return patterns
      .filter(p => p.confidenceTier === 'A')
      .sort((a, b) => b.confidence - a.confidence || a.id.localeCompare(b.id));
  }, [patterns]);

  const exactEchoes = useMemo(() => {
    return patterns
      .map(p => {
        const conceptTerms = p.matchedConcepts.flatMap(c => [c.global, c.korean]);
        const fallbackTerms = p.relatedKeywords.slice(0, 12);
        const terms = conceptTerms.length > 0 ? conceptTerms : fallbackTerms;
        return {
          ...p,
          strength: p.echoStrength,
          globalTerms: textTerms(p.globalText, terms),
          globalKoTerms: textTerms(p.globalTextKo, terms),
          koreanTerms: textTerms(p.koreanText, terms),
          conceptTerms: [...new Set(terms)].slice(0, 8),
        };
      })
      .sort((a, b) => {
        const conceptDelta = b.matchedConcepts.length - a.matchedConcepts.length;
        if (conceptDelta !== 0) return conceptDelta;
        return b.strength - a.strength;
      })
      .slice(0, 8);
  }, [patterns]);

  // ── Year Timeline ──
  const timelineData = useMemo(() => {
    const yearCounts: Record<number, number> = {};
    for (const p of patterns) {
      const range = p.yearRange || p.date;
      const years = range.match(/\b(19|20)\d{2}\b/g);
      if (years) {
        const start = parseInt(years[0]);
        const end = parseInt(years[years.length - 1]);
        for (let y = start; y <= end; y++) {
          yearCounts[y] = (yearCounts[y] || 0) + 1;
        }
      }
    }
    return Object.entries(yearCounts)
      .sort(([a], [b]) => Number(a) - Number(b))
      .map(([year, count]) => ({ year: Number(year), count }));
  }, [patterns]);

  // ── Origin→Category Flow ──
  const originCategoryFlow = useMemo(() => {
    const topOrigins = originDist.slice(0, 6).map(([o]) => o);
    const topCats = categoryBreakdown.slice(0, 5).map(c => c.id);
    const matrix: Record<string, Record<string, number>> = {};
    for (const o of topOrigins) matrix[o] = {};
    for (const p of patterns) {
      const pOrigins = p.echoOrigin.filter(o => topOrigins.includes(o));
      const cat = p.echoCategory;
      if (!topCats.includes(cat)) continue;
      for (const o of pOrigins) {
        matrix[o][cat] = (matrix[o][cat] || 0) + 1;
      }
    }
    return { origins: topOrigins, categories: topCats, matrix };
  }, [patterns, originDist, categoryBreakdown]);

  // ── Coverage Gaps ──
  const coverageGaps = useMemo(() => {
    return ECHO_CATEGORIES
      .map(cat => {
        const catPatterns = patterns.filter(p => p.echoCategory === cat.id);
        if (catPatterns.length === 0) return { id: cat.id, labelEn: cat.labelEn, labelKo: cat.labelKo, gap: 'empty' as const, count: 0 };
        const noConcepts = catPatterns.filter(p => p.matchedConcepts.length === 0).length;
        const noConf = catPatterns.filter(p => p.confidence === 0).length;
        const unverified = catPatterns.filter(p => !p.sourceVerified).length;
        if (noConcepts === catPatterns.length) return { id: cat.id, labelEn: cat.labelEn, labelKo: cat.labelKo, gap: 'no-concepts' as const, count: catPatterns.length };
        if (unverified > 0 || noConf > 0) return { id: cat.id, labelEn: cat.labelEn, labelKo: cat.labelKo, gap: 'partial' as const, count: catPatterns.length, unverified, noConf, noConcepts };
        return null;
      })
      .filter(Boolean) as Array<{ id: string; labelEn: string; labelKo: string; gap: string; count: number; unverified?: number; noConf?: number; noConcepts?: number }>;
  }, [patterns]);

  // ── Soft Law Types ──
  const softLawTypes = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of patterns) {
      if (p.softLawType) counts.set(p.softLawType, (counts.get(p.softLawType) || 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  }, [patterns]);

  const maxFlow = Math.max(1, ...Object.values(originCategoryFlow.matrix).flatMap(row => Object.values(row)));
  const metrics = [
    { label: isEnglish ? 'Patterns tracked' : '추적 패턴', value: patterns.length },
    { label: isEnglish ? 'Source-linked' : '출처 연결', value: verifiedCount },
    { label: isEnglish ? 'Tier A, verified echo' : 'A등급, 검증된 패턴', value: tierACount },
    { label: isEnglish ? 'Tier B, probable echo' : 'B등급, 유력한 패턴', value: tierBCount },
  ];

  const gapNotes = (gap: (typeof coverageGaps)[number]): string => {
    if (gap.gap === 'empty') return isEnglish ? 'no patterns' : '패턴 없음';
    if (gap.gap === 'no-concepts') return isEnglish ? 'no matched concepts' : '매칭 개념 없음';
    return [
      gap.unverified ? `${gap.unverified} ${isEnglish ? 'not source-linked' : '출처 미연결'}` : '',
      gap.noConf ? `${gap.noConf} ${isEnglish ? 'without a confidence value' : '신뢰도 값 없음'}` : '',
      gap.noConcepts ? `${gap.noConcepts} ${isEnglish ? 'without matched concepts' : '매칭 개념 없음'}` : '',
    ].filter(Boolean).join(', ');
  };

  return (
    <div className="pb-16 sm:pb-20">
      <PageHeader
        crumb={isEnglish ? 'Strongest evidence' : '가장 강한 근거'}
        title={isEnglish ? 'Strongest evidence' : '가장 강한 근거'}
      >
        <p>
          {isEnglish
            ? `The ${TIER_A_COUNT} patterns graded tier A: the global text came first, and a citation or documented link connects the two. Each title opens the full record and its primary sources.`
            : `A등급 ${TIER_A_COUNT}건입니다. 글로벌 문서가 먼저 나왔고 인용이나 문서로 확인되는 연결이 있습니다. 제목을 누르면 전체 기록과 1차 출처가 열립니다.`}
        </p>
      </PageHeader>

      <div className="page space-y-14">
        <ol className="border-t border-ink-100">
          {loading && Array.from({ length: 8 }).map((_, i) => (
            <li key={i} className="h-16 border-b border-ink-800" aria-hidden />
          ))}
          {topEchoes.map((p, i) => {
            const { left, right, agency } = facingTitle(p);
            return (
              <li key={p.id} className="border-b border-ink-800">
                <Link href={`/pattern/${p.id}`} className="group grid grid-cols-[2rem_minmax(0,1fr)] gap-x-2 gap-y-0.5 py-4 lg:grid-cols-[2rem_minmax(0,1fr)_minmax(0,1fr)_8rem]">
                  <span className="font-mono-num text-ink-500">{i + 1}</span>
                  <span lang={langOf(left)} className="text-[1.125rem] font-semibold text-ink-100 group-hover:text-signal-primary">{left}</span>
                  <span lang={langOf(right)} className="col-start-2 text-ink-300 max-lg:border-l max-lg:border-ink-700 max-lg:pl-3 lg:col-start-3">
                    {right}
                    {agency && <span lang={langOf(agency)} className="block text-sm text-ink-500">{agency}</span>}
                  </span>
                  <span className="col-start-2 font-mono-num text-sm text-ink-500 lg:col-start-4 lg:text-right">{p.yearRange}</span>
                </Link>
              </li>
            );
          })}
        </ol>

        <dl className="ruled text-sm sm:max-w-md">
          {metrics.map(m => (
            <div key={m.label} className="flex items-baseline justify-between gap-4 py-2">
              <dt className="text-ink-400">{m.label}</dt>
              <dd className="text-lg text-ink-100 font-mono-num">{loading ? '…' : m.value}</dd>
            </div>
          ))}
        </dl>

        {hero && (
          <div className="space-y-4">
            <EchoHeroCard pattern={hero} />
            <EpistemicBanner />
          </div>
        )}

        <section className="doc-section">
          <h2 className="section-title">{isEnglish ? 'Closest wording matches' : '표현이 가장 가까운 항목'}</h2>
          <p className="mt-1 max-w-2xl text-sm text-ink-500">
            {isEnglish
              ? `The ${loading ? '' : `${exactEchoes.length} `}patterns with the most matched concepts. Marked words are the recorded matches.`
              : `매칭 개념이 가장 많은 ${loading ? '' : `${exactEchoes.length}개 `}패턴입니다. 표시된 단어는 기록된 매칭입니다.`}
          </p>

          <div className="mt-6 space-y-10">
            {loading && Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="space-y-3 animate-pulse" aria-hidden>
                <div className="h-5 w-1/2 bg-ink-900" />
                <div className="h-32 bg-ink-900/60" />
              </div>
            ))}
            {!loading && exactEchoes.map(p => (
              <article key={p.id}>
                <h3 className="font-display text-lg font-semibold leading-snug text-ink-100">
                  <Link href={`/pattern/${p.id}`} className="hover:underline decoration-1 underline-offset-4">
                    {p.echoTitle || p.topic}
                  </Link>
                </h3>
                <p className="mt-1 mb-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-500">
                  <TierBadge tier={p.confidenceTier} showLabel />
                  {p.echoOrigin.length > 0 && <span>{p.echoOrigin.slice(0, 3).join(', ')}</span>}
                  {p.softLawType && <span>{p.softLawType}</span>}
                  {p.yearRange && <span className="min-w-0 font-mono-num">{p.yearRange}</span>}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 rounded border border-ink-800 bg-ink-950 divide-y md:divide-y-0 md:divide-x divide-ink-800">
                  <div className="min-w-0 p-4 sm:p-5">
                    <h4 className="mb-2 text-sm font-semibold text-ink-100">{isEnglish ? 'Global side, our summary' : '글로벌, 자체 요약'}</h4>
                    <p className="font-display leading-relaxed text-ink-200">
                      <HighlightedText text={p.globalText} terms={p.globalTerms} className="mark-global" />
                    </p>
                    {!isEnglish && (
                      <p className="mt-3 text-sm leading-relaxed text-ink-500">
                        <HighlightedText text={p.globalTextKo} terms={p.globalKoTerms} className="mark-global" />
                      </p>
                    )}
                  </div>
                  <div className="min-w-0 p-4 sm:p-5">
                    <h4 className="mb-2 text-sm font-semibold text-ink-100">{isEnglish ? 'Korean side, our summary' : '한국, 자체 요약'}</h4>
                    <p lang="ko" className="font-display leading-relaxed text-ink-200">
                      <HighlightedText text={p.koreanText} terms={p.koreanTerms} className="mark-korean" />
                    </p>
                  </div>
                </div>

                {p.conceptTerms.length > 0 && (
                  <p className="mt-2 text-sm text-ink-500">
                    {isEnglish ? 'Matched terms: ' : '매칭 용어: '}
                    <span className="text-ink-300">{p.conceptTerms.join(', ')}</span>
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>

        <details className="doc-section group">
          <summary className="cursor-pointer">
            <h2 className="section-title inline">{isEnglish ? 'Corpus statistics' : '코퍼스 통계'}</h2>
            <span className="mt-1 block text-sm text-ink-500">
              {isEnglish
                ? 'Years, policy areas, origins, mechanisms, tags and gaps.'
                : '연도, 정책 분야, 기원, 메커니즘, 태그, 결함.'}
            </span>
          </summary>

          <div className="mt-8 space-y-12">
            <section>
              <StatHeading
                title={isEnglish ? 'Patterns by year' : '연도별 패턴'}
                note={isEnglish ? 'A pattern counts once in every year its range covers.' : '패턴은 연도 범위에 포함된 해마다 한 번씩 집계됩니다.'}
              />
              <TimelineBarChart data={timelineData} />
            </section>

            <section>
              <StatHeading
                title={isEnglish ? 'Evidence tier by policy area' : '정책 분야별 증거 등급'}
                note={isEnglish ? 'Number of patterns in each tier.' : '등급별 패턴 수.'}
              />
              <div className="overflow-x-auto">
                <table className="w-full min-w-[32rem] text-sm">
                  <thead>
                    <tr className="border-b border-ink-700 text-left text-ink-500">
                      <th scope="col" className="py-2 pr-4 font-normal">{isEnglish ? 'Policy area' : '정책 분야'}</th>
                      {['A', 'B', 'C', 'D'].map(t => (
                        <th key={t} scope="col" className="px-2 py-2 text-right font-normal">{t}</th>
                      ))}
                      <th scope="col" className="px-2 py-2 text-right font-normal">{isEnglish ? 'Source-linked' : '출처 연결'}</th>
                      <th scope="col" className="py-2 pl-2 text-right font-normal">{isEnglish ? 'All' : '전체'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categoryBreakdown.map(cat => (
                      <tr key={cat.id} className="border-b border-ink-800">
                        <th scope="row" className="py-2 pr-4 text-left font-normal">
                          <Link href={`/tracker?category=${cat.id}`} className="text-link">
                            {isEnglish ? cat.labelEn : cat.labelKo}
                          </Link>
                        </th>
                        {[cat.tierA, cat.tierB, cat.tierC, cat.tierD, cat.verified].map((n, i) => (
                          <td key={i} className={`px-2 py-2 text-right font-mono-num ${n ? 'text-ink-200' : 'text-ink-600'}`}>{n}</td>
                        ))}
                        <td className="py-2 pl-2 text-right font-semibold text-ink-100 font-mono-num">{cat.count}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section>
              <StatHeading
                title={isEnglish ? 'Origins and policy areas' : '기원과 정책 분야'}
                note={isEnglish
                  ? 'The six most frequent origins against the first five policy areas. Darker cells hold more patterns.'
                  : '가장 빈번한 6개 기원과 앞쪽 5개 정책 분야. 진할수록 패턴이 많습니다.'}
              />
              <div className="overflow-x-auto">
                <table className="w-full min-w-[36rem] text-sm">
                  <thead>
                    <tr className="border-b border-ink-700 text-ink-500">
                      <th scope="col" className="py-2 pr-4 text-left font-normal">{isEnglish ? 'Origin' : '기원'}</th>
                      {originCategoryFlow.categories.map(catId => {
                        const cat = ECHO_CATEGORIES.find(c => c.id === catId);
                        return (
                          <th key={catId} scope="col" className="px-2 py-2 text-center font-normal">
                            {cat ? (isEnglish ? cat.labelEn : cat.labelKo) : catId}
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {originCategoryFlow.origins.map(origin => (
                      <tr key={origin} className="border-b border-ink-800">
                        <th scope="row" className="py-2 pr-4 text-left font-normal text-ink-300">{origin}</th>
                        {originCategoryFlow.categories.map(catId => {
                          const val = originCategoryFlow.matrix[origin]?.[catId] || 0;
                          const wash = (val / maxFlow) * 45;
                          return (
                            <td
                              key={catId}
                              className={`px-2 py-2 text-center font-mono-num ${val ? 'text-ink-100' : 'text-ink-600'}`}
                              style={{ backgroundColor: `color-mix(in srgb, var(--signal-primary) ${wash}%, transparent)` }}
                            >
                              {val}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <div className="grid grid-cols-1 gap-12 lg:grid-cols-2">
              <section className="min-w-0">
                <StatHeading
                  title={isEnglish ? 'Origins' : '기원'}
                  note={isEnglish ? 'How often each global body is recorded as an origin.' : '각 글로벌 기관이 기원으로 기록된 횟수.'}
                />
                <BarRows rows={originDist.slice(0, 20).map(([label, value]) => ({ label, value }))} />
                {originDist.length > 20 && (
                  <details className="mt-3 text-sm">
                    <summary className="cursor-pointer text-signal-primary">
                      {isEnglish ? `${originDist.length - 20} more origins` : `기원 ${originDist.length - 20}개 더 보기`}
                    </summary>
                    <p className="mt-2 text-ink-400">
                      {originDist.slice(20).map(([label, value]) => `${label} (${value})`).join(', ')}
                    </p>
                  </details>
                )}
              </section>
              <section className="min-w-0">
                <StatHeading
                  title={isEnglish ? 'Influence mechanisms' : '영향 메커니즘'}
                  note={isEnglish ? 'The routes by which global wording reaches Korean policy.' : '글로벌 문구가 한국 정책에 들어오는 경로.'}
                />
                <BarRows rows={mechanismDist.map(([label, value]) => ({ label, value }))} />
              </section>
              <section className="min-w-0">
                <StatHeading
                  title={isEnglish ? 'Instrument types' : '규범 유형'}
                  note={isEnglish ? 'The kind of international instrument behind each pattern.' : '각 패턴의 바탕이 된 국제 규범의 종류.'}
                />
                <BarRows rows={softLawTypes.map(([label, value]) => ({ label, value }))} />
              </section>
              <section className="min-w-0">
                <StatHeading
                  title={isEnglish ? 'Agenda tags' : '의제 태그'}
                  note={isEnglish ? 'The ten tags attached to the most patterns.' : '가장 많은 패턴에 붙은 태그 10개.'}
                />
                <BarRows rows={networkAnalysis.slice(0, 10).map(n => ({ label: n.network, value: n.count }))} />
              </section>
            </div>

            <section>
              <StatHeading
                title={isEnglish ? 'Coverage gaps' : '커버리지 결함'}
                note={isEnglish ? 'Policy areas where concepts, source links or confidence values are missing.' : '매칭 개념·검증·신뢰도 값이 누락된 정책 분야.'}
              />
              {coverageGaps.length === 0 ? (
                <p className="text-sm text-ink-500">{isEnglish ? 'No gaps recorded.' : '결함 없음.'}</p>
              ) : (
                <ul className="ruled text-sm">
                  {coverageGaps.map(gap => (
                    <li key={gap.id} className="grid gap-x-6 gap-y-0.5 py-2 sm:grid-cols-[14rem_7rem_minmax(0,1fr)]">
                      <span className="text-ink-200">{isEnglish ? gap.labelEn : gap.labelKo}</span>
                      <span className="text-ink-500 font-mono-num">{gap.count} {isEnglish ? 'patterns' : '패턴'}</span>
                      <span className="text-ink-400">{gapNotes(gap)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </details>
      </div>
    </div>
  );
}
