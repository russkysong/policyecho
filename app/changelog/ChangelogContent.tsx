'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useLocale } from '@/lib/locale-context';
import TrustPageLayout, { TrustRailBlock } from '@/components/TrustPageLayout';

type Entry = { date: string; title: string; items: string[] };

export default function ChangelogContent() {
  const { isEnglish } = useLocale();
  const [entries, setEntries] = useState<Entry[]>([]);

  useEffect(() => {
    fetch('/changelog.json')
      .then((r) => r.json())
      .then((d: Entry[]) => setEntries(d))
      .catch(() => setEntries([]));
  }, []);

  const latest = entries[0];

  const breadcrumb = (
    <nav className="flex items-center gap-2 text-xs mb-5">
      <Link href="/" className="text-ink-500 hover:text-signal-primary">{isEnglish ? 'Home' : '홈'}</Link>
      <span className="text-ink-800">/</span>
      <span className="text-ink-500">{isEnglish ? 'Changelog' : '변경 로그'}</span>
    </nav>
  );

  const title = (
    <h1 className="text-3xl font-extrabold text-ink-100 tracking-tight">
      {isEnglish ? 'Changelog' : '변경 로그'}
    </h1>
  );

  const rail = (
    <>
      <TrustRailBlock title="RSS">
        <a href="/feed.xml" className="text-xs font-mono text-signal-primary hover:underline">
          /feed.xml
        </a>
      </TrustRailBlock>

      {latest && (
        <TrustRailBlock title={isEnglish ? 'Latest' : '최근'}>
          <p className="text-[11px] font-mono text-ink-500 mb-0.5">{latest.date}</p>
          <a href={`#${latest.date}`} className="text-xs text-ink-300 hover:text-signal-primary leading-snug">
            {latest.title}
          </a>
        </TrustRailBlock>
      )}

      <TrustRailBlock title={isEnglish ? 'Full history' : '전체 이력'}>
        <p className="text-xs text-ink-400 leading-snug mb-2">
          {isEnglish ? 'Full history on Codeberg.' : '전체 이력은 Codeberg에 있습니다.'}
        </p>
        <a
          className="text-xs text-signal-primary hover:underline"
          href="https://codeberg.org/russkysong/policyecho"
          target="_blank"
          rel="noopener noreferrer"
        >
          russkysong/policyecho
        </a>
      </TrustRailBlock>
    </>
  );

  return (
    <TrustPageLayout breadcrumb={breadcrumb} title={title} rail={rail}>
      {!entries.length ? (
        <div className="h-40 animate-pulse surface-elevated rounded-xl" />
      ) : (
        <div className="space-y-8">
          {entries.map((e) => (
            <section key={e.date + e.title} id={e.date} className="scroll-mt-20">
              <div className="text-[11px] font-mono text-ink-500 mb-1">{e.date}</div>
              <h2 className="text-lg font-semibold text-ink-100 mb-2">{e.title}</h2>
              <ul className="list-disc pl-5 text-sm text-ink-300 space-y-1">
                {e.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
      <p className="mt-10 text-xs text-ink-500">
        {isEnglish ? 'Full history lives in git on Codeberg.' : '전체 이력은 Codeberg git에 있습니다.'}{' '}
        <a
          className="text-signal-primary hover:underline"
          href="https://codeberg.org/russkysong/policyecho"
          target="_blank"
          rel="noopener noreferrer"
        >
          russkysong/policyecho
        </a>
      </p>
    </TrustPageLayout>
  );
}
