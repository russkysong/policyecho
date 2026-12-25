'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Search } from 'lucide-react';
import { useLocale } from '@/lib/locale-context';
import { NAV, currentEntry } from '@/lib/navigation';

const CommandPalette = dynamic(() => import('./CommandPalette').then((m) => m.CommandPalette), {
  ssr: false,
});

function patternsUrl(q: string, category: string | null) {
  const params = new URLSearchParams();
  if (q.trim()) params.set('q', q.trim());
  if (category && category !== 'all') params.set('category', category);
  const qs = params.toString();
  return qs ? `/tracker?${qs}` : '/tracker';
}

/** The six entries as one line across the top of the page. */
function MenuLine() {
  const current = currentEntry(usePathname() ?? '/');
  return (
    <nav aria-label="Main" className="hidden min-w-0 flex-1 justify-center gap-x-6 lg:flex xl:gap-x-7">
      {NAV.map((n) => {
        const on = n.href === current?.href;
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={on ? 'page' : undefined}
            className={`group border-b-2 pb-1.5 pt-3 leading-tight ${on ? 'border-signal-primary' : 'border-transparent'}`}
          >
            <span className={`block whitespace-nowrap text-ink-100 group-hover:text-signal-primary ${on ? 'font-semibold' : ''}`}>
              {n.label}
            </span>
            <span className="hidden min-h-[1.1rem] whitespace-nowrap text-[0.8125rem] leading-[1.1rem] text-ink-500 xl:block">
              {n.note}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

/** Five entries at the thumb. Strongest evidence is one tap away through PatternsSwitch. */
export function PhoneNav() {
  const current = currentEntry(usePathname() ?? '/');
  const inBar = current?.phone ? current.href : current ? '/tracker' : undefined;
  return (
    <nav
      aria-label="Primary"
      className="phone-nav fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-ink-100 bg-vault-base pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      {NAV.filter((n) => n.phone).map((n) => {
        const on = n.href === inBar;
        return (
          <Link
            key={n.href}
            href={n.href}
            aria-current={on ? 'page' : undefined}
            className={`-mt-px flex min-h-[3.25rem] items-center justify-center border-t-2 text-[0.9375rem] tracking-[-0.01em] ${
              on ? 'border-signal-primary font-semibold text-ink-100' : 'border-transparent text-ink-400'
            }`}
          >
            {n.phone}
          </Link>
        );
      })}
    </nav>
  );
}

/** On a phone, the two pattern lists share one place in the bar and switch here. */
export function PatternsSwitch() {
  const pathname = usePathname() ?? '';
  if (pathname !== '/tracker' && pathname !== '/ledger') return null;
  return (
    <nav aria-label="Pattern lists" className="page w-full pt-2 lg:hidden">
      <div className="flex gap-x-6 border-b border-ink-800">
      {NAV.filter((n) => n.href === '/tracker' || n.href === '/ledger').map((n) => (
        <Link
          key={n.href}
          href={n.href}
          aria-current={pathname === n.href ? 'page' : undefined}
          className={`-mb-px border-b-2 py-2.5 ${
            pathname === n.href ? 'border-ink-100 font-semibold text-ink-100' : 'border-transparent text-ink-500'
          }`}
        >
          {n.label}
        </Link>
      ))}
      </div>
    </nav>
  );
}

export function SiteHeaderFallback() {
  return (
    <header className="site-header sticky top-0 z-30 border-b border-ink-800 bg-vault-base">
      <div className="page flex h-14 items-center gap-6 lg:h-[4.5rem]">
        <Link href="/" className="text-[1.3125rem] font-semibold text-ink-100">PolicyEcho</Link>
        <MenuLine />
        <div className="ml-auto h-9 w-40" />
      </div>
    </header>
  );
}

export function SiteHeader() {
  const pathname = usePathname() ?? '';
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isEnglish } = useLocale();
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const onList = pathname === '/tracker';
  const urlQuery = onList ? (searchParams.get('q') ?? '') : '';

  const [query, setQuery] = useState(urlQuery);
  const [paletteOpen, setPaletteOpen] = useState(false);

  // The list reads `?q=`, so back/forward and deep links must refill the field.
  useEffect(() => {
    if (onList) setQuery(urlQuery);
  }, [onList, urlQuery]);

  const filterList = useCallback(
    (q: string) => router.replace(patternsUrl(q, searchParams.get('category')), { scroll: false }),
    [router, searchParams],
  );

  function onQueryChange(value: string) {
    setQuery(value);
    setPaletteOpen(true);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (onList) debounceRef.current = setTimeout(() => filterList(value), 160);
  }

  const closePalette = () => setPaletteOpen(false);

  function openList() {
    router.push(patternsUrl(query, onList ? searchParams.get('category') : null));
    closePalette();
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setPaletteOpen(true);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => () => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
  }, []);

  return (
    <>
      {paletteOpen && (
        <CommandPalette
          open
          onClose={closePalette}
          query={query}
          onQueryChange={onQueryChange}
          hideInput
          onSubmitEmptySelection={openList}
        />
      )}
      <header
        className={`site-header sticky top-0 border-b border-ink-800 bg-vault-base ${paletteOpen ? 'z-[110]' : 'z-30'}`}
      >
        <div className="page flex h-14 items-center gap-5 lg:h-[4.5rem] xl:gap-6">
          <Link href="/" className="text-[1.3125rem] font-semibold tracking-[-0.01em] text-ink-100">
            PolicyEcho
          </Link>
          <MenuLine />
          <div className="relative ml-auto min-w-0 max-w-[16rem] flex-1 lg:w-36 lg:flex-none xl:w-40">
            <Search className="pointer-events-none absolute left-0 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" aria-hidden />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              onFocus={() => setPaletteOpen(true)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.preventDefault();
                  closePalette();
                  (e.target as HTMLInputElement).blur();
                }
              }}
              placeholder={isEnglish ? 'Search' : '검색'}
              aria-label={isEnglish ? 'Search patterns, words and pages' : '패턴·용어·페이지 검색'}
              aria-keyshortcuts="Meta+K Control+K"
              className="w-full rounded-none border-0 border-b border-ink-700 bg-transparent py-1.5 pl-6 pr-1 text-base text-ink-100 outline-none placeholder:text-ink-600 focus:border-signal-primary"
              autoComplete="off"
            />
          </div>
        </div>
      </header>
    </>
  );
}
