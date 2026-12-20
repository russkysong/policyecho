'use client';

import { countLabel } from '@/lib/count-label';
import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, BookOpen, ChevronRight, FileText, Search, Sparkles, X } from 'lucide-react';
import { useLocale } from '@/lib/locale-context';
import type { PatternListItem } from '@/lib/patterns-list';
import { usePatternList } from '@/lib/use-pattern-list';
import { agendaLexicon } from '@/lib/agendaLexicon';
import { PatternKeywordIndex } from '@/lib/pattern-keyword-search';
import { highlightQuery } from '@/lib/highlight-query';
import { DICTIONARY_PAGES, NAV, OTHER_PAGES } from '@/lib/navigation';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  /** Controlled query from the top-bar search field. */
  query?: string;
  onQueryChange?: (value: string) => void;
  /** Parent owns the text field (SiteHeader). */
  hideInput?: boolean;
  /** Enter with no row selected opens the filtered pattern list. */
  onSubmitEmptySelection?: () => void;
}

type ResultItem = {
  id: string;
  type: 'pattern' | 'lexicon' | 'page';
  title: string;
  subtitle?: string;
  href: string;
  icon: React.ReactNode;
  keywords: string;
};

// Every page stays reachable from search, including those outside the six-entry menu.
const PAGE_ROUTES = [...NAV, { href: '/#matrix', label: 'Ten networks' }, ...OTHER_PAGES, ...DICTIONARY_PAGES];

function buildIndex(isEnglish: boolean, patternList: PatternListItem[]): ResultItem[] {
  const results: ResultItem[] = [];

  for (const p of patternList) {
    results.push({
      id: p.id,
      type: 'pattern',
      title: p.topic,
      subtitle: p.id,
      href: `/pattern/${p.id}`,
      icon: <FileText className="w-4 h-4" />,
      keywords: `${p.topic} ${p.id} ${p.relatedKeywords.join(' ')} ${(p.searchAliases ?? []).join(' ')} ${p.echoCategory} ${p.echoTitle ?? ''} ${p.globalText} ${p.koreanText} ${p.matchedConcepts.map((m) => `${m.global} ${m.korean}`).join(' ')}`.toLowerCase(),
    });
  }

  for (const g of agendaLexicon) {
    results.push({
      id: g.id,
      type: 'lexicon',
      title: isEnglish ? g.term_en : g.term_ko,
      subtitle: isEnglish ? g.term_ko : g.term_en,
      href: `/lexicon?q=${encodeURIComponent(g.term_en)}`,
      icon: <BookOpen className="w-4 h-4" />,
      keywords: `${g.term_en} ${g.term_ko} ${g.replaced_en ?? ''} ${g.surface_en} ${g.encoded_en} ${g.tactic}`.toLowerCase(),
    });
  }

  for (const pg of PAGE_ROUTES) {
    results.push({
      id: `page-${pg.href}`,
      type: 'page',
      title: pg.label,
      subtitle: 'note' in pg ? pg.note : undefined,
      href: pg.href,
      icon: <ArrowRight className="w-4 h-4" />,
      keywords: `${pg.label} ${'note' in pg ? pg.note : ''} ${pg.href}`.toLowerCase(),
    });
  }

  return results;
}

export function CommandPalette({
  open,
  onClose,
  query: controlledQuery,
  onQueryChange,
  hideInput = false,
  onSubmitEmptySelection,
}: CommandPaletteProps) {
  const { isEnglish } = useLocale();
  const router = useRouter();
  const [internalQuery, setInternalQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const query = controlledQuery ?? internalQuery;
  const setQuery = useCallback(
    (value: string) => {
      onQueryChange?.(value);
      if (controlledQuery === undefined) setInternalQuery(value);
      setSelectedIndex(0);
    },
    [controlledQuery, onQueryChange],
  );

  const { patterns } = usePatternList();
  const allItems = useMemo(() => buildIndex(isEnglish, patterns), [isEnglish, patterns]);
  const keywordIndex = useMemo(() => new PatternKeywordIndex(patterns), [patterns]);

  // Semantic search: lazy in-browser e5-small over pre-computed pattern vectors.
  const [semantic, setSemantic] = useState<{ q: string; ids: string[] }>({ q: '', ids: [] });
  const [semStatus, setSemStatus] = useState<'idle' | 'loading' | 'ready' | 'unavailable'>('idle');

  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setSemantic({ q: '', ids: [] });
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        setSemStatus((s) => (s === 'unavailable' ? s : 'loading'));
        const mod = await import('@/lib/semantic-search');
        if (!mod.isSemanticSearchAvailable()) {
          if (!cancelled) setSemStatus('unavailable');
          return;
        }
        const hits = await mod.searchPatterns(q, 10);
        if (cancelled) return;
        setSemantic({ q, ids: hits.map((h) => h.id) });
        setSemStatus('ready');
      } catch {
        if (!cancelled) setSemStatus('unavailable');
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  const filtered = useMemo(() => {
    const q = query.trim();
    if (!q) return allItems.filter((i) => i.type === 'page');

    const patternsById = new Map(
      allItems.filter((i) => i.type === 'pattern').map((i) => [i.id, i] as const),
    );

    const kwPatterns = keywordIndex
      .search(q, 20)
      .map((h) => patternsById.get(h.record.id))
      .filter((i): i is ResultItem => Boolean(i));

    const qLower = q.toLowerCase();
    const other = allItems
      .filter((item) => item.type !== 'pattern' && item.keywords.includes(qLower))
      .sort((a, b) => a.keywords.indexOf(qLower) - b.keywords.indexOf(qLower));

    const keywordMerged = [...kwPatterns, ...other];

    const semIds = semantic.q === q ? semantic.ids : [];
    if (semIds.length === 0) return keywordMerged.slice(0, 12);

    const semItems = semIds
      .map((id) => patternsById.get(id))
      .filter((i): i is ResultItem => Boolean(i));
    const seen = new Set(semItems.map((i) => i.id));
    const rest = keywordMerged.filter((i) => !seen.has(i.id));
    return [...semItems, ...rest].slice(0, 12);
  }, [query, allItems, keywordIndex, semantic]);

  useEffect(() => {
    if (!open || hideInput) return;
    const id = setTimeout(() => inputRef.current?.focus(), 50);
    return () => clearTimeout(id);
  }, [open, hideInput]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && open) {
        e.preventDefault();
        onClose();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent | { key: string; preventDefault: () => void }) => {
      const hasTrackerRow = Boolean(query.trim());
      const minIndex = hasTrackerRow ? -1 : 0;
      const maxIndex = Math.max(filtered.length - 1, minIndex);

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((i) => Math.min(i + 1, maxIndex));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((i) => Math.max(i - 1, minIndex));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (selectedIndex === -1 && query.trim()) {
          if (onSubmitEmptySelection) onSubmitEmptySelection();
          else {
            router.push(`/tracker?q=${encodeURIComponent(query.trim())}`);
            onClose();
          }
          return;
        }
        const item = filtered[selectedIndex];
        if (item) {
          router.push(item.href);
          onClose();
        } else if (query.trim() && onSubmitEmptySelection) {
          onSubmitEmptySelection();
        } else if (query.trim()) {
          router.push(`/tracker?q=${encodeURIComponent(query.trim())}`);
          onClose();
        }
      }
    },
    [filtered, selectedIndex, router, onClose, query, onSubmitEmptySelection],
  );

  // When the header owns the input, arrow/enter still drive this panel.
  useEffect(() => {
    if (!open || !hideInput) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter') {
        handleKeyDown(e);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, hideInput, handleKeyDown]);

  useEffect(() => {
    if (!listRef.current) return;
    const offset = query.trim() ? 1 : 0;
    const childIndex = selectedIndex < 0 ? 0 : selectedIndex + offset;
    const el = listRef.current.children[childIndex] as HTMLElement | undefined;
    if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [selectedIndex, query]);

  useEffect(() => {
    setSelectedIndex(query.trim() ? -1 : 0);
  }, [query]);

  if (!open) return null;

  const typeLabel: Record<ResultItem['type'], string> = {
    pattern: isEnglish ? 'Pattern' : '패턴',
    lexicon: isEnglish ? 'Dictionary' : '어휘',
    page: isEnglish ? 'Page' : '페이지',
  };

  const panel = (
    <div
      className={`relative w-full bg-ink-950 border border-ink-700 shadow-panel overflow-hidden flex flex-col animate-fade-in ${
        hideInput ? 'max-w-xl ml-auto rounded mt-2' : 'max-w-xl rounded'
      }`}
    >
      {!hideInput && (
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-ink-800/60">
          <Search className="w-4 h-4 text-ink-600 shrink-0" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={isEnglish ? 'Search patterns, terms, pages…' : '패턴·용어·페이지 검색…'}
            className="flex-1 bg-transparent text-[0.9375rem] leading-snug text-ink-100 placeholder:text-ink-600 outline-none"
          />
          <button type="button" onClick={onClose} className="text-ink-600 hover:text-ink-400 transition-colors" aria-label={isEnglish ? 'Close' : '닫기'}>
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <div ref={listRef} className="max-h-[min(50vh,24rem)] overflow-y-auto py-2">
        {query.trim() && (
          <button
            type="button"
            onClick={() => {
              if (onSubmitEmptySelection) onSubmitEmptySelection();
              else {
                router.push(`/tracker?q=${encodeURIComponent(query.trim())}`);
                onClose();
              }
            }}
            className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm text-left transition-colors ${
              selectedIndex === -1
                ? 'bg-vault-highlight text-ink-100'
                : 'text-ink-400 hover:bg-vault-surface hover:text-ink-200'
            }`}
            onMouseEnter={() => setSelectedIndex(-1)}
          >
            <Search className="w-4 h-4 text-signal-primary shrink-0" />
            <div className="flex-1 min-w-0">
              <div className="font-medium truncate">
                {isEnglish ? `All patterns matching “${query.trim()}”` : `“${query.trim()}” 전체 패턴 보기`}
              </div>
              <div className="text-xs text-ink-600 truncate">
                {isEnglish ? 'Open the full list, filtered' : '전체 목록에서 거르기'}
              </div>
            </div>
          </button>
        )}
        {filtered.length === 0 && !query.trim() && (
          <div className="px-4 py-8 text-center">
            <p className="text-ink-600 text-sm">{isEnglish ? 'Type to search' : '검색어를 입력하세요'}</p>
          </div>
        )}
        {filtered.length === 0 && query.trim() && (
          <div className="px-4 py-6 text-center">
            <p className="text-ink-600 text-sm">{isEnglish ? 'Nothing found by that name. Press Enter to search the full list.' : '일치 항목 없음. Enter로 전체 목록을 검색합니다.'}</p>
          </div>
        )}
        {filtered.map((item, i) => {
          const active = i === selectedIndex;
          const baseClass = 'flex items-center gap-3 px-4 py-2.5 text-sm transition-colors';
          const activeClass = active
            ? 'bg-vault-highlight text-ink-100'
            : 'text-ink-400 hover:bg-vault-surface hover:text-ink-200';
          const iconClass = active ? 'text-signal-primary' : 'text-ink-600';
          return (
            <Link
              key={item.id}
              href={item.href}
              onClick={() => onClose()}
              className={`${baseClass} ${activeClass}`}
              onMouseEnter={() => setSelectedIndex(i)}
            >
              <span className={iconClass}>{item.icon}</span>
              <div className="flex-1 min-w-0">
                <div className="font-medium truncate">{highlightQuery(item.title, query)}</div>
                {item.subtitle && (
                  <div className="text-xs text-ink-600 truncate">{highlightQuery(item.subtitle, query)}</div>
                )}
              </div>
              <span className="text-xs text-ink-500 shrink-0">
                {typeLabel[item.type]}
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-ink-500 shrink-0" />
            </Link>
          );
        })}
      </div>

      <div className="flex items-center justify-between px-4 py-2 border-t border-ink-800/60 bg-ink-950/40">
        <div className="flex items-center gap-3 text-xs text-ink-500">
          <span className="inline-flex items-center gap-1">
            <kbd className="inline-flex items-center justify-center min-w-[1.25rem] h-4 px-1 rounded bg-ink-900/60 border border-ink-800/60 text-ink-400 text-xs font-semibold">↑</kbd>
            <kbd className="inline-flex items-center justify-center min-w-[1.25rem] h-4 px-1 rounded bg-ink-900/60 border border-ink-800/60 text-ink-400 text-xs font-semibold">↓</kbd>
            <span className="text-ink-600">{isEnglish ? 'Navigate' : '이동'}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <kbd className="inline-flex items-center justify-center min-w-[1.25rem] h-4 px-1 rounded bg-ink-900/60 border border-ink-800/60 text-ink-400 text-xs font-semibold">↵</kbd>
            <span className="text-ink-600">{isEnglish ? 'Open' : '열기'}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <kbd className="inline-flex items-center justify-center min-w-[1.25rem] h-4 px-1 rounded bg-ink-900/60 border border-ink-800/60 text-ink-400 text-xs font-semibold">esc</kbd>
            <span className="text-ink-600">{isEnglish ? 'Close' : '닫기'}</span>
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          {semStatus === 'loading' && query.trim().length >= 2 && (
            <span className="flex items-center gap-1 text-xs text-ink-600">
              <Sparkles className="w-3 h-3 animate-pulse" />
              {isEnglish ? 'loading semantic…' : '의미 검색 로딩…'}
            </span>
          )}
          {semStatus === 'ready' && semantic.q === query.trim() && query.trim().length >= 2 && (
            <span className="flex items-center gap-1 text-xs text-signal-primary/80">
              <Sparkles className="w-3 h-3" />
              {isEnglish ? 'semantic' : '의미 검색'}
            </span>
          )}
          <span className="text-xs text-ink-500">
            {isEnglish ? countLabel(filtered.length, 'result') : `${filtered.length} 결과`}
          </span>
        </div>
      </div>
    </div>
  );

  if (hideInput) {
    return (
      <div className="fixed inset-0 z-[100] animate-fade-in">
        <div className="absolute inset-0 bg-ink-100/30" onClick={onClose} />
        <div className="page relative pointer-events-none pt-14 lg:pt-[4.5rem]">
          <div className="pointer-events-auto">{panel}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh] px-4 animate-fade-in">
      <div className="absolute inset-0 bg-ink-100/30" onClick={onClose} />
      {panel}
    </div>
  );
}
