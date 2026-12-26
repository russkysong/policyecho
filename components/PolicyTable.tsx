'use client';

import Link from 'next/link';
import { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLocale } from '@/lib/locale-context';
import { type PatternListItem } from '@/lib/patterns-list';
import { usePatternList } from '@/lib/use-pattern-list';
import { ECHO_CATEGORIES, archivedSnapshot, echoCategoryLabel } from '@/lib/echo-categories';
import TierBadge from '@/components/TierBadge';
import { EmptyState } from '@/components/EmptyState';
import { triggerDownload } from '@/lib/download';
import { countUse } from '@/lib/usage-counts';
import { PatternKeywordIndex } from '@/lib/pattern-keyword-search';
import { highlightQuery } from '@/lib/highlight-query';
import { ListSkeleton } from '@/components/SkeletonCard';
import type { LawEntry } from '@/lib/law-index';

type PolicyTableProps = {
  /** Optional initial query (e.g. deep-link). Prefer URL `?q=` when present. */
  seedQuery?: string;
  /** Category chosen elsewhere on the page; wins over `?category=`. */
  seedCategory?: string;
  /** Korean laws with the patterns whose sources link to them. */
  laws?: LawEntry[];
};

const kellyFilters = [
  { id: 'all', labelEn: 'All networks', labelKo: '전체 네트워크' },
  { id: 'Advocacy networks', labelEn: 'Advocacy', labelKo: '옹호' },
  { id: 'Research networks', labelEn: 'Research', labelKo: '연구' },
  { id: 'Litigation networks', labelEn: 'Litigation', labelKo: '소송' },
  { id: 'Civil-society networks', labelEn: 'Civil society', labelKo: '시민사회' },
  { id: 'Faith-based networks', labelEn: 'Faith-based', labelKo: '신앙' },
  { id: 'Social enterprise', labelEn: 'Social enterprise', labelKo: '사회기업' },
  { id: 'State networks', labelEn: 'State', labelKo: '국가' },
  { id: 'Intergovernmental networks', labelEn: 'Intergovernmental', labelKo: '정부간' },
  { id: 'Hybrid networks', labelEn: 'Hybrid', labelKo: '하이브리드' },
  { id: 'Funding & infrastructure', labelEn: 'Funding and infrastructure', labelKo: '자금' },
];

export function PolicyTable({ seedQuery, seedCategory, laws = [] }: PolicyTableProps) {
  const { isEnglish } = useLocale();
  const searchParams = useSearchParams();
  const initialCategory = seedCategory ?? searchParams.get('category') ?? 'all';
  // Query lives in the site header; this list reads `?q=` (and optional seedQuery deep-link).
  const urlQuery = searchParams.get('q') ?? seedQuery ?? '';

  const [filter, setFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState(initialCategory);
  const [query, setQuery] = useState(urlQuery);
  const [lawFilter, setLawFilter] = useState(searchParams.get('law') ?? 'all');
  const law = laws.find((l) => l.key === lawFilter);
  const [sortBy, setSortBy] = useState<'topic' | 'confidence' | 'category'>('topic');

  const { patterns, loading } = usePatternList();
  const keywordIndex = useMemo(() => new PatternKeywordIndex(patterns), [patterns]);

  useEffect(() => {
    setQuery(urlQuery);
  }, [urlQuery]);

  const normalizedQuery = query.trim();
  const filtered = useMemo(() => {
    let result = patterns;
    if (filter !== 'all') result = result.filter(p => p.agendaTags.includes(filter));
    if (categoryFilter !== 'all') result = result.filter(p => p.echoCategory === categoryFilter);
    if (law) {
      const ids = new Set(law.ids);
      result = result.filter(p => ids.has(p.id));
    }

    const scores = normalizedQuery ? keywordIndex.scoreAll(normalizedQuery) : null;
    if (scores) {
      result = result.filter(p => scores.has(p.id));
    }

    result = [...result].sort((a, b) => {
      if (scores) {
        const sa = scores.get(a.id)!;
        const sb = scores.get(b.id)!;
        if (sb.score !== sa.score) return sb.score - sa.score;
        if (sb.matched !== sa.matched) return sb.matched - sa.matched;
        // Relevance first; confidence as tie-break among equal keyword scores
        if (b.confidence !== a.confidence) return b.confidence - a.confidence;
      }
      if (sortBy === 'confidence') return b.confidence - a.confidence;
      if (sortBy === 'category') return a.echoCategory.localeCompare(b.echoCategory);
      return a.topic.localeCompare(b.topic);
    });
    return result;
  }, [patterns, filter, categoryFilter, law, normalizedQuery, sortBy, keywordIndex]);

  const updateURL = (newQuery: string, newCategory: string, newLaw = lawFilter) => {
    const params = new URLSearchParams();
    if (newQuery) params.set('q', newQuery);
    if (newCategory !== 'all') params.set('category', newCategory);
    if (newLaw !== 'all') params.set('law', newLaw);
    const url = params.toString() ? `?${params.toString()}` : '';
    window.history.replaceState({}, '', `/tracker${url}`);
  };

  const selectClass = 'field !w-auto max-w-full !py-2 text-sm';

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
        <label className="text-sm text-ink-500">
          <span className="mb-1 block">{isEnglish ? 'Policy area' : '정책 분야'}</span>
          <select
            value={categoryFilter}
            onChange={e => { setCategoryFilter(e.target.value); updateURL(query, e.target.value); }}
            className={selectClass}
          >
            <option value="all">{isEnglish ? 'All policy areas' : '전체 분야'}</option>
            {ECHO_CATEGORIES.map(cat => (
              <option key={cat.id} value={cat.id}>{isEnglish ? cat.labelEn : cat.labelKo}</option>
            ))}
          </select>
        </label>
        {laws.length > 0 && (
          <label className="max-w-full text-sm text-ink-500">
            <span className="mb-1 block">{isEnglish ? 'Korean law' : '한국 법령'}</span>
            <select
              value={law ? law.key : 'all'}
              onChange={e => { setLawFilter(e.target.value); updateURL(query, categoryFilter, e.target.value); }}
              className={`${selectClass} !w-[18rem] !max-w-full`}
            >
              <option value="all">{isEnglish ? `Any law (${laws.length} linked)` : `전체 법령 (${laws.length})`}</option>
              <optgroup label={isEnglish ? 'Cited by two or more patterns' : '두 패턴 이상'}>
                {laws.filter(l => l.ids.length > 1).map(l => <option key={l.key} value={l.key} lang="ko">{l.name} ({l.ids.length})</option>)}
              </optgroup>
              <optgroup label={isEnglish ? 'Cited by one pattern' : '한 패턴'}>
                {laws.filter(l => l.ids.length === 1).map(l => <option key={l.key} value={l.key} lang="ko">{l.name}</option>)}
              </optgroup>
            </select>
          </label>
        )}
        <label className="text-sm text-ink-500">
          <span className="mb-1 block">{isEnglish ? 'Governance network' : '거버넌스 네트워크'}</span>
          <select value={filter} onChange={e => setFilter(e.target.value)} className={selectClass}>
            {kellyFilters.map(f => (
              <option key={f.id} value={f.id}>{isEnglish ? f.labelEn : f.labelKo}</option>
            ))}
          </select>
        </label>
        <label className="text-sm text-ink-500">
          <span className="mb-1 block">{isEnglish ? 'Sort by' : '정렬'}</span>
          <select value={sortBy} onChange={e => setSortBy(e.target.value as typeof sortBy)} className={selectClass}>
            <option value="topic">{isEnglish ? 'Topic' : '주제'}</option>
            <option value="confidence">{isEnglish ? 'Confidence' : '신뢰도'}</option>
            <option value="category">{isEnglish ? 'Policy area' : '정책 분야'}</option>
          </select>
        </label>
        <button
          type="button"
          onClick={async () => {
            const { exportPatternsCsv } = await import('@/lib/export-utils');
            const csv = exportPatternsCsv(isEnglish);
            triggerDownload('policyecho-patterns.csv', csv, 'text/csv;charset=utf-8;');
            countUse('file_saved', { kind: 'csv' });
          }}
          className="btn btn-secondary"
        >
          {isEnglish ? 'Download CSV' : 'CSV 내려받기'}
        </button>
      </div>

      {law && (
        <p className="mt-5 max-w-3xl text-ink-300">
          <span lang="ko" className="text-ink-100">{law.name}</span>
          {isEnglish ? `: the patterns whose Korean sources link to this law. ` : ': 이 법령에 연결된 패턴입니다. '}
          <a href={law.url} target="_blank" rel="noopener noreferrer" className="text-link">{isEnglish ? 'Official text on law.go.kr' : 'law.go.kr 원문'}</a>
          {law.key === '인공지능기본법' && (
            <>
              {' · '}
              <Link href="/dossier/ai-basic-act" className="text-link">{isEnglish ? 'AI Basic Act dossier' : 'AI 기본법 자료'}</Link>
            </>
          )}
        </p>
      )}

      <p className="mt-5 mb-2 text-sm text-ink-500 font-mono-num" aria-live="polite">
        {loading
          ? (isEnglish ? 'Loading patterns…' : '패턴을 불러오는 중…')
          : isEnglish
            ? `${filtered.length} of ${patterns.length} patterns${normalizedQuery ? ` for “${normalizedQuery}”` : ''}`
            : `${patterns.length}개 중 ${filtered.length}개`}
      </p>

      {loading ? (
        <ListSkeleton />
      ) : filtered.length === 0 ? (
        <EmptyState
          title={isEnglish ? 'No patterns found' : '패턴을 찾을 수 없습니다'}
          description={isEnglish ? 'Change the search or the filters.' : '검색어나 필터를 조정해보세요.'}
        />
      ) : (
        <ul className="ruled">
          {filtered.map(item => (
            <PatternRecord key={item.id} pattern={item} isEnglish={isEnglish} query={normalizedQuery} />
          ))}
        </ul>
      )}
    </div>
  );
}

function hostLabel(url: string): string {
  try { const u = new URL(url); return u.hostname.replace(/^www\./, ''); } catch { return url.slice(0, 35); }
}

/** A live primary-source link with an archived (Wayback) fallback beside it. */
function SourceLink({ label, url, archived, isEnglish }: { label: string; url: string; archived?: string; isEnglish: boolean }) {
  const arch = archived ?? archivedSnapshot(url);
  return (
    <span className="min-w-0">
      <a href={url} target="_blank" rel="noopener noreferrer" className="text-link">{label}</a>
      {arch && (
        <>
          {' '}
          <a
            href={arch}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={isEnglish ? `Archived snapshot of ${label}` : `${label} 아카이브 스냅샷`}
            className="text-ink-500 hover:underline underline-offset-4"
          >
            ({isEnglish ? 'archived' : '아카이브'})
          </a>
        </>
      )}
    </span>
  );
}

function PatternRecord({
  pattern: item,
  isEnglish,
  query,
}: {
  pattern: PatternListItem;
  isEnglish: boolean;
  query: string;
}) {
  const concepts = item.matchedConcepts.slice(0, 2).map(mc => `${mc.global} → ${mc.korean}`).join('; ');
  const extraConcepts = Math.max(0, item.matchedConcepts.length - 2);
  const purpose = isEnglish ? item.purpose : item.purposeKo ?? item.purpose;
  const sources = item.echoSources.length > 0
    ? item.echoSources.slice(0, 2)
    : [
        { label: hostLabel(item.globalSource), url: item.globalSource },
        { label: item.koreanSourceLabelKo || hostLabel(item.koreanSource), url: item.koreanSource },
      ];
  const arcNote = item.agendaArcProvenance === 'structured'
    ? (isEnglish ? ', structured' : ', 구조화')
    : item.agendaArcProvenance === 'curated' ? '' : (isEnglish ? ', derived' : ', 추론');

  return (
    <li className="py-6 [content-visibility:auto] [contain-intrinsic-size:auto_18rem]">
      <h2 className="font-display text-lg font-semibold leading-snug text-ink-100">
        <Link href={`/pattern/${item.id}`} className="hover:underline decoration-1 underline-offset-4">
          {highlightQuery(item.echoTitle || item.topic, query)}
        </Link>
      </h2>
      <p className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-ink-500">
        {item.confidence > 0
          ? <TierBadge tier={item.confidenceTier} showLabel />
          : <span className="font-semibold text-signal-warning">{isEnglish ? 'Draft' : '초안'}</span>}
        <span>{echoCategoryLabel(item.echoCategory, isEnglish)}</span>
        <span className="min-w-0 font-mono-num">{item.yearRange || item.date}</span>
        {item.influenceMechanism.length > 0 && <span>{item.influenceMechanism.slice(0, 2).join(', ')}</span>}
        {item.agendaArcStages != null && item.agendaArcStages > 0 && (
          <span>{item.agendaArcStages} {isEnglish ? 'agenda stages' : '의제 단계'}{arcNote}</span>
        )}
      </p>

      {purpose && (
        <p className="mt-2 max-w-3xl text-sm text-ink-400 line-clamp-2">{highlightQuery(purpose, query)}</p>
      )}

      <div className="mt-3 grid grid-cols-1 gap-x-10 gap-y-3 text-sm leading-relaxed text-ink-300 md:grid-cols-2">
        <div className="min-w-0">
          <h3 className="font-semibold text-ink-100">{isEnglish ? 'Global side, our summary' : '글로벌, 자체 요약'}</h3>
          <p className="line-clamp-4">{highlightQuery(item.globalText, query)}</p>
        </div>
        <div className="min-w-0">
          <h3 className="font-semibold text-ink-100">{isEnglish ? 'Korean side, our summary' : '한국, 자체 요약'}</h3>
          <p lang="ko" className="line-clamp-4">{highlightQuery(item.koreanText, query)}</p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm text-ink-500">
        {concepts && (
          <p className="min-w-0">
            {isEnglish ? 'Matched terms: ' : '매칭 용어: '}
            <span className="text-ink-300">{highlightQuery(concepts, query)}</span>
            {extraConcepts > 0 && (isEnglish ? ` and ${extraConcepts} more` : ` 외 ${extraConcepts}개`)}
          </p>
        )}
        <p className="flex min-w-0 flex-wrap gap-x-4">
          <span>{isEnglish ? 'Sources' : '출처'}</span>
          {sources.map((src, i) => (
            <SourceLink key={i} label={src.label} url={src.url} archived={'archived' in src ? src.archived : undefined} isEnglish={isEnglish} />
          ))}
        </p>
      </div>
    </li>
  );
}
