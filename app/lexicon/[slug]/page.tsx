import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import PageHeader from '@/components/PageHeader';
import { Spread, TextStatusLabel } from '@/components/Facing';
import { passageStatus } from '@/lib/text-status';
import { DICTIONARY, VERDICT_LABEL, corpusSize, countWord, passageFor, type DictionaryWord } from '@/lib/dictionary';

export function generateStaticParams() {
  return DICTIONARY.map((w) => ({ slug: w.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const w = DICTIONARY.find((d) => d.slug === slug);
  if (!w) return {};
  return {
    title: `${w.word} “${w.english}” | Dictionary | PolicyEcho`,
    description: `${w.standfirst} How often Korean laws and agencies use it, with the sentences.`,
  };
}

/** PDF extraction left spaces before punctuation; the words are unchanged. */
const tidy = (s: string) => s.replace(/\s+([,.)’”])/g, '$1').replace(/([(‘“])\s+/g, '$1');

function Marked({ text, pattern }: { text: string; pattern: RegExp }): ReactNode {
  const re = new RegExp(pattern.source, 'g');
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    const at = m.index ?? 0;
    out.push(text.slice(last, at));
    out.push(
      <mark key={at} className="mark-korean">
        <span>{m[0]}</span>
      </mark>
    );
    last = at + m[0].length;
  }
  out.push(text.slice(last));
  return out;
}

function CountTable({ w }: { w: DictionaryWord }) {
  const cols = [{ word: w.word, count: countWord(w.pattern) }, ...w.alternatives.map((a) => ({ word: a.word, count: countWord(a.pattern) }))];
  const rows: { label: string; key: 'law' | 'agency' | 'documents'; strong?: boolean }[] = [
    { label: 'Laws, decrees, notices and treaties', key: 'law' },
    { label: 'Agency announcements and web pages', key: 'agency' },
    { label: 'Documents that use it', key: 'documents', strong: true },
  ];
  return (
    <table className="w-full max-w-[52rem] border-collapse text-left">
      <thead>
        <tr className="border-y border-ink-700 text-sm text-ink-500">
          <th scope="col" className="py-2 pr-4 font-normal">In the official Korean texts we quote</th>
          {cols.map((c, i) => (
            <th key={c.word} scope="col" lang="ko" className={`w-14 py-2 pl-2 sm:pl-3 text-right font-normal sm:w-24 ${i === 0 ? 'text-ink-100' : ''}`}>
              {c.word}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.key} className="border-b border-ink-800">
            <th scope="row" className={`py-3 pr-4 text-left ${r.strong ? 'font-semibold text-ink-100' : 'font-normal text-ink-300'}`}>{r.label}</th>
            {cols.map((c, i) => (
              <td key={c.word} className={`py-3 pl-2 sm:pl-3 text-right text-lg font-mono-num ${i === 0 || r.strong ? 'text-ink-100' : 'text-ink-300'} ${r.strong ? 'font-semibold' : ''}`}>
                {c.count[r.key]}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default async function DictionaryEntryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const index = DICTIONARY.findIndex((d) => d.slug === slug);
  if (index < 0) notFound();
  const w = DICTIONARY[index];
  const size = corpusSize();
  const next = DICTIONARY[(index + 1) % DICTIONARY.length];

  return (
    <div className="pb-8">
      <PageHeader crumb={w.word} lang="ko" parent={{ href: '/lexicon', label: 'Dictionary' }} title={`${w.word} “${w.english}”`}>
        <p>{w.standfirst}</p>
      </PageHeader>

      <section aria-labelledby="counts" className="page pb-14">
        <div className="doc-section">
          <h2 id="counts" className="section-title">How often each word is used</h2>
          <div className="mt-5">
            <CountTable w={w} />
          </div>
          <p className="mt-4 max-w-[44rem] text-sm text-ink-500">
            Counted in {size.law} passages from {size.lawDocuments} laws and other legal texts, and {size.agency} passages from {size.agencyDocuments} agency documents,
            that PolicyEcho quotes. They were chosen because they match a global text, so they are not a sample of all Korean policy writing.
            Our own summaries are not counted.
          </p>
        </div>
      </section>

      <section aria-labelledby="examples" className="leaf-run pb-6">
        <Spread
          rule
          className="pt-4"
          left={<h2 id="examples" className="section-title">Where it appears</h2>}
          right={<p className="text-sm text-ink-500 lg:pt-2">The sentences as published, with the word marked.</p>}
          sides="loose"
        />
        <Spread
          className="max-lg:!hidden pt-6"
          left={<p className="border-t border-ink-800 pt-3 text-sm text-ink-500">Our translation</p>}
          centre={<p className="border-t border-ink-800 pt-3 text-sm text-ink-500">Our reading</p>}
          right={<p className="border-t border-ink-800 pt-3 text-sm text-ink-500">Korean source</p>}
        />
        {w.examples.map((e) => {
          const p = passageFor(e);
          if (!p) return null;
          const marked = e.verdict === 'plain' || e.verdict === 'both' ? new RegExp(`${w.pattern.source}|${w.alternatives.map((a) => a.pattern.source).join('|')}`) : w.pattern;
          return (
            <Spread
              key={`${e.patternId}-${e.excerpt}`}
              className="pt-7 pb-1"
              left={
                <>
                  <p className="text-readable text-ink-100">“{e.english}”</p>
                  <p className="mt-1 text-sm text-ink-500">{e.note}</p>
                </>
              }
              centre={<span className="font-semibold text-ink-100">{VERDICT_LABEL[e.verdict]}</span>}
              right={
                <>
                  <p lang="ko" className="facing-text text-ink-100">
                    <Marked text={tidy(e.excerpt)} pattern={marked} />
                  </p>
                  <p className="mt-1 text-sm text-ink-500">
                    <a href={p.url} target="_blank" rel="noopener noreferrer" className="text-link">{e.source.en}</a>
                    {' · '}
                    <Link href={`/pattern/${e.patternId}`} className="text-link">pattern</Link>
                  </p>
                  <TextStatusLabel status={passageStatus(p.text)} isEnglish className="mt-0.5" />
                </>
              }
            />
          );
        })}
      </section>

      <div className="page pt-10">
        <div className="border-t border-ink-700 pt-4 max-w-[44rem] text-ink-300">
          <p>The count shows that writers had a choice. It does not show why they chose one word.</p>
          <p className="mt-4 text-sm text-ink-500">
            A passage counts as a law when it comes from the national law site and reads as a provision. Passages from other official sites count as agency texts.
            “A choice” means we think the plain word would fit the sentence; “a fixed name” means the word is part of a name or title.
          </p>
          <p className="mt-6 flex flex-wrap gap-x-6 gap-y-2">
            <Link href="/lexicon" className="text-link">All dictionary entries</Link>
            <Link href={`/lexicon/${next.slug}`} className="text-link">
              Next entry: <span lang="ko">{next.word}</span> “{next.english}”
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
