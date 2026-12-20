'use client';

import { useState, useEffect } from 'react';
import { useLocale } from '@/lib/locale-context';
import { Keyboard, X, CornerDownLeft, ArrowUp, ArrowDown } from 'lucide-react';

const shortcuts = [
  { keys: ['⌘', 'K'], actionEn: 'Open search', actionKo: '검색 열기' },
  { keys: ['↑'], actionEn: 'Previous result', actionKo: '이전 결과' },
  { keys: ['↓'], actionEn: 'Next result', actionKo: '다음 결과' },
  { keys: ['↵'], actionEn: 'Select item', actionKo: '항목 선택' },
  { keys: ['Esc'], actionEn: 'Close modal', actionKo: '모달 닫기' },
  { keys: ['Shift', '?'], actionEn: 'Show shortcuts', actionKo: '단축키 보기' },
  { keys: ['Tab'], actionEn: 'Navigate focus', actionKo: '포커스 이동' },
];

export function KeyboardShortcuts() {
  const [open, setOpen] = useState(false);
  const { isEnglish } = useLocale();

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.shiftKey && e.key === '?') {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
      if (e.key === 'Escape' && open) {
        setOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center px-4"
    >
      <div className="absolute inset-0 bg-ink-100/30" onClick={() => setOpen(false)} />
      <div className="relative w-full max-w-sm surface p-5"
      >
        <div className="flex items-center justify-between mb-4"
        >
          <h3 className="text-sm font-semibold text-ink-100 flex items-center gap-2"
          >
            <Keyboard className="w-4 h-4 text-signal-primary" />
            {isEnglish ? 'Keyboard Shortcuts' : '키보드 단축키'}
          </h3>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="p-1.5 rounded hover:bg-ink-800/60 text-ink-500 transition-colors"
            aria-label={isEnglish ? 'Close' : '닫기'}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2.5"
        >
          {shortcuts.map((s, i) => (
            <div key={i} className="flex items-center justify-between text-xs"
            >
              <span className="text-ink-400">{isEnglish ? s.actionEn : s.actionKo}</span>
              <div className="flex items-center gap-1"
              >
                {s.keys.map((k, ki) => (
                  <kbd
                    key={ki}
                    className="inline-flex items-center justify-center min-w-[1.5rem] h-5 px-1 rounded bg-ink-900/60 border border-ink-800/60 text-ink-300 font-mono text-xs font-semibold"
                  >
                    {k}
                  </kbd>
                ))}
              </div>
            </div>
          ))}
        </div>

        <p className="mt-4 text-xs text-ink-600 text-center"
        >
          {isEnglish ? 'Press Shift + ? anytime to toggle' : '언제든 Shift + ?를 눌러 토글'}
        </p>
      </div>
    </div>
  );
}
