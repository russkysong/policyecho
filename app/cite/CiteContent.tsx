'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useLocale } from '@/lib/locale-context';
import { usePatternList } from '@/lib/use-pattern-list';
import { Copy, Check } from 'lucide-react';
import TrustPageLayout, { TrustRailBlock } from '@/components/TrustPageLayout';

function siteBibtex(): string {
  return `@misc{policyecho,
  title        = {PolicyEcho: Soft-law to Korean-law Forensic Echo Tracker},
  author       = {{russkysong}},
  howpublished = {\\url{https://policyecho.russkysong.com/}},
  year         = {2026},
  note         = {Curated echo patterns with primary sources; hypotheses, not causation}
}`;
}

function patternBibtex(id: string, title: string, year?: string): string {
  const y = (year || '2026').match(/\d{4}/)?.[0] || '2026';
  const key = `policyecho-${id}`.replace(/[^a-zA-Z0-9-]/g, '');
  const safeTitle = title.replace(/[{}]/g, '');
  return `@misc{${key},
  title        = {${safeTitle}},
  author       = {{PolicyEcho}},
  howpublished = {\\url{https://policyecho.russkysong.com/pattern/${id}}},
  year         = {${y}},
  note         = {Echo pattern; verify primary sources before reuse}
}`;
}

function CopyBlock({ text, label }: { text: string; label: string }) {
  const [ok, setOk] = useState(false);
  return (
    <div className="relative">
      <pre className="text-xs font-mono text-ink-300 bg-ink-950/50 border border-ink-800 rounded-lg p-4 overflow-x-auto whitespace-pre-wrap">
        {text}
      </pre>
      <button
        type="button"
        className="absolute top-2 right-2 btn btn-ghost text-xs inline-flex items-center gap-1 min-h-[36px]"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setOk(true);
            setTimeout(() => setOk(false), 1500);
          } catch {
            /* ignore */
          }
        }}
        aria-label={label}
      >
        {ok ? <Check className="w-3.5 h-3.5 text-signal-success" /> : <Copy className="w-3.5 h-3.5" />}
        {ok ? 'OK' : 'Copy'}
      </button>
    </div>
  );
}

export default function CiteContent() {
  const { isEnglish } = useLocale();
  const { patterns, loading } = usePatternList();
  const [q, setQ] = useState('cbdc-1');

  const pick = useMemo(() => {
    const id = q.trim();
    return patterns.find((p) => p.id === id) || patterns.find((p) => p.id.includes(id)) || patterns[0];
  }, [patterns, q]);

  const prose = isEnglish
    ? 'PolicyEcho. Soft-law to Korean-law Forensic Echo Tracker. https://policyecho.russkysong.com/ (accessed 9 Sep 2026).'
    : 'PolicyEcho. Soft-law → 한국법 포렌식 에코 트래커. https://policyecho.russkysong.com/ (2026-09-09 접속).';

  const bib = siteBibtex();

  const breadcrumb = (
    <nav className="flex items-center gap-2 text-xs mb-5">
      <Link href="/" className="text-ink-500 hover:text-signal-primary">{isEnglish ? 'Home' : '홈'}</Link>
      <span className="text-ink-800">/</span>
      <span className="text-ink-500">{isEnglish ? 'Cite' : '인용'}</span>
    </nav>
  );

  const title = (
    <h1 className="text-3xl sm:text-4xl font-extrabold text-ink-100 tracking-tight mb-4">
      {isEnglish ? 'How to cite PolicyEcho' : 'PolicyEcho 인용 방법'}
    </h1>
  );

  const intro = (
    <p className="text-ink-400 text-sm leading-relaxed">
      {isEnglish
        ? 'Always open the primary sources linked on each pattern. Cite the site for the corpus; cite a pattern page for a specific dyad.'
        : '각 패턴의 1차 출처를 반드시 확인하세요. 코퍼스는 사이트를, 특정 쌍은 패턴 페이지를 인용합니다.'}
    </p>
  );

  const rail = (
    <>
      <TrustRailBlock title={isEnglish ? 'Site BibTeX' : '사이트 BibTeX'}>
        <pre className="text-[10px] font-mono text-ink-400 bg-ink-950/50 border border-ink-800 rounded-lg p-2.5 overflow-x-auto whitespace-pre-wrap max-h-40">
          {bib}
        </pre>
        <button
          type="button"
          className="mt-2 btn btn-ghost text-xs w-full justify-center"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(bib);
            } catch {
              /* ignore */
            }
          }}
        >
          {isEnglish ? 'Copy BibTeX' : 'BibTeX 복사'}
        </button>
      </TrustRailBlock>

      <TrustRailBlock title={isEnglish ? 'Rule of thumb' : '원칙'}>
        <p className="text-xs text-ink-400 leading-snug">
          {isEnglish
            ? 'Always open primary sources. PolicyEcho is a map, not a substitute for the instrument.'
            : '항상 1차 출처를 여세요. PolicyEcho는 지도이며 원문을 대체하지 않습니다.'}
        </p>
      </TrustRailBlock>

      <Link href="/methodology" className="text-xs text-signal-primary hover:underline inline-block pt-1 border-t border-ink-800/60 w-full">
        {isEnglish ? 'Read methodology →' : '방법론 읽기 →'}
      </Link>
    </>
  );

  return (
    <TrustPageLayout breadcrumb={breadcrumb} title={title} intro={intro} rail={rail}>
      <section className="mb-10 space-y-3">
        <h2 className="text-lg font-semibold text-ink-100">{isEnglish ? 'Site (prose)' : '사이트 (본문)'}</h2>
        <CopyBlock text={prose} label="Copy prose citation" />
        <h2 className="text-lg font-semibold text-ink-100 mt-6">BibTeX</h2>
        <CopyBlock text={bib} label="Copy site BibTeX" />
      </section>

      <section className="mb-10 space-y-3">
        <h2 className="text-lg font-semibold text-ink-100">{isEnglish ? 'Per-pattern BibTeX' : '패턴별 BibTeX'}</h2>
        <label className="block text-xs text-ink-500 mb-1">{isEnglish ? 'Pattern id' : '패턴 id'}</label>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="w-full rounded-lg border border-ink-800 bg-ink-950/40 px-3 py-2 text-sm text-ink-100 font-mono"
          placeholder="cbdc-1"
        />
        {loading && !patterns.length ? (
          <div className="h-24 animate-pulse surface-elevated rounded-lg" />
        ) : pick ? (
          <>
            <p className="text-sm text-ink-400">
              <Link href={`/pattern/${pick.id}`} className="text-signal-primary hover:underline">
                {pick.echoTitle || pick.topic}
              </Link>
            </p>
            <CopyBlock
              text={patternBibtex(pick.id, pick.echoTitle || pick.topic, pick.yearRange || pick.date)}
              label="Copy pattern BibTeX"
            />
          </>
        ) : (
          <p className="text-sm text-ink-500">{isEnglish ? 'Pattern not found.' : '패턴 없음.'}</p>
        )}
      </section>

      <Link href="/methodology" className="text-sm text-signal-primary hover:underline">
        {isEnglish ? 'Read methodology →' : '방법론 읽기 →'}
      </Link>
    </TrustPageLayout>
  );
}
