'use client';

import { useEffect } from 'react';
import { COUNTS_ON, countUse, sectionOf } from '@/lib/usage-counts';

const SETTLED_MS = 1500;

/** Counts searches and opened sources for the whole site from one place. */
export function UsageCounts() {
  useEffect(() => {
    if (!COUNTS_ON) return;
    const searched = new Set<string>();
    let timer: ReturnType<typeof setTimeout> | undefined;

    function onInput(e: Event) {
      const field = e.target;
      if (!(field instanceof HTMLInputElement) || field.type !== 'search') return;
      clearTimeout(timer);
      if (field.value.trim().length < 2) return;
      timer = setTimeout(() => {
        const section = sectionOf(window.location.pathname);
        if (searched.has(section)) return;
        searched.add(section);
        countUse('search_used', {});
      }, SETTLED_MS);
    }

    function onClick(e: MouseEvent) {
      if (e.button > 1 || !(e.target instanceof Element)) return;
      const link = e.target.closest<HTMLAnchorElement>('main a[href]');
      if (!link || !/^https?:$/.test(link.protocol) || link.host === window.location.host) return;
      countUse('source_opened', { site: link.hostname });
    }

    document.addEventListener('input', onInput);
    document.addEventListener('click', onClick);
    document.addEventListener('auxclick', onClick);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('input', onInput);
      document.removeEventListener('click', onClick);
      document.removeEventListener('auxclick', onClick);
    };
  }, []);

  return null;
}
