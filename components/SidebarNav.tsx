'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLocale } from '@/lib/locale-context';
import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Radar,
  Globe,
  BarChart3,
  BookOpen,
  Telescope,
  LayoutGrid,
  Layers,
  MessageCircleQuestion,
  Landmark,
  ScrollText,
  BookMarked,
  Menu,
  X,
} from 'lucide-react';

const navItems = [
  { href: '/', labelEn: 'Home', labelKo: '홈', icon: Radar },
  { href: '/tracker', labelEn: 'Tracker', labelKo: '트래커', icon: Globe },
  { href: '/gallery', labelEn: 'Gallery', labelKo: '갤러리', icon: LayoutGrid },
  { href: '/ledger', labelEn: 'Ledger', labelKo: '원장', icon: BarChart3 },
  { href: '/forecast', labelEn: 'Forecast', labelKo: '예측', icon: Telescope },
  { href: '/lexicon', labelEn: 'Lexicon', labelKo: '어휘집', icon: BookOpen },
  { href: '/themes', labelEn: 'Themes', labelKo: '테마', icon: Layers },
  { href: '/ask', labelEn: 'Ask', labelKo: '질문', icon: MessageCircleQuestion },
  { href: '/diffusion', labelEn: 'Diffusion', labelKo: '확산', icon: Globe },
  { href: '/laws', labelEn: 'Laws', labelKo: '법령', icon: Landmark },
  { href: '/dossier/ai-basic-act', labelEn: 'AI Act dossier', labelKo: 'AI기본법', icon: Landmark },
  { href: '/methodology', labelEn: 'Method', labelKo: '방법론', icon: BookMarked },
  { href: '/cite', labelEn: 'Cite', labelKo: '인용', icon: ScrollText },
  { href: '/changelog', labelEn: 'Changelog', labelKo: '변경', icon: ScrollText },
];

// Mobile bottom-bar destinations: the four most-used, plus a "More" tab that
// opens the full drawer. Kept in sync with navItems so labels/icons match.
const bottomHrefs = ['/', '/tracker', '/gallery', '/ledger'];
const bottomItems = bottomHrefs.map((h) => navItems.find((n) => n.href === h)!);

function NavIcon({ icon: Icon, active }: { icon: typeof Radar; active: boolean }) {
  return (
    <Icon
      className={`w-[18px] h-[18px] shrink-0 transition-colors ${
        active ? 'text-ink-100' : 'text-ink-600'
      }`}
      strokeWidth={1.5}
    />
  );
}

export function SidebarNav() {
  const pathname = usePathname();
  const { isEnglish } = useLocale();
  const [mobileOpen, setMobileOpen] = useState(false);
  const sidebarRef = useRef<HTMLElement>(null);

  const isActive = useCallback(
    (href: string) => pathname === href || (pathname?.startsWith(href + '/') ?? false),
    [pathname],
  );

  // Focus trap for mobile drawer
  const trapFocus = useCallback((e: KeyboardEvent) => {
    if (!mobileOpen || !sidebarRef.current) return;
    const focusable = sidebarRef.current.querySelectorAll<HTMLElement>(
      'a[href], button, textarea, input[type="text"], input[type="radio"], input[type="checkbox"], select'
    );
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.key === 'Tab') {
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    if (e.key === 'Escape') {
      setMobileOpen(false);
    }
  }, [mobileOpen]);

  useEffect(() => {
    if (mobileOpen) {
      document.addEventListener('keydown', trapFocus);
      document.body.style.overflow = 'hidden';
      const firstLink = sidebarRef.current?.querySelector('a');
      firstLink?.focus();
    }
    return () => {
      document.removeEventListener('keydown', trapFocus);
      document.body.style.overflow = '';
    };
  }, [mobileOpen, trapFocus]);

  // Close mobile drawer on route change
  useEffect(() => {
    if (mobileOpen) setMobileOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return (
    <>
      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar — static rail on desktop, slide-in drawer on mobile */}
      <aside
        ref={sidebarRef}
        id="sidebar-nav"
        aria-hidden={!mobileOpen}
        className={`
          fixed lg:static inset-y-0 left-0 z-50 flex flex-col w-[232px]
          border-r border-ink-900/60 bg-vault-surface
          transition-transform duration-300 ease-out
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        {/* Brand */}
        <div className="flex items-center gap-2.5 h-14 px-3 border-b border-ink-900/60 shrink-0">
          <Link
            href="/"
            className="flex items-center gap-2.5 flex-1 min-w-0 hover:opacity-80 transition-opacity"
            onClick={() => setMobileOpen(false)}
          >
            <div className="w-8 h-8 rounded-lg bg-signal-primary/10 border border-signal-primary/20 flex items-center justify-center shrink-0">
              <Radar className="w-4.5 h-4.5 text-signal-primary" strokeWidth={2.5} />
            </div>
            <span className="font-display font-bold text-[15px] tracking-tight text-ink-100 truncate">
              PolicyEcho
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden btn btn-ghost p-2 min-h-[44px] min-w-[44px]"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Nav links */}
        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
          {navItems.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`
                  group flex items-center gap-3 rounded-md px-2.5 py-2 transition-colors duration-150 min-h-[40px]
                  ${active
                    ? 'bg-ink-800/50 text-ink-100'
                    : 'text-ink-400 hover:text-ink-100'
                  }
                `}
              >
                <NavIcon icon={item.icon} active={active} />
                <span className="text-sm leading-snug truncate">{isEnglish ? item.labelEn : item.labelKo}</span>
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Mobile bottom tab bar — persistent nav; "More" opens the full drawer */}
      <nav
        className="fixed bottom-0 inset-x-0 z-40 lg:hidden flex items-stretch border-t border-ink-900/60 bg-vault-surface/95 backdrop-blur-md backdrop-saturate-150 pb-[env(safe-area-inset-bottom)]"
        aria-label={isEnglish ? 'Primary' : '기본 탐색'}
      >
        {bottomItems.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex-1 flex flex-col items-center justify-center gap-1 py-2 min-h-[56px] transition-all duration-150 ease-out-strong active:scale-[0.94] ${
                active ? 'text-signal-primary' : 'text-ink-400 hover:text-ink-300'
              }`}
              aria-current={active ? 'page' : undefined}
            >
              <NavIcon icon={item.icon} active={active} />
              <span className="text-[10px] font-medium leading-none">{isEnglish ? item.labelEn : item.labelKo}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className={`flex-1 flex flex-col items-center justify-center gap-1 py-2 min-h-[56px] transition-all duration-150 ease-out-strong active:scale-[0.94] ${
            bottomItems.some((it) => isActive(it.href)) ? 'text-ink-400 hover:text-ink-300' : 'text-signal-primary'
          }`}
          aria-label={isEnglish ? 'More navigation' : '더 보기'}
          aria-expanded={mobileOpen}
          aria-controls="sidebar-nav"
        >
          <Menu className="w-[18px] h-[18px] shrink-0" strokeWidth={1.5} />
          <span className="text-[10px] font-medium leading-none">{isEnglish ? 'More' : '더보기'}</span>
        </button>
      </nav>
    </>
  );
}
