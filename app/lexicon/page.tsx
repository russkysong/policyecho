import Link from 'next/link';
import PageHeader from '@/components/PageHeader';
import { Spread } from '@/components/Facing';
import { DICTIONARY, countWord, corpusSize } from '@/lib/dictionary';
import GlossaryContent from './GlossaryContent';

export default function DictionaryPage() {
  const size = corpusSize();
  const words = DICTIONARY.map((w) => {
    const c = countWord(w.pattern);
    return {
      ...w,
      total: c.law + c.agency,
      alternatives: w.alternatives.map((a) => {
        const ac = countWord(a.pattern);
        return { word: a.word, total: ac.law + ac.agency };
      }),
    };
  });

  return (
    <div>
      <PageHeader crumb="Dictionary" title="Dictionary of policy words">
        <p>
          Two parts. The first counts English words borrowed into Korean policy writing where a plain Korean word exists, in the official texts we quote. The second explains English terms that recur in global documents.
        </p>
      </PageHeader>

      <section aria-labelledby="borrowed" className="leaf-run pb-16 lg:pb-24">
        <Spread
          rule
          sides="loose"
          className="pt-4"
          left={<h2 id="borrowed" className="section-title">Borrowed words in Korean policy</h2>}
          right={
            <p className="max-w-[30rem] text-sm text-ink-500 lg:pt-1.5">
              Uses in {size.law + size.agency} official Korean passages: {size.law} from laws and {size.agency} from agency documents. Four words have enough sentences for an entry so far.
            </p>
          }
        />
        <Spread
          className="max-lg:!hidden pt-6"
          left={<p className="border-t border-ink-800 pt-3 text-sm text-ink-500">English word</p>}
          centre={<p className="border-t border-ink-800 pt-3 text-sm text-ink-500">Uses</p>}
          right={<p className="border-t border-ink-800 pt-3 text-sm text-ink-500">Borrowed into Korean, and the plain words</p>}
        />
        {words.map((w) => (
          <Spread
            key={w.slug}
            className="spread-tight pt-6 lg:pt-7"
            left={
              <Link href={`/lexicon/${w.slug}`} className="group block">
                <span className="font-display text-[1.75rem] leading-tight text-ink-100 group-hover:text-signal-primary lg:text-[2rem]">{w.english}</span>
              </Link>
            }
            centre={<span className="font-mono-num text-lg text-ink-100 lg:pt-2">{w.total}</span>}
            right={
              <>
                <Link href={`/lexicon/${w.slug}`} lang="ko" className="font-display text-[1.75rem] leading-tight text-ink-100 hover:text-signal-primary lg:text-[2rem]">
                  {w.word}
                </Link>
                <p className="mt-1 text-sm text-ink-500">
                  <span className="lg:hidden">{w.total} uses, against </span>
                  <span className="max-lg:hidden">Against </span>
                  {w.alternatives.map((a, i) => (
                    <span key={a.word}>
                      <span lang="ko">{a.word}</span> {a.total}
                      {i < w.alternatives.length - 1 ? ', ' : ''}
                    </span>
                  ))}
                </p>
              </>
            }
          />
        ))}
        <Spread
          className="pt-8"
          sides="loose"
          left={<p className="max-w-[30rem] text-sm text-ink-500">The counts show that writers had a choice. They do not show why they chose one word.</p>}
        />
      </section>

      <GlossaryContent />
    </div>
  );
}
