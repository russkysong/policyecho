'use client';

import { useEffect, useState } from 'react';
import { useLocale } from '@/lib/locale-context';
import { SOURCE_REPO } from '@/lib/source-repo';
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

  const rail = (
    <>
      <TrustRailBlock title={isEnglish ? 'Feed' : '피드'}>
        <a href="/feed.xml" className="text-link">RSS</a>
      </TrustRailBlock>
      {latest && (
        <TrustRailBlock title={isEnglish ? 'Latest entry' : '최근 항목'}>
          <p className="text-ink-500 font-mono-num">{latest.date}</p>
          <a href={`#${latest.date}`} className="text-link">{latest.title}</a>
        </TrustRailBlock>
      )}
      <TrustRailBlock title={isEnglish ? 'Full history' : '전체 이력'}>
        <a className="text-link" href={SOURCE_REPO} target="_blank" rel="noopener noreferrer">
          russkysong/policyecho
        </a>
        <span className="text-ink-500">{isEnglish ? ' on GitHub' : ' (GitHub)'}</span>
      </TrustRailBlock>
    </>
  );

  return (
    <TrustPageLayout
      crumb={isEnglish ? 'Changelog' : '변경 로그'}
      title={isEnglish ? 'Changelog' : '변경 로그'}
      rail={rail}
    >
      {entries.map((e) => (
        <section key={e.date + e.title} id={e.date} className="doc-section scroll-mt-20">
          <p className="text-sm text-ink-500 font-mono-num">{e.date}</p>
          <h2 className="section-title mb-3">{e.title}</h2>
          <ul className="list-disc space-y-1.5 pl-5 text-readable text-ink-300">
            {e.items.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </section>
      ))}
    </TrustPageLayout>
  );
}
