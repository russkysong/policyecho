'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Download } from 'lucide-react';
import { useLocale } from '@/lib/locale-context';
import type { EnrichedPattern } from '@/lib/pattern-enrichment';
import { agendaLexicon } from '@/lib/agendaLexicon';
import { triggerDownload } from '@/lib/download';
import { countUse } from '@/lib/usage-counts';
import EvidenceQA from '@/components/EvidenceQA';
import LinkageEvidence, { hasLinkage } from '@/components/LinkageEvidence';
import DiffusionArrow from '@/components/DiffusionArrow';
import CopyCitation from '@/components/CopyCitation';
import AgendaArcView from '@/components/AgendaArcView';
import { gapLabel, langOf, Spread, TextStatusLabel } from '@/components/Facing';
import { EVIDENCE_LABELS } from '@/lib/confidence-tier';
import { facingTitle } from '@/lib/facing-title';
import { highlightPaired, pairLetter } from '@/lib/highlight-paired';
import { sourceSide } from '@/lib/source-side';
import { passageReference, passageStatus, sideTextStatus } from '@/lib/text-status';

/** Display-ready semantic neighbor, resolved at build time in page.tsx. */
export type SemanticNeighborDisplay = {
  id: string;
  score: number;
  topic: string;
  categoryLabelEn: string;
  categoryLabelKo: string;
};

/** Only the relationship fields this page renders — the full PatternRelationship
    (sharedKeywords etc.) was ~14KB of dead weight per page. Built in page.tsx. */
export type RelatedDisplay = {
  sourceId: string;
  targetId: string;
  sourceTopic: string;
  targetTopic: string;
  sharedAgendaTags: string[];
  similarityScore: number;
};

/** Pre-resolved dyadic chip for a related pattern. The full dyadicPairs array
    (~25KB) stays server-side; page.tsx projects just the pairs this page shows. */
export type RelatedDyadic = {
  otherId: string;
  conditionalProbability: number;
  diffusionType: string;
};

/** The pattern after this one in its policy area, strongest evidence first. */
export type NextPattern = {
  position: number;
  areaCount: number;
  next: { id: string; left: string; right: string; tier: string } | null;
};

type EchoStrength = { score: number; factors: { name: string; value: number; max: number }[] };

type PatternDetailClientProps = {
  id: string;
  pattern: EnrichedPattern | null;
  evidenceBrief?: ReactNode;
  verificationNotes?: string[];
  related?: RelatedDisplay[];
  relatedDyadics?: RelatedDyadic[];
  semanticNeighbors?: SemanticNeighborDisplay[];
  echoStrength?: EchoStrength;
  nextPattern?: NextPattern;
  categoryLabelEn?: string;
  categoryLabelKo?: string;
  globalArchived?: string;
  koreanArchived?: string;
  globalArchivedMatch?: 'exact' | 'adjacent';
  koreanArchivedMatch?: 'exact' | 'adjacent';
  markdownEn?: string | null;
  markdownKo?: string | null;
};

const CONCEPT_METHOD: Record<string, string> = {
  ngram: 'n-gram',
  'keyword-boost': 'keyword',
  'length-match': 'length',
};

type Concept = { global: string; korean: string; method?: string };

/** Each matched term faces its counterpart, with the letter that marks both in the texts. */
function ConceptRows({ concepts, lettered }: { concepts: Concept[]; lettered: boolean }) {
  return concepts.map((c, i) => (
    <Spread
      key={i}
      className="spread-tight py-1.5"
      left={<p className="break-words">{lettered && <span className="pair-letter mr-2 lg:hidden">{pairLetter(i)}</span>}{c.global}</p>}
      centre={lettered && <span className="pair-letter text-[1.0625rem] leading-[1.65rem] max-lg:hidden">{pairLetter(i)}</span>}
      right={
        <p lang={langOf(c.korean)} className="break-words">
          {c.korean}
          {c.method && <span className="ml-2 text-sm text-ink-500">({CONCEPT_METHOD[c.method] ?? c.method})</span>}
        </p>
      }
    />
  ));
}

type Passage = { text: string; ref?: string; url?: string };

function PassageList({ passages, isEnglish }: { passages: Passage[]; isEnglish: boolean }) {
  return passages.map((q, i) => {
    const status = passageStatus(q.text);
    const reference = passageReference(q.ref, q.text, q.url);
    return (
      <div key={i} className={i > 0 ? 'mt-6' : ''}>
        <TextStatusLabel status={status} isEnglish={isEnglish} />
        <blockquote className="mt-1">
          <p lang={langOf(q.text)} className="facing-text !text-[1.0625rem] break-words">{q.text}</p>
        </blockquote>
        {(reference || q.url) && (
          <p lang={langOf(reference)} className="mt-1.5 text-sm text-ink-500">
            {q.url
              ? <a href={q.url} target="_blank" rel="noopener noreferrer" className="text-link">{reference || q.url}</a>
              : reference}
          </p>
        )}
      </div>
    );
  });
}

/** Quoted provisions first, two a side; the rest open on request. */
function Passages({ passages, isEnglish }: { passages: Passage[]; isEnglish: boolean }) {
  const ordered = [...passages].sort(
    (a, b) => Number(passageStatus(b.text) === 'quotation') - Number(passageStatus(a.text) === 'quotation'),
  );
  const rest = ordered.slice(2);
  return (
    <>
      <PassageList passages={ordered.slice(0, 2)} isEnglish={isEnglish} />
      {rest.length > 0 && (
        <details className="mt-5">
          <summary className="cursor-pointer text-link">
            {isEnglish ? `${rest.length} more passage${rest.length === 1 ? '' : 's'}` : `구절 ${rest.length}개 더 보기`}
          </summary>
          <div className="mt-5"><PassageList passages={rest} isEnglish={isEnglish} /></div>
        </details>
      )}
    </>
  );
}

function SourceItem({ label, url, archived, archiveMatch, isEnglish }: {
  label: string;
  url: string;
  archived?: string;
  archiveMatch?: 'exact' | 'adjacent';
  isEnglish: boolean;
}) {
  const adjacent = archiveMatch === 'adjacent';
  return (
    <li>
      <a href={url} target="_blank" rel="noopener noreferrer" lang={langOf(label)} className="text-link break-words">{label}</a>
      {archived && (
        <>
          {' '}
          <a
            href={archived}
            target="_blank"
            rel="noopener noreferrer"
            title={adjacent
              ? (isEnglish ? 'Wayback snapshot of a related topic page (not this exact URL)' : '이 URL이 아닌 관련 주제 페이지의 웨이백 스냅샷')
              : (isEnglish ? 'Archived snapshot of this URL (Wayback Machine)' : '이 URL의 아카이브 스냅샷 (웨이백 머신)')}
            className="whitespace-nowrap text-sm text-ink-500 hover:text-signal-primary hover:underline"
          >
            ({adjacent ? (isEnglish ? 'related archive' : '관련 아카이브') : (isEnglish ? 'archived copy' : '아카이브')})
          </a>
        </>
      )}
    </li>
  );
}

const LEAVES = [
  { id: 'texts', en: 'Compare the texts', ko: '본문 비교' },
  { id: 'sources', en: 'Open the sources', ko: '출처 열기' },
  { id: 'grade', en: 'See how it was graded', ko: '등급 근거 보기' },
  { id: 'next', en: 'Read the next pattern', ko: '다음 패턴 읽기' },
] as const;

/** Foot of a leaf: turn back, where you are, turn on. */
function PageTurn({ leaf, isEnglish }: { leaf: 0 | 1 | 2; isEnglish: boolean }) {
  const back = LEAVES[leaf - 1];
  const on = LEAVES[leaf + 1];
  const link = 'inline-flex min-h-[2.75rem] items-center gap-2 hover:text-signal-primary';
  return (
    <nav
      aria-label={isEnglish ? `Turn the page from ${LEAVES[leaf].en.toLowerCase()}` : '페이지 넘기기'}
      className="page-turn mx-auto flex max-w-[80rem] items-center justify-between gap-4 px-5 pb-16 pt-10 lg:grid lg:grid-cols-[minmax(0,1fr)_var(--gutter)_minmax(0,1fr)] lg:px-[var(--margin)] lg:pb-24 lg:pt-12"
    >
      <span>
        {back && (
          <a href={`#${back.id}`} className={`${link} text-ink-500`}>
            <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden />
            <span className="max-sm:sr-only">{isEnglish ? back.en : back.ko}</span>
          </a>
        )}
      </span>
      <span className="text-sm text-ink-500 lg:text-center">{isEnglish ? `${leaf + 1} of 4` : `4쪽 중 ${leaf + 1}쪽`}</span>
      <span className="lg:text-right">
        <a href={`#${on.id}`} className={`${link} text-[1.125rem] font-semibold`}>
          {isEnglish ? on.en : on.ko}
          <ArrowRight className="h-4 w-4 shrink-0" aria-hidden />
        </a>
      </span>
    </nav>
  );
}

function More({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="group border-b border-ink-800">
      <summary className="flex min-h-[3.25rem] cursor-pointer list-none items-center justify-between gap-4 py-2.5 hover:text-signal-primary [&::-webkit-details-marker]:hidden">
        <span className="text-[1.125rem] font-semibold">{title}</span>
        <span aria-hidden className="text-[1.25rem] leading-none text-ink-500 group-open:rotate-45">+</span>
      </summary>
      <div className="pb-10 pt-2 [&_.doc-section]:border-t-0 [&_.doc-section]:pt-0">{children}</div>
    </details>
  );
}

export default function PatternDetailClient({
  id,
  pattern,
  evidenceBrief,
  verificationNotes = [],
  related = [],
  relatedDyadics = [],
  semanticNeighbors = [],
  echoStrength = { score: 0, factors: [] },
  nextPattern,
  categoryLabelEn = '',
  categoryLabelKo = '',
  globalArchived,
  koreanArchived,
  globalArchivedMatch,
  koreanArchivedMatch,
  markdownEn,
  markdownKo,
}: PatternDetailClientProps) {
  const { isEnglish } = useLocale();

  if (!pattern) {
    return (
      <div className="min-h-[calc(100dvh-3.5rem)] flex items-center justify-center">
        <div className="text-center">
          <p className="text-ink-600 text-sm mb-4">{isEnglish ? 'Pattern not found' : '패턴을 찾을 수 없습니다'}</p>
          <Link href="/tracker" className="text-ink-600 hover:text-signal-primary text-sm">{isEnglish ? 'All patterns' : '전체 패턴'}</Link>
        </div>
      </div>
    );
  }

  const categoryLabel = isEnglish ? categoryLabelEn : categoryLabelKo;
  const relatedGlossaryTerms = agendaLexicon.filter(term =>
    term.related_patterns?.includes(id)
  );

  // ── Helpers ──
  function hostLabel(url: string): string {
    try {
      const u = new URL(url);
      return u.hostname.replace(/^www\./, '');
    } catch {
      return url.slice(0, 35);
    }
  }

  // ── Methodology enrichments (pre-computed in data layer) ──
  const suggestedConcepts = pattern.suggestedConcepts;

  const globalText = pattern.echoData?.original.text ?? pattern.globalText;
  const koreanText = pattern.echoData?.echo.text ?? pattern.koreanText;
  const globalPassages = pattern.quoteBank?.global ?? [];
  const koreanPassages = pattern.quoteBank?.korean ?? [];

  const title = facingTitle(pattern);
  const citeAs = { id, title: pattern.echoTitle || pattern.topic, dateText: pattern.yearRange || pattern.date };
  const timeline = pattern.echoTimeline;
  const origin = (pattern.echoOrigin.length > 0 ? pattern.echoOrigin : pattern.agendaTags).join(', ');
  const tierLabel = (isEnglish ? EVIDENCE_LABELS.tier[pattern.confidenceTier].en : EVIDENCE_LABELS.tier[pattern.confidenceTier].ko).split(' — ')[0];
  const graded = pattern.confidence > 0 || pattern.matchedConcepts.length > 0;

  const recorded = pattern.echoSources.map((src, i) => ({ ...src, side: sourceSide(src, i, pattern.echoOrigin.length) }));
  const sourcesOn = (side: 'global' | 'korean') => {
    const own = recorded.filter((src) => src.side === side);
    if (own.length > 0) return own;
    return side === 'global'
      ? [{ label: hostLabel(pattern.globalSource), url: pattern.globalSource, archived: globalArchived, archiveMatch: globalArchivedMatch }]
      : [{ label: pattern.koreanSourceLabelKo || hostLabel(pattern.koreanSource), url: pattern.koreanSource, archived: koreanArchived, archiveMatch: koreanArchivedMatch }];
  };

  const card = pattern.evidenceScorecard;
  const lang = isEnglish ? 'en' : 'ko';
  const cosine = pattern.semanticDiffusion.method === 'multilingual-embedding' ? pattern.semanticDiffusion.rawCosine : undefined;
  const findings = [
    {
      label: isEnglish ? 'Wording' : '표현',
      text: `${EVIDENCE_LABELS.semantic[card.semantic][lang]}${cosine ? (isEnglish ? `; multilingual similarity ${cosine.toFixed(3)}` : `; 다국어 유사도 ${cosine.toFixed(3)}`) : ''}.`,
    },
    { label: isEnglish ? 'Timing' : '시점', text: `${EVIDENCE_LABELS.temporal[card.temporal][lang]}.` },
    { label: isEnglish ? 'Connection' : '연결', text: `${EVIDENCE_LABELS.linkage[card.linkage][lang]}.` },
  ];
  const ends = [
    { side: 'global' as const, point: timeline?.global },
    { side: 'korean' as const, point: timeline?.korean },
  ].filter((e) => e.point);
  if ((timeline?.lagYears ?? 0) < 0) ends.reverse();

  const scoreGuide = isEnglish
    ? [
        { term: 'Confidence', def: 'A–D grade set by fixed rules from semantic, temporal and linkage evidence.' },
        { term: 'Record completeness', def: 'Metadata completeness. Rewards verified sources, paired links, explicit dates, keyword diversity and origin tags.' },
        { term: 'Vocabulary overlap', def: 'Heuristic score for tokens shared between the global and Korean texts. Reflects loanwords and repeated terms, not meaning across languages.' },
      ]
    : [
        { term: '신뢰도', def: '의미·시점·연결 증거에 고정된 규칙을 적용해 정한 등급(A–D).' },
        { term: '기록 충실도', def: '메타데이터 완성도 점수. 검증된 출처, 쌍 링크, 명시적 날짜, 키워드 다양성, 기원 태그를 반영합니다.' },
        { term: '어휘 중복도', def: '글로벌·한국 텍스트 간 공유 토큰을 측정하는 경험적 점수. 외래어와 반복 용어를 반영하며, 언어 간 의미는 측정하지 않습니다.' },
      ];

  return (
    <div>
      {/* ═══════ LEAF 1: THE TEXTS ═══════ */}
      <section id="texts" className="scroll-mt-20">
        <nav className="page flex flex-wrap items-center gap-x-2 pb-5 pt-6 text-sm text-ink-500 lg:pt-8" aria-label={isEnglish ? 'Breadcrumb' : '이동 경로'}>
          <Link href="/tracker" className="hover:text-signal-primary hover:underline underline-offset-4">{isEnglish ? 'All patterns' : '전체 패턴'}</Link>
          {categoryLabel && (
            <>
              <span aria-hidden>/</span>
              <Link href={`/tracker?category=${pattern.echoCategory}`} className="hover:text-signal-primary hover:underline underline-offset-4">{categoryLabel}</Link>
            </>
          )}
          <span aria-hidden>/</span>
          <span>{id}</span>
        </nav>

        <div className="leaf-run">
        <Spread
          rule
          sides="named"
          className="pt-7 pb-2 lg:pt-9"
          left={
            <>
              <h1 lang={langOf(title.left)} className="facing-title break-words">{title.left}</h1>
              <p className="mt-4 text-ink-500">{[origin, timeline?.global?.dateLabel ?? timeline?.global?.year].filter(Boolean).join(', ')}</p>
            </>
          }
          centre={
            <>
              <span className="text-[1.375rem] font-semibold leading-[1.5] text-ink-100">
                <span className="lg:hidden">{isEnglish ? 'Tier ' : ''}</span>{graded ? pattern.confidenceTier : '–'}
              </span>
              <span>{graded ? tierLabel : (isEnglish ? 'Not yet graded' : '등급 대기')}</span>
              <span>{gapLabel(timeline?.lagYears, isEnglish)}</span>
            </>
          }
          right={
            <>
              <p lang={langOf(title.right)} className="facing-title break-words">{title.right}</p>
              <p className="mt-4 text-ink-500">
                {[title.agency, timeline?.korean?.dateLabel ?? timeline?.korean?.year].filter(Boolean).join(', ')}
              </p>
            </>
          }
        />

        <Spread
          className="pt-9 pb-12 lg:pt-12 lg:pb-16"
          left={
            <>
              <TextStatusLabel status={sideTextStatus(globalText, globalPassages)} isEnglish={isEnglish} />
              <p lang={langOf(globalText)} className="facing-text facing-text-lg mt-2">
                {highlightPaired(globalText, pattern.matchedConcepts, 'global', 'mark-global')}
              </p>
            </>
          }
          right={
            <>
              <TextStatusLabel status={sideTextStatus(koreanText, koreanPassages)} isEnglish={isEnglish} />
              <p lang={langOf(koreanText)} className="facing-text facing-text-lg mt-2">
                {highlightPaired(koreanText, pattern.matchedConcepts, 'korean', 'mark-korean')}
              </p>
            </>
          }
        />

        {pattern.matchedConcepts.length > 0 && (
          <div className="pb-12 lg:pb-16">
            <Spread
              rule
              sides="loose"
              className="pb-2"
              left={<h2 className="facing-head pt-4">{isEnglish ? 'Matched wording' : '대응하는 표현'}</h2>}
              right={<p className="text-sm text-ink-500 lg:pt-5">{isEnglish ? 'Where a pair appears in the summaries above, both sides carry its letter.' : '위 요약에 나오는 쌍에는 양쪽에 같은 글자를 붙였습니다.'}</p>}
            />
            <ConceptRows concepts={pattern.matchedConcepts} lettered />
          </div>
        )}

        {suggestedConcepts.length > 0 && pattern.matchedConcepts.length < 3 && (
          <div className="pb-12 lg:pb-16">
            <Spread
              rule
              sides="loose"
              className="pb-2"
              left={<h2 className="facing-head pt-4">{isEnglish ? 'Suggested by software' : '자동 제안'}</h2>}
              right={<p className="text-sm text-ink-500 lg:pt-5">{isEnglish ? 'Pairs aligned automatically. Leads only; they do not count towards the grade.' : '자동으로 맞춘 쌍입니다. 단서일 뿐 등급에 반영되지 않습니다.'}</p>}
            />
            <ConceptRows concepts={suggestedConcepts} lettered={false} />
          </div>
        )}

        {globalPassages.length + koreanPassages.length > 0 && (
          <div>
            <Spread
              rule
              className="pb-5 max-lg:[&>.leaf-r]:hidden"
              left={<h2 className="facing-head pt-4">{isEnglish ? 'Passages from the sources' : '출처의 구절'}</h2>}
              right={<p lang="ko" className="facing-head pt-4">출처의 구절</p>}
            />
            <Spread
              className="pb-2"
              left={<Passages passages={globalPassages} isEnglish={isEnglish} />}
              right={<Passages passages={koreanPassages} isEnglish={isEnglish} />}
            />
          </div>
        )}

        {!graded && (
          <Spread className="pt-10" left={
            <p className="text-ink-400">
              {isEnglish
                ? 'This pattern has been identified and sourced, but its wording has not been matched or graded yet. The source links below work.'
                : '이 패턴은 식별되고 출처가 확보되었으나 표현 대조와 등급 평가는 아직 이루어지지 않았습니다. 아래 출처 링크는 유효합니다.'}
            </p>
          } />
        )}
        <PageTurn leaf={0} isEnglish={isEnglish} />
        </div>
      </section>

      {/* ═══════ LEAF 2: THE SOURCES ═══════ */}
      <section id="sources" className="leaf-run scroll-mt-20">
        <Spread
          rule
          className="pb-6 max-lg:[&>.leaf-r]:hidden"
          left={<h2 className="facing-title pt-6 !text-[2rem] lg:!text-[2.375rem]">{isEnglish ? 'Primary sources' : '1차 출처'}</h2>}
          right={<p lang="ko" className="facing-title pt-6 lg:!text-[2rem]">1차 출처</p>}
        />
        <aside className="spread" aria-label={isEnglish ? 'Primary sources' : '1차 출처'}>
          {(['global', 'korean'] as const).map((side) => (
            <div key={side} className={side === 'global' ? 'leaf-l' : 'leaf-r leaf-ko'}>
              <h3 className="text-ink-500">{side === 'global' ? (isEnglish ? 'Global' : '글로벌') : (isEnglish ? 'Korean' : '한국')}</h3>
              <ul className="mt-2 space-y-2.5">
                {sourcesOn(side).map((src, i) => (
                  <SourceItem key={i} label={src.label || hostLabel(src.url)} url={src.url} archived={src.archived} archiveMatch={src.archiveMatch} isEnglish={isEnglish} />
                ))}
              </ul>
            </div>
          ))}
        </aside>
        <Spread className="pt-10" left={
          <button
            onClick={() => {
              const md = isEnglish ? markdownEn : markdownKo;
              if (!md) return;
              triggerDownload(`policyecho-${id}.md`, md, 'text/markdown');
              countUse('file_saved', { kind: 'md' });
            }}
            className="btn btn-secondary"
          >
            <Download className="h-3.5 w-3.5" aria-hidden />
            {isEnglish ? 'Save this record as a text file' : '이 기록을 텍스트 파일로 저장'}
          </button>
        } right={<div className="lg:pt-2"><CopyCitation pattern={citeAs} /></div>} />
        <PageTurn leaf={1} isEnglish={isEnglish} />
      </section>

      {/* ═══════ LEAF 3: THE GRADE ═══════ */}
      <section id="grade" className="scroll-mt-20">
        <div className="leaf-run">
        <Spread
          rule
          sides="loose"
          className="pb-12 lg:pb-16"
          left={
            <>
              <h2 className="facing-title pt-6 !text-[2rem] lg:!text-[2.375rem]">{isEnglish ? 'For the link' : '연결을 뒷받침하는 근거'}</h2>
              <dl className="mt-5 space-y-3">
                {findings.map((f) => (
                  <div key={f.label}>
                    <dt className="inline font-semibold">{f.label}. </dt>
                    <dd className="inline text-ink-300">{f.text}</dd>
                  </div>
                ))}
              </dl>
            </>
          }
          centre={
            <span className="pt-2 text-[1.375rem] font-semibold text-ink-100 lg:pt-[2.1rem]">
              <span className="lg:hidden">{isEnglish ? 'Tier ' : ''}</span>{graded ? pattern.confidenceTier : '–'}
            </span>
          }
          right={
            <>
              <h2 className="facing-title !text-[2rem] lg:pt-6 lg:!text-[2.375rem]">{isEnglish ? 'Against it' : '다른 가능성'}</h2>
              {card.alternativeExplanations.length > 0 ? (
                <ul className="mt-5 space-y-3 text-ink-300">
                  {card.alternativeExplanations.map((explanation, i) => <li key={i}>{explanation}</li>)}
                </ul>
              ) : (
                <p className="mt-5 text-ink-500">{isEnglish ? 'No other explanation is recorded.' : '기록된 다른 설명이 없습니다.'}</p>
              )}
              <p className="mt-5 text-sm text-ink-500">
                {isEnglish ? 'Wording, timing and connection are judged separately. ' : '표현·시점·연결을 각각 평가합니다. '}
                <Link href="/methodology" className="text-link">{isEnglish ? 'What tiers A to D mean' : 'A–D등급의 뜻'}</Link>
              </p>
            </>
          }
        />

        {ends.length > 0 && (
          <div className="pb-12 lg:pb-16">
            <Spread
              rule
              className="pb-3"
              left={<h2 className="facing-head pt-4">{isEnglish ? 'Which came first' : '어느 쪽이 먼저였나'}</h2>}
            />
            {ends.map(({ side, point }) => {
              const entry = (
                <a href={point!.url} target="_blank" rel="noopener noreferrer" className="text-link break-words">
                  {isEnglish ? point!.labelEn : point!.labelKo}
                </a>
              );
              return (
                <Spread
                  key={side}
                  className="spread-dated py-2"
                  left={side === 'global' ? entry : undefined}
                  centre={<span className="font-semibold text-ink-100">{point!.dateLabel || point!.year}</span>}
                  right={side === 'korean' ? entry : undefined}
                />
              );
            })}
            {(timeline?.firstKoreanMention || timeline?.raw) && (
              <Spread
                className="pt-2"
                left={timeline.raw && <p className="break-words text-sm text-ink-500">{isEnglish ? 'Dates as recorded: ' : '기록된 날짜: '}{timeline.raw}</p>}
                right={timeline.firstKoreanMention && <p className="text-sm text-ink-500">{isEnglish ? 'First mention in Korea: ' : '국내 최초 언급: '}{timeline.firstKoreanMention}</p>}
              />
            )}
          </div>
        )}

        {pattern.agendaArc && <AgendaArcView arc={pattern.agendaArc} isEnglish={isEnglish} />}
        </div>

        <div className="page">
          <div className="border-t border-ink-100">
            <h2 className="facing-head pb-2 pt-4">{isEnglish ? 'More on this record' : '기록 더 보기'}</h2>
            {evidenceBrief && <More title={isEnglish ? 'Evidence brief' : '증거 요약'}>{evidenceBrief}</More>}
            <More title={isEnglish ? 'Questions about this evidence' : '증거에 대한 질문'}>
              <EvidenceQA pattern={pattern} verificationNotes={verificationNotes} globalArchived={globalArchived} koreanArchived={koreanArchived} />
            </More>
            {hasLinkage(pattern) && (
              <More title={isEnglish ? 'People, citations and consultations' : '인물·인용·협의'}><LinkageEvidence pattern={pattern} /></More>
            )}
            {(pattern.influenceMechanism.length > 0 || pattern.similarityHint) && (
              <More title={isEnglish ? 'How the idea travelled' : '전파 방식'}>
                <p>{pattern.influenceMechanism.join(', ')}</p>
                {pattern.similarityHint && (
                  <p className="mt-1 text-ink-500">{isEnglish ? 'Similarity type: ' : '유사성 유형: '}{pattern.similarityHint}</p>
                )}
                {pattern.softLawType && (
                  <p className="mt-1 text-ink-500">{isEnglish ? 'Instrument: ' : '규범 유형: '}{pattern.softLawType}</p>
                )}
                {pattern.echoData?.notes && <p className="mt-3 max-w-[42rem] text-ink-400">{pattern.echoData.notes}</p>}
              </More>
            )}
            {pattern.diffusion && (
              <More title={isEnglish ? 'The same rule in neighbouring countries' : '주변국의 같은 규범'}><DiffusionArrow diffusion={pattern.diffusion} /></More>
            )}
            {pattern.semanticDiffusion.alignedSentences && pattern.semanticDiffusion.alignedSentences.length > 0 && (
              <More title={isEnglish ? 'Sentences closest in meaning' : '의미가 가장 가까운 문장'}>
                <p className="max-w-[42rem] text-sm text-ink-500">{pattern.semanticDiffusion.methodNote}</p>
                <div className="ruled mt-4">
                  {pattern.semanticDiffusion.alignedSentences.slice(0, 3).map((pair, i) => (
                    <div key={i} className="grid gap-x-10 gap-y-2 py-3 md:grid-cols-2">
                      <p>{pair.global}</p>
                      <p lang={langOf(pair.korean)} className="max-md:border-l max-md:border-ink-700 max-md:pl-4">{pair.korean}</p>
                    </div>
                  ))}
                </div>
              </More>
            )}
            <More title={isEnglish ? 'How complete the record is' : '기록 충실도'}>
              <dl className="max-w-[42rem] space-y-3">
                {echoStrength.factors.map((f) => (
                  <div key={f.name} className="grid items-center gap-x-6 gap-y-1 sm:grid-cols-[13rem_1fr]">
                    <dt className="text-ink-400">{f.name}</dt>
                    <dd className="h-1.5 bg-ink-900" aria-label={`${f.value} of ${f.max}`}>
                      <div className="h-full bg-ink-400" style={{ width: `${Math.round((f.value / f.max) * 100)}%` }} />
                    </dd>
                  </div>
                ))}
              </dl>
              <dl className="mt-8 max-w-[42rem] space-y-3">
                {scoreGuide.map((g) => (
                  <div key={g.term}>
                    <dt className="inline font-semibold">{g.term}. </dt>
                    <dd className="inline text-ink-400">{g.def}</dd>
                  </div>
                ))}
              </dl>
            </More>
            {(relatedGlossaryTerms.length > 0 || pattern.relatedKeywords.length > 0) && (
              <More title={isEnglish ? 'Dictionary entries and keywords' : '사전 항목과 키워드'}>
                {relatedGlossaryTerms.length > 0 && (
                  <ul className="mb-4 space-y-1.5">
                    {relatedGlossaryTerms.map((term) => (
                      <li key={term.id}>
                        <Link href={`/lexicon?q=${encodeURIComponent(term.term_en)}`} className="text-link">{term.term_en}</Link>
                        <span lang="ko" className="ml-3 text-ink-500">{term.term_ko}</span>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="text-ink-400">{pattern.relatedKeywords.join(', ')}</p>
              </More>
            )}
          </div>
        </div>
        <PageTurn leaf={2} isEnglish={isEnglish} />
      </section>

      {/* ═══════ LEAF 4: THE NEXT PATTERN ═══════ */}
      <section id="next" className="scroll-mt-20">
        <Spread
          rule
          sides="loose"
          className="pb-12 lg:pb-16"
          left={
            <>
              <p className="pt-5 text-ink-500">{isEnglish ? `Next in ${categoryLabel}` : `${categoryLabel} 다음 패턴`}</p>
              {nextPattern?.next ? (
                <h2 className="facing-title mt-1 !text-[1.75rem] lg:!text-[2.125rem]">
                  <Link href={`/pattern/${nextPattern.next.id}`} className="group hover:text-signal-primary">
                    {nextPattern.next.left}
                    <ArrowRight className="ml-3 inline h-6 w-6 align-[-0.05em]" aria-hidden />
                  </Link>
                </h2>
              ) : (
                <h2 className="facing-title mt-1 !text-[1.75rem]">
                  <Link href="/tracker" className="hover:text-signal-primary">{isEnglish ? 'All patterns' : '전체 패턴'}</Link>
                </h2>
              )}
            </>
          }
          centre={nextPattern?.next && (
            <>
              <span className="text-[1.375rem] font-semibold text-ink-100 lg:pt-4">
                <span className="lg:hidden">{isEnglish ? 'Tier ' : ''}</span>{nextPattern.next.tier}
              </span>
              <span>{isEnglish ? `${nextPattern.position % nextPattern.areaCount + 1} of ${nextPattern.areaCount}` : `${nextPattern.areaCount}건 중 ${nextPattern.position % nextPattern.areaCount + 1}`}</span>
            </>
          )}
          right={
            <>
              <p className="text-ink-500 lg:pt-5">
                {isEnglish ? 'Strongest evidence first. ' : '근거가 강한 순서입니다. '}
                <Link href={`/tracker?category=${pattern.echoCategory}`} className="text-link">
                  {isEnglish ? `All of ${categoryLabel}` : `${categoryLabel} 전체`}
                </Link>
              </p>
              {nextPattern?.next && (
                <p lang={langOf(nextPattern.next.right)} className="facing-title mt-1 !text-[1.75rem] lg:!text-[2.125rem]">{nextPattern.next.right}</p>
              )}
            </>
          }
        />
        {(related.length > 0 || semanticNeighbors.length > 0) && (
          <Spread
            rule
            sides="loose"
            className="pb-16 lg:pb-24"
            left={related.length > 0 && (
              <>
                <h2 className="facing-head pt-4">{isEnglish ? 'Same subject' : '같은 주제'}</h2>
                <ul className="mt-3 space-y-3">
                  {related.slice(0, 8).map((rel) => {
                    const otherId = rel.sourceId === id ? rel.targetId : rel.sourceId;
                    const dyadic = relatedDyadics.find((d) => d.otherId === otherId);
                    return (
                      <li key={`${rel.sourceId}-${rel.targetId}`} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-5">
                        <Link href={`/pattern/${otherId}`} className="text-link justify-self-start">{rel.sourceId === id ? rel.targetTopic : rel.sourceTopic}</Link>
                        <span className="font-mono-num text-ink-500" title={[isEnglish ? 'Shared tags and keywords' : '공유 태그·키워드', dyadic && `P(B|A) = ${Math.round(dyadic.conditionalProbability * 100)}%, ${dyadic.diffusionType}`].filter(Boolean).join('. ')}>{Math.round(rel.similarityScore * 100)}%</span>
                        <span className="text-sm text-ink-500">
                          {rel.sharedAgendaTags.join(', ')}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
            right={semanticNeighbors.length > 0 && (
              <>
                <h2 className="facing-head pt-4">{isEnglish ? 'Closest in meaning' : '의미가 가까운 패턴'}</h2>
                <ul className="mt-3 space-y-3">
                  {semanticNeighbors.map((n) => (
                    <li key={n.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-5">
                      <Link href={`/pattern/${n.id}`} className="text-link justify-self-start">{n.topic}</Link>
                      <span className="font-mono-num text-ink-500" title={isEnglish ? 'Cosine similarity' : '코사인 유사도'}>{n.score.toFixed(2)}</span>
                      <span className="text-sm text-ink-500">{isEnglish ? n.categoryLabelEn : n.categoryLabelKo}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-sm text-ink-500">{isEnglish ? 'Measured by a language model, not checked by hand.' : '언어 모델이 계산한 값이며 사람이 확인한 것은 아닙니다.'}</p>
              </>
            )}
          />
        )}
      </section>
    </div>
  );
}
