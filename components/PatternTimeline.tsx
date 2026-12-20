'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState, useSyncExternalStore } from 'react';
import patternTemporal from '@/data/pattern-temporal.json';
import { gapLabel, langOf } from '@/components/Facing';
import { ListSkeleton } from '@/components/SkeletonCard';
import { EVIDENCE_LABELS, type ConfidenceTier } from '@/lib/confidence-tier';
import { ECHO_CATEGORIES } from '@/lib/echo-categories';
import { facingTitle } from '@/lib/facing-title';
import { useLocale } from '@/lib/locale-context';
import type { PatternListItem } from '@/lib/patterns-list';
import { sortDated, splitByDates, summariseGaps, timeAxis, type Dated, type TimelineSort, type Undated, type Years } from '@/lib/timeline';
import { usePatternList } from '@/lib/use-pattern-list';

const YEARS = patternTemporal as Record<string, Years>;
const TIERS: ConfidenceTier[] = ['A', 'B', 'C', 'D'];
const WIDE = '(min-width: 1024px)';

function useWide() {
  return useSyncExternalStore(
    (changed) => {
      const query = window.matchMedia(WIDE);
      query.addEventListener('change', changed);
      return () => query.removeEventListener('change', changed);
    },
    () => window.matchMedia(WIDE).matches,
  );
}

type Row = Dated<PatternListItem>;

function describe(row: Row, isEnglish: boolean) {
  const { left, right } = facingTitle(row.pattern);
  return isEnglish
    ? `${left}, ${row.globalYear}. ${right}, ${row.koreanYear}. Gap: ${gapLabel(row.gap, true)}. Tier ${row.pattern.confidenceTier}.`
    : `${left}, ${row.globalYear}년. ${right}, ${row.koreanYear}년. 간격: ${gapLabel(row.gap, false)}. ${row.pattern.confidenceTier}등급.`;
}

function Chart({ rows, all, isEnglish }: { rows: Row[]; all: Row[]; isEnglish: boolean }) {
  const axis = useMemo(() => timeAxis(all), [all]);
  const thisYear = new Date().getFullYear();
  return (
    <div className="years">
      <div className="years-head" aria-hidden>
        <span>{isEnglish ? 'Global side' : '글로벌'}</span>
        <div className="years-plot">
          {axis.ticks.map((y) => (
            <span key={y} className="years-tick" style={{ left: `${axis.at(y)}%` }}>{y}</span>
          ))}
        </div>
        <span className="text-right">{isEnglish ? 'Years' : '햇수'}</span>
        <span className="years-ko">{isEnglish ? 'Korean side' : '한국'}</span>
        <span className="text-right">{isEnglish ? 'Tier' : '등급'}</span>
      </div>
      <ol className="years-rows">
        <li className="years-grid" aria-hidden>
          <div className="years-plot">
            {axis.ticks.map((y) => <i key={y} style={{ left: `${axis.at(y)}%` }} />)}
          </div>
        </li>
        {rows.map((row) => {
          const { left, right } = facingTitle(row.pattern);
          const start = Math.min(row.globalYear, row.koreanYear);
          const end = Math.max(row.globalYear, row.koreanYear);
          return (
            <li key={row.pattern.id}>
              <Link href={`/pattern/${row.pattern.id}`} aria-label={describe(row, isEnglish)} className="years-row">
                <span lang={langOf(left)} className="years-name">{left}</span>
                <span className="years-plot">
                  <i
                    className={`years-line ${end > thisYear ? 'is-ahead' : ''}`}
                    style={{ left: `${axis.at(start)}%`, width: `${axis.at(end) - axis.at(start)}%` }}
                  />
                  <i className="years-global" style={{ left: `${axis.at(row.globalYear)}%` }} />
                  <i className={`years-korean ${row.gap === 0 ? 'is-same' : ''}`} style={{ left: `${axis.at(row.koreanYear)}%` }} />
                  <b style={{ left: `${axis.at(start)}%` }} className="years-from">{start}</b>
                  {end !== start && <b style={{ left: `${axis.at(end)}%` }} className="years-to">{end}</b>}
                </span>
                <span className="years-gap">{row.gap < 0 ? `−${-row.gap}` : row.gap}</span>
                <span lang={langOf(right)} className="years-name years-ko">{right}</span>
                <span className="years-tier">{row.pattern.confidenceTier}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Without room for an axis, each pair stands upright: earlier text above, later text below. */
function Upright({ rows, isEnglish }: { rows: Row[]; isEnglish: boolean }) {
  return (
    <ol className="border-t border-ink-100">
      {rows.map((row) => {
        const { left, right } = facingTitle(row.pattern);
        const ends = [
          { side: 'global', year: row.globalYear, title: left },
          { side: 'korean', year: row.koreanYear, title: right },
        ];
        if (row.gap < 0) ends.reverse();
        return (
          <li key={row.pattern.id} className="border-b border-ink-800">
            <Link href={`/pattern/${row.pattern.id}`} aria-label={describe(row, isEnglish)} className="upright">
              <span className="upright-end">
                <b>{ends[0].year}</b>
                <i className={`upright-${ends[0].side}`} />
                <span lang={langOf(ends[0].title)} className={ends[0].side === 'global' ? 'font-semibold text-ink-100' : ''}>{ends[0].title}</span>
              </span>
              <span className="upright-gap" style={{ minHeight: `${1.75 + Math.abs(row.gap) / 20}rem` }}>
                <span>{gapLabel(row.gap, isEnglish)}</span>
              </span>
              <span className="upright-end">
                <b>{ends[1].year}</b>
                <i className={`upright-${ends[1].side}`} />
                <span lang={langOf(ends[1].title)} className={ends[1].side === 'global' ? 'font-semibold text-ink-100' : ''}>{ends[1].title}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

function MissingDates({ rows, isEnglish }: { rows: Undated<PatternListItem>[]; isEnglish: boolean }) {
  return (
    <ol className="border-t border-ink-100">
      {rows.map(({ pattern, globalYear, koreanYear }) => {
        const { left, right } = facingTitle(pattern);
        const known = globalYear
          ? isEnglish ? `Global ${globalYear}, no Korean year` : `글로벌 ${globalYear}년, 한국 연도 없음`
          : koreanYear
            ? isEnglish ? `Korean ${koreanYear}, no global year` : `한국 ${koreanYear}년, 글로벌 연도 없음`
            : isEnglish ? 'No year recorded' : '기록된 연도 없음';
        return (
          <li key={pattern.id} className="border-b border-ink-800">
            <Link href={`/pattern/${pattern.id}`} className="group grid gap-x-10 gap-y-0.5 py-3 lg:grid-cols-[minmax(0,1fr)_14rem_minmax(0,1fr)_2rem]">
              <span lang={langOf(left)} className="font-semibold text-ink-100 group-hover:text-signal-primary">{left}</span>
              <span className="text-sm leading-[1.65rem] text-ink-500 max-lg:order-last">{known}</span>
              <span lang={langOf(right)} className="max-lg:border-l max-lg:border-ink-700 max-lg:pl-3">{right}</span>
              <span className="text-right font-semibold text-ink-100 max-lg:hidden">{pattern.confidenceTier}</span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

export function PatternTimeline() {
  const { isEnglish } = useLocale();
  const wide = useWide();
  const params = useSearchParams();
  const { patterns, loading } = usePatternList();
  const page = wide ? 60 : 12;

  const askedTier = params.get('tier');
  const [tier, setTier] = useState<string>(askedTier === 'all' || TIERS.some((t) => t === askedTier) ? askedTier! : 'A');
  const [category, setCategory] = useState(params.get('category') ?? 'all');
  const [sort, setSort] = useState<TimelineSort>('newest');
  const [missing, setMissing] = useState(params.get('dates') === 'missing');
  const [pages, setPages] = useState(1);

  const { dated, undated } = useMemo(() => splitByDates(patterns, (p) => YEARS[p.id]), [patterns]);
  const overall = useMemo(() => summariseGaps(dated), [dated]);

  const keep = (p: PatternListItem) => (tier === 'all' || p.confidenceTier === tier) && (category === 'all' || p.echoCategory === category);
  const shown = sortDated(dated.filter((r) => keep(r.pattern)), sort);
  const without = undated.filter((r) => keep(r.pattern));
  const here = summariseGaps(shown);
  const total = missing ? without.length : shown.length;
  const limit = pages * page;

  const choose = (next: { tier?: string; category?: string; missing?: boolean }) => {
    const t = next.tier ?? tier;
    const c = next.category ?? category;
    const m = next.missing ?? missing;
    setTier(t);
    setCategory(c);
    setMissing(m);
    setPages(1);
    const q = new URLSearchParams({ view: 'timeline' });
    if (t !== 'A') q.set('tier', t);
    if (c !== 'all') q.set('category', c);
    if (m) q.set('dates', 'missing');
    window.history.replaceState({}, '', `/tracker?${q}`);
  };

  if (loading) return <ListSkeleton label={isEnglish ? 'Loading timeline…' : '타임라인 불러오는 중…'} className="min-h-[400px]" />;

  const fieldClass = 'field !w-auto max-w-full !py-2 text-sm';
  const label = (en: string, ko: string) => <span className="mb-1 block">{isEnglish ? en : ko}</span>;

  return (
    <section>
      <h2 className="max-w-[44rem] text-balance font-display text-[1.75rem] font-medium leading-[1.2] text-ink-100 lg:text-[2.125rem]">
        {isEnglish
          ? `In ${overall.globalFirst} of ${overall.total} dated patterns, the global text has the earlier year`
          : `연도가 있는 ${overall.total}건 중 ${overall.globalFirst}건에서 글로벌 문서의 연도가 앞섭니다`}
      </h2>
      <div className="mt-4 max-w-[44rem] space-y-2 text-ink-400">
        <p>
          {isEnglish
            ? `${overall.sameYear} share a year and ${overall.koreaFirst} put Korea first. The median gap is ${overall.median} years.`
            : `${overall.sameYear}건은 같은 해이고 ${overall.koreaFirst}건은 한국이 앞섭니다. 간격의 중앙값은 ${overall.median}년입니다.`}
        </p>
        <p>
          {isEnglish
            ? 'The gap runs between the two texts on record. The Korean year is often that of the version now in force, so a long gap does not mean Korea took that long to act.'
            : '간격은 기록된 두 문서 사이의 햇수입니다. 한국 연도는 현행 버전의 연도인 경우가 많아, 간격이 길다고 도입에 그만큼 걸렸다는 뜻은 아닙니다.'}
        </p>
        <p>
          {isEnglish
            ? `${undated.length} of the ${patterns.length} patterns lack one or both years and cannot be drawn. `
            : `전체 ${patterns.length}건 중 ${undated.length}건은 연도가 하나 이상 없어 그릴 수 없습니다. `}
          <button type="button" onClick={() => choose(missing ? { missing: false, tier: 'A' } : { missing: true, tier: 'all', category: 'all' })} className="text-link">
            {missing
              ? isEnglish ? 'Back to the timeline' : '타임라인으로 돌아가기'
              : isEnglish ? `List those ${undated.length}` : `${undated.length}건 보기`}
          </button>
        </p>
      </div>

      <div className="mt-8 flex flex-wrap items-end gap-x-5 gap-y-3 text-sm text-ink-500">
        <label>
          {label('Evidence', '증거 등급')}
          <select value={tier} onChange={(e) => choose({ tier: e.target.value })} className={fieldClass}>
            <option value="all">{isEnglish ? 'All tiers' : '전체 등급'}</option>
            {TIERS.map((t) => (
              <option key={t} value={t}>
                {isEnglish ? `Tier ${t}, ${EVIDENCE_LABELS.tier[t].en.split(' — ')[0].toLowerCase()}` : `${t}등급, ${EVIDENCE_LABELS.tier[t].ko.split(' — ')[0]}`}
              </option>
            ))}
          </select>
        </label>
        <label>
          {label('Policy area', '정책 분야')}
          <select value={category} onChange={(e) => choose({ category: e.target.value })} className={fieldClass}>
            <option value="all">{isEnglish ? 'All policy areas' : '전체 분야'}</option>
            {ECHO_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{isEnglish ? c.labelEn : c.labelKo}</option>)}
          </select>
        </label>
        {!missing && (
          <label>
            {label('Order', '순서')}
            <select value={sort} onChange={(e) => { setSort(e.target.value as TimelineSort); setPages(1); }} className={fieldClass}>
              <option value="newest">{isEnglish ? 'Newest global text' : '최근 글로벌 문서'}</option>
              <option value="oldest">{isEnglish ? 'Oldest global text' : '오래된 글로벌 문서'}</option>
              <option value="longest">{isEnglish ? 'Longest gap' : '긴 간격'}</option>
              <option value="shortest">{isEnglish ? 'Shortest gap' : '짧은 간격'}</option>
            </select>
          </label>
        )}
      </div>

      <div className="mb-3 mt-6 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2 text-sm text-ink-500">
        <p aria-live="polite">
          {missing
            ? isEnglish ? `${total} without both years` : `연도가 없는 ${total}건`
            : isEnglish
              ? `${total} drawn${here.median === null ? '' : `, median gap ${here.median} year${here.median === 1 ? '' : 's'}`}${without.length ? `, ${without.length} without both years` : ''}`
              : `${total}건 표시${here.median === null ? '' : `, 간격 중앙값 ${here.median}년`}${without.length ? `, 연도 없음 ${without.length}건` : ''}`}
        </p>
        {!missing && (
          <p className="flex flex-wrap gap-x-5 gap-y-1">
            <span><i className="years-key years-key-global" />{isEnglish ? 'Global side' : '글로벌'}</span>
            <span><i className="years-key years-key-korean" />{isEnglish ? 'Korean side' : '한국'}</span>
            {wide && shown.some((r) => r.koreanYear > new Date().getFullYear()) && (
              <span><i className="years-key-ahead" />{isEnglish ? 'Korean date still ahead' : '아직 오지 않은 한국 일자'}</span>
            )}
            {wide && here.koreaFirst > 0 && <span>{isEnglish ? '− Korean side first' : '− 한국이 앞선 경우'}</span>}
          </p>
        )}
      </div>

      {total === 0 ? (
        <p className="border-t border-ink-100 py-8 text-ink-400">
          {missing
            ? isEnglish ? 'Every pattern in this selection has both years.' : '이 조건의 패턴은 모두 두 연도가 있습니다.'
            : isEnglish ? 'No pattern in this selection has both years.' : '이 조건에는 두 연도가 모두 있는 패턴이 없습니다.'}
        </p>
      ) : missing ? (
        <MissingDates rows={without.slice(0, limit)} isEnglish={isEnglish} />
      ) : wide ? (
        <Chart rows={shown.slice(0, limit)} all={shown} isEnglish={isEnglish} />
      ) : (
        <Upright rows={shown.slice(0, limit)} isEnglish={isEnglish} />
      )}

      {total > limit && (
        <button type="button" onClick={() => setPages((n) => n + 1)} className="btn btn-secondary mt-6">
          {isEnglish ? `Show ${Math.min(page, total - limit)} more of ${total - limit}` : `${total - limit}건 중 ${Math.min(page, total - limit)}건 더 보기`}
        </button>
      )}
    </section>
  );
}
