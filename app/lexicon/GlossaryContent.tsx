'use client';

import { Suspense, useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Search } from 'lucide-react';
import { useLocale } from '@/lib/locale-context';
import {
  agendaLexicon,
  tacticLabels,
  TACTICS,
  searchLexicon,
  type Tactic,
} from '@/lib/agendaLexicon';

function LexiconContent() {
  const { isEnglish } = useLocale();
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get('q') ?? '';
  const initialTactic = searchParams.get('cat') ?? 'all';

  const [query, setQuery] = useState(initialQuery);
  const [activeTactic, setActiveTactic] = useState<Tactic | 'all'>(
    initialTactic === 'all' ? 'all' : (initialTactic as Tactic)
  );

  useEffect(() => {
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (activeTactic !== 'all') params.set('cat', activeTactic);
    const url = params.toString() ? `?${params.toString()}` : '';
    window.history.replaceState({}, '', `/lexicon${url}`);
  }, [query, activeTactic]);

  const filtered = useMemo(() => {
    let entries = query.trim() ? searchLexicon(query) : agendaLexicon;
    if (activeTactic !== 'all') {
      entries = entries.filter(e => e.tactic === activeTactic);
    }
    return entries;
  }, [query, activeTactic]);

  const grouped = useMemo(() => {
    return TACTICS
      .map(t => ({ tactic: t, entries: filtered.filter(e => e.tactic === t) }))
      .filter(g => g.entries.length > 0);
  }, [filtered]);

  return (
    <div className="pb-16 sm:pb-20" aria-labelledby="glossary">
      <div className="page">
        <div className="doc-section">
          <h2 id="glossary" className="section-title">{isEnglish ? 'Terms in global documents' : '글로벌 문서의 용어'}</h2>
          <p className="mt-1 mb-6 max-w-2xl text-sm text-ink-500">
            {isEnglish
              ? 'English terms that recur across global governance documents. Each entry gives the ordinary reading, what the term commits a policy to in use, and where it appears. Entries are grouped by rhetorical tactic.'
              : '글로벌 거버넌스 문서에 반복해서 나타나는 용어입니다. 항목마다 일반적인 의미, 실제 사용에서의 함의, 등장하는 곳을 적고 수사적 수법별로 묶었습니다.'}
          </p>
        </div>
      </div>

      <div className="page">
        <div className="relative max-w-xl">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={e => setQuery(e.target.value)}
            aria-label={isEnglish ? 'Search the dictionary' : '어휘집 검색'}
            placeholder={isEnglish ? 'Search terms and definitions' : '용어와 정의 검색'}
            className="field field-with-icon"
          />
        </div>

        <div className="mt-5 flex gap-x-5 overflow-x-auto border-b border-ink-800 scrollbar-hide" role="group" aria-label={isEnglish ? 'Tactic' : '수법'}>
          {(['all', ...TACTICS] as const).map(t => (
            <button key={t} type="button" aria-pressed={activeTactic === t} onClick={() => setActiveTactic(t)} className="tab">
              {t === 'all' ? (isEnglish ? 'All' : '전체') : isEnglish ? tacticLabels[t].en : tacticLabels[t].ko}
            </button>
          ))}
        </div>

        <p className="mt-3 text-sm text-ink-500" aria-live="polite">
          {query.trim()
            ? isEnglish ? `${filtered.length} of ${agendaLexicon.length} terms` : `${agendaLexicon.length}개 중 ${filtered.length}개 용어`
            : isEnglish ? `${filtered.length} terms` : `${filtered.length}개 용어`}
        </p>

        <div className="mt-10 space-y-16">
          {grouped.map(({ tactic, entries }) => (
            <section key={tactic} className="doc-section">
              <h2 className="section-title">{isEnglish ? tacticLabels[tactic].en : tacticLabels[tactic].ko}</h2>
              <p className="mt-1 max-w-2xl text-sm text-ink-500">
                {isEnglish ? tacticLabels[tactic].move_en : tacticLabels[tactic].move_ko}
              </p>

              <div className="ruled mt-5">
                {entries.map(entry => {
                  const example = isEnglish ? (entry.example_en ?? entry.example_ko) : (entry.example_ko ?? entry.example_en);
                  return (
                    <article key={entry.id} className="grid grid-cols-1 gap-x-10 gap-y-3 py-6 lg:grid-cols-[16rem_minmax(0,1fr)]">
                      <div>
                        <h3 className="font-display text-lg font-semibold leading-snug text-ink-100">{entry.term_en}</h3>
                        <p lang="ko" className="text-sm text-ink-400">{entry.term_ko}</p>
                        {entry.replaced_en && (
                          <p className="mt-1 text-sm text-ink-500">
                            {isEnglish ? 'Formerly: ' : '이전 용어: '}
                            {isEnglish ? entry.replaced_en : (entry.replaced_ko ?? entry.replaced_en)}
                          </p>
                        )}
                      </div>
                      <dl className="min-w-0 max-w-[44rem] space-y-3 text-readable text-ink-300">
                        <div>
                          <dt className="text-sm text-ink-500">{isEnglish ? 'Ordinary reading' : '일반적 의미'}</dt>
                          <dd>{isEnglish ? entry.surface_en : entry.surface_ko}</dd>
                        </div>
                        <div>
                          <dt className="text-sm text-ink-500">{isEnglish ? 'In policy use' : '정책에서의 함의'}</dt>
                          <dd className="text-ink-100">{isEnglish ? entry.encoded_en : entry.encoded_ko}</dd>
                        </div>
                        {example && (
                          <div>
                            <dt className="text-sm text-ink-500">{isEnglish ? 'Where it appears' : '나타나는 곳'}</dt>
                            <dd>{example}</dd>
                          </div>
                        )}
                        {entry.related_patterns && entry.related_patterns.length > 0 && (
                          <div className="flex flex-wrap gap-x-4 text-sm">
                            <dt className="text-ink-500">{isEnglish ? 'Patterns' : '패턴'}</dt>
                            {entry.related_patterns.map(pid => (
                              <dd key={pid}><Link href={`/pattern/${pid}`} className="text-link">{pid}</Link></dd>
                            ))}
                          </div>
                        )}
                        {entry.sources && entry.sources.length > 0 && (
                          <div className="flex flex-wrap gap-x-4 text-sm">
                            <dt className="text-ink-500">{isEnglish ? 'Sources' : '출처'}</dt>
                            {entry.sources.map(src => (
                              <dd key={src.url}>
                                <a href={src.url} target="_blank" rel="noopener noreferrer" className="text-link">{src.label}</a>
                              </dd>
                            ))}
                          </div>
                        )}
                      </dl>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        {filtered.length === 0 && (
          <p className="ruled py-6 text-ink-400">
            {isEnglish ? 'No terms match. Try another word or clear the tactic filter.' : '일치하는 용어가 없습니다. 다른 단어를 쓰거나 필터를 해제하세요.'}
          </p>
        )}
      </div>
    </div>
  );
}

export default function GlossaryContent() {
  return (
    <Suspense>
      <LexiconContent />
    </Suspense>
  );
}
