'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { FileSearch, ExternalLink, Download, Sparkles, Zap, AlertCircle, ClipboardList, History } from 'lucide-react';
import { useLocale } from '@/lib/locale-context';
import type { EnrichedPattern } from '@/lib/pattern-enrichment';
import { agendaLexicon } from '@/lib/agendaLexicon';
import { triggerDownload } from '@/lib/download';
import EvidenceQA from '@/components/EvidenceQA';

import EvidenceScorecard from '@/components/EvidenceScorecard';
import LinkageEvidence from '@/components/LinkageEvidence';
import TierBadge from '@/components/TierBadge';
import DiffusionArrow from '@/components/DiffusionArrow';
import AgendaArcView from '@/components/AgendaArcView';
import EchoTimeline from '@/components/EchoTimeline';
import { highlightPaired } from '@/lib/highlight-paired';
// methodology data is now pre-computed in EnrichedPattern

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
  categoryLabelEn?: string;
  categoryLabelKo?: string;
  globalArchived?: string;
  koreanArchived?: string;
  globalArchivedMatch?: 'exact' | 'adjacent';
  koreanArchivedMatch?: 'exact' | 'adjacent';
  markdownEn?: string | null;
  markdownKo?: string | null;
};

function SuggestedConceptRow({ concept }: { concept: { global: string; korean: string; score: number; method: string } }) {
  const methodLabel: Record<string, string> = {
    ngram: 'N-gram',
    'keyword-boost': 'Keyword',
    'length-match': 'Length',
  };
  return (
    <div className="grid gap-2 py-4 border-b border-ink-800/60 last:border-0 sm:grid-cols-[minmax(0,1fr)_auto_auto_minmax(0,1fr)] sm:items-start sm:gap-4">
      <div className="text-sm sm:text-[0.9375rem] text-ink-300 leading-relaxed">{concept.global}</div>
      <div className="flex items-center gap-2 text-ink-600 sm:flex-col sm:gap-1">
        <span className="text-[11px] font-mono text-ink-600 uppercase">{methodLabel[concept.method] ?? concept.method}</span>
        <span className="text-sm font-mono sm:hidden">↓</span>
      </div>
      <div className="hidden text-ink-600 text-sm mt-0.5 font-mono sm:block">→</div>
      <div className="text-sm sm:text-[0.9375rem] text-ink-300 leading-relaxed">{concept.korean}</div>
    </div>
  );
}

function ConceptRow({ concept }: { concept: { global: string; korean: string } }) {
  return (
    <div className="grid gap-2 py-4 border-b border-ink-800/60 last:border-0 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-start sm:gap-4">
      <div className="text-sm sm:text-[0.9375rem] text-ink-300 leading-relaxed">{concept.global}</div>
      <div className="text-ink-600 text-sm font-mono sm:mt-0.5">
        <span className="sm:hidden">↓</span>
        <span className="hidden sm:inline">→</span>
      </div>
      <div className="text-sm sm:text-[0.9375rem] text-ink-300 leading-relaxed">{concept.korean}</div>
    </div>
  );
}

function SourceRow({
  icon, label, url, archived, archiveMatch, isEnglish,
}: {
  icon: string;
  label: string;
  url: string;
  archived?: string;
  archiveMatch?: 'exact' | 'adjacent';
  isEnglish: boolean;
}) {
  const arch = archived;
  const adjacent = archiveMatch === 'adjacent';
  const archTitle = adjacent
    ? (isEnglish
      ? 'Wayback snapshot of a related topic page (not this exact URL)'
      : '이 URL이 아닌 관련 주제 페이지의 웨이백 스냅샷')
    : (isEnglish ? 'Archived snapshot of this URL (Wayback Machine)' : '이 URL의 아카이브 스냅샷 (웨이백 머신)');
  const archLabel = adjacent
    ? (isEnglish ? 'related archive' : '관련 아카이브')
    : (isEnglish ? 'archived' : '아카이브');
  return (
    <div className="flex flex-wrap items-center gap-3 p-4 rounded-xl border border-ink-800/60 hover:border-ink-600 hover:bg-ink-800/30 transition-all group sm:flex-nowrap sm:gap-4">
      <span className="text-sm text-ink-600">{icon}</span>
      <a href={url} target="_blank" rel="noopener noreferrer"
        className="min-w-0 flex-1 text-sm sm:text-[0.9375rem] text-ink-500 group-hover:text-signal-primary transition-colors break-words sm:truncate">{label}</a>
      {arch && (
        <a href={arch} target="_blank" rel="noopener noreferrer"
          title={archTitle}
          className="shrink-0 inline-flex items-center gap-1 text-[11px] text-ink-600 hover:text-signal-primary transition-colors">
          <History className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{archLabel}</span>
        </a>
      )}
      <ExternalLink className="w-3.5 h-3.5 text-ink-700 shrink-0" />
    </div>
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
          <p className="text-ink-600 font-mono text-sm mb-4">{isEnglish ? 'Pattern not found' : '패턴을 찾을 수 없습니다'}</p>
          <Link href="/tracker" className="text-ink-600 hover:text-signal-primary text-sm">{isEnglish ? '← Back to tracker' : '← 트래커로 돌아가기'}</Link>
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

  const originN = Math.max(1, pattern.echoOrigin.length || 1);
  const globalLinks = (pattern.echoSources.length > 0
    ? pattern.echoSources.filter((src, i) => src.side ? src.side === 'global' : i < originN)
    : [{ label: hostLabel(pattern.globalSource), url: pattern.globalSource }]
  ).slice(0, 4);
  const koreanLinks = (
    pattern.echoSources.length > originN
      ? pattern.echoSources.filter((src, i) => src.side ? src.side === 'korean' : i >= originN)
      : [{
          label: pattern.koreanSourceLabelKo || hostLabel(pattern.koreanSource),
          url: pattern.koreanSource,
        }]
  ).slice(0, 4);

  return (
    <div className="min-h-[calc(100dvh-3.5rem)]">
      <header className="px-4 sm:px-6 py-6 lg:py-10 max-w-7xl mx-auto">
        <nav className="flex items-center gap-2 text-xs text-ink-600 mb-7">
          <Link href="/" className="hover:text-signal-primary">{isEnglish ? 'Home' : '홈'}</Link>
          <span>/</span>
          <Link href="/tracker" className="hover:text-signal-primary">{isEnglish ? 'Tracker' : '트래커'}</Link>
          <span>/</span>
          <span className="text-ink-500">#{id}</span>
        </nav>

        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="badge badge-muted font-mono uppercase">{categoryLabel}</span>
              {pattern.sourceVerified && pattern.confidenceTier === 'A' && (
                <span className="badge badge-success">✓ verified</span>
              )}
              {pattern.softLawType && <span className="badge badge-muted">{pattern.softLawType}</span>}
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-ink-100 tracking-tight leading-tight">{pattern.echoTitle || pattern.topic}</h1>
            {pattern.koreanAgency.length > 0 && (
              <p className="text-ink-500 text-sm mt-3 font-mono leading-relaxed">{pattern.koreanAgency.join(', ')}</p>
            )}
          </div>
          <div className="flex items-center gap-6 shrink-0">
            {pattern.confidence > 0 ? (
              <div className="text-center">
                <TierBadge tier={pattern.confidenceTier} showLabel className="text-xs px-2.5 py-1.5" />
                <div className="text-[11px] text-ink-500 font-mono uppercase mt-2">{isEnglish ? 'Evidence tier' : '증거 등급'}</div>
              </div>
            ) : (
              <div className="text-center">
                <div className="text-2xl font-bold text-signal-warning font-mono-num">—</div>
                <div className="text-[11px] text-ink-600 font-mono uppercase mt-1">{isEnglish ? 'Pending' : '대기 중'}</div>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-16 sm:pb-20">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_15.5rem] xl:grid-cols-[minmax(0,1fr)_17rem] lg:gap-8 items-start">
        <div className="min-w-0 space-y-6 sm:space-y-8">
        <EvidenceScorecard pattern={pattern} />
        {pattern.echoTimeline && (pattern.echoTimeline.global || pattern.echoTimeline.korean) && (
          <EchoTimeline timeline={pattern.echoTimeline} isEnglish={isEnglish} />
        )}
        {evidenceBrief}
        <EvidenceQA pattern={pattern} verificationNotes={verificationNotes} globalArchived={globalArchived} koreanArchived={koreanArchived} />
        {pattern.quoteBank && ((pattern.quoteBank.global?.length ?? 0) + (pattern.quoteBank.korean?.length ?? 0) > 0) && (
          <section className="surface-elevated p-4 sm:p-6 lg:p-7">
            <h2 className="text-base font-semibold text-ink-100 mb-2">
              {isEnglish ? 'Quote bank' : '인용 구문'}
            </h2>
            <p className="text-sm text-ink-500 mb-5 leading-relaxed">
              {isEnglish
                ? 'Short verbatim anchors from the global instrument and Korean law/policy — not a full stenogram.'
                : '글로벌 규범과 한국 법령·정책에서 뽑은 짧은 원문 앵커입니다. 전문 녹취가 아닙니다.'}
            </p>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-3">
                <span className="text-[11px] font-mono uppercase text-ink-600">{isEnglish ? 'Global' : '글로벌'}</span>
                {(pattern.quoteBank.global ?? []).map((q, i) => (
                  <blockquote key={`g-${i}`} className="rounded-xl border border-ink-800/60 p-4 text-sm text-ink-300 leading-relaxed">
                    <p className="italic border-l-2 border-signal-primary/40 pl-3">{q.text}</p>
                    <footer className="mt-3 flex flex-wrap items-center gap-2 text-[11px] font-mono text-ink-600">
                      {q.ref && <span>{q.ref}</span>}
                      {q.url && (
                        <a href={q.url} target="_blank" rel="noopener noreferrer" className="text-signal-primary hover:underline">
                          source
                        </a>
                      )}
                    </footer>
                  </blockquote>
                ))}
              </div>
              <div className="space-y-3">
                <span className="text-[11px] font-mono uppercase text-ink-600">{isEnglish ? 'Korean' : '한국'}</span>
                {(pattern.quoteBank.korean ?? []).map((q, i) => (
                  <blockquote key={`k-${i}`} className="rounded-xl border border-ink-800/60 p-4 text-sm text-ink-300 leading-relaxed">
                    <p className="italic border-l-2 border-signal-secondary/40 pl-3">{q.text}</p>
                    <footer className="mt-3 flex flex-wrap items-center gap-2 text-[11px] font-mono text-ink-600">
                      {q.ref && <span>{q.ref}</span>}
                      {q.url && (
                        <a href={q.url} target="_blank" rel="noopener noreferrer" className="text-signal-primary hover:underline">
                          source
                        </a>
                      )}
                    </footer>
                  </blockquote>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Pending Curation Banner */}
        {pattern.confidence === 0 && (
          <div className="rounded-xl border border-signal-warning/20 bg-signal-warning/5 p-4 flex items-start gap-3">
            <AlertCircle className="w-4 h-4 text-signal-warning shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-ink-200">
                {isEnglish ? 'Flagged for additional curation' : '추가 큐레이션 대상'}
              </p>
              <p className="text-sm text-ink-500 mt-1 leading-relaxed">
                {isEnglish
                  ? 'This pattern has been identified and sourced, but formal concept alignment and confidence scoring are still pending editorial review. The source links below remain valid and clickable.'
                  : '이 패턴은 식별되고 출처가 확보되었으나, 개념 정렬 및 신뢰도 평가는 편집 검토를 기다리고 있습니다. 아래 출처 링크는 계속 유효합니다.'}
              </p>
            </div>
          </div>
        )}

        {/* Matched Concepts */}
        {pattern.matchedConcepts.length > 0 && (
          <section className="surface-elevated p-4 sm:p-6 lg:p-7">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
              <h2 className="text-base font-semibold text-ink-100">{isEnglish ? 'Matched Concepts' : '매칭 개념'}</h2>
              <span className="text-xs text-ink-600 font-mono">{pattern.matchedConcepts.length} pairs</span>
            </div>
            <div className="hidden gap-0 sm:grid sm:grid-cols-[1fr_auto_1fr] mb-3">
              <span className="text-[11px] font-mono text-ink-600 uppercase">Global</span>
              <span />
              <span className="text-[11px] font-mono text-ink-600 uppercase">{isEnglish ? 'Korean Echo' : '한국 패턴'}</span>
            </div>
            {pattern.matchedConcepts.map((mc, i) => <ConceptRow key={i} concept={mc} />)}
          </section>
        )}

        {/* Suggested Concepts (auto-alignment) — shown when few curated matches exist */}
        {suggestedConcepts.length > 0 && pattern.matchedConcepts.length < 3 && (
          <section className="surface-elevated p-4 sm:p-6 lg:p-7 border-l-2 border-signal-secondary/40">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-signal-secondary" />
                <h2 className="text-base font-semibold text-ink-100">{isEnglish ? 'Suggested Concepts' : '제안 개념'}</h2>
              </div>
              <span className="text-xs text-ink-600 font-mono">{suggestedConcepts.length} {isEnglish ? 'suggested' : '제안'}</span>
            </div>
            <p className="text-sm text-ink-500 mb-4 leading-relaxed">
              {isEnglish
                ? 'Auto-aligned concept pairs surfaced by our Concept Suggester engine. Shown as supplementary leads — the curated matches above are the authoritative set.'
                : '컨셉 서제스터 엔진에 의해 표면화된 자동 정렬 개념 쌍입니다. 보조 리드로 표시되며, 위의 큐레이션된 매치가 공식 세트입니다.'}
            </p>
            <div className="hidden gap-0 sm:grid sm:grid-cols-[1fr_auto_1fr] mb-3">
              <span className="text-[11px] font-mono text-ink-600 uppercase">Global</span>
              <span />
              <span className="text-[11px] font-mono text-ink-600 uppercase">{isEnglish ? 'Suggested Korean' : '제안 한국어'}</span>
            </div>
            {suggestedConcepts.map((sc, i) => <SuggestedConceptRow key={i} concept={sc} />)}
          </section>
        )}

        {/* Agenda Arc — purpose + precursor pathway */}
        {pattern.agendaArc && <AgendaArcView arc={pattern.agendaArc} isEnglish={isEnglish} />}

        {/* Original → Echo */}
        <section className={`grid gap-4 md:grid-cols-2 ${pattern.matchedConcepts.length === 0 ? 'border-l-2 border-signal-warning/30 pl-4 -ml-4' : ''}`}>
          {pattern.matchedConcepts.length === 0 && (
            <div className="md:col-span-2 mb-1">
              <div className="flex items-center gap-2 text-xs text-ink-500">
                <ClipboardList className="w-3.5 h-3.5 text-signal-warning" />
                {isEnglish
                  ? 'Concept alignment pending. The full source texts are shown below for independent review.'
                  : '개념 정렬 대기 중. 독립적인 검토를 위해 전체 원문이 아래에 표시됩니다.'}
              </div>
            </div>
          )}
          <div className="surface-elevated p-4 sm:p-6 lg:p-7">
            <span className="text-[11px] font-mono text-ink-600 uppercase">{isEnglish ? 'Original (Global)' : '원문 (글로벌)'}</span>
            <p className="text-ink-300 text-sm sm:text-[0.9375rem] leading-relaxed mt-4">
              {highlightPaired(
                pattern.echoData?.original.text ?? pattern.globalText,
                pattern.matchedConcepts,
                'global',
                'mark-global',
              )}
            </p>
          </div>
          <div className="surface-elevated p-4 sm:p-6 lg:p-7">
            <span className="text-[11px] font-mono text-ink-600 uppercase">{isEnglish ? 'Echo (Korea)' : '패턴 (한국)'}</span>
            <p className="text-ink-300 text-sm sm:text-[0.9375rem] leading-relaxed mt-4">
              {highlightPaired(
                pattern.echoData?.echo.text ?? pattern.koreanText,
                pattern.matchedConcepts,
                'korean',
                'mark-korean',
              )}
            </p>
          </div>
        </section>

        {/* Echo Strength Breakdown */}
        <section className="surface-elevated p-4 sm:p-6 lg:p-7">
          <h2 className="text-base font-semibold text-ink-100 mb-5">{isEnglish ? 'Record completeness' : '기록 충실도'}</h2>
          <div className="space-y-4">
            {echoStrength.factors.map(f => {
              const pct = Math.round((f.value / f.max) * 100);
              return (
                <div key={f.name} className="grid gap-2 sm:grid-cols-[8rem_1fr] sm:items-center sm:gap-4">
                  <div className="text-xs text-ink-600 font-mono">{f.name}</div>
                  <div className="flex-1 h-2.5 bg-ink-800 rounded-full overflow-hidden">
                    <div className="h-full bg-signal-success rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Influence Mechanism */}
        {pattern.influenceMechanism.length > 0 && (
          <section className="surface-elevated p-4 sm:p-6 lg:p-7">
            <h2 className="text-base font-semibold text-ink-100 mb-5">{isEnglish ? 'Influence Mechanism' : '영향 메커니즘'}</h2>
            <div className="flex flex-wrap gap-2">
              {pattern.influenceMechanism.map(m => (
                <span key={m} className="text-xs px-3 py-1 bg-ink-800 text-ink-400 rounded border border-ink-800/40">{m}</span>
              ))}
            </div>
            {pattern.echoData?.notes && (
              <p className="text-ink-600 text-sm mt-5 leading-relaxed border-l border-ink-800 pl-5">{pattern.echoData.notes}</p>
            )}
          </section>
        )}

        {/* Origin & Timeline */}
        <section className="grid gap-4 md:grid-cols-2">
          <div className="surface-elevated p-4 sm:p-6 lg:p-7">
            <span className="text-[11px] font-mono text-ink-600 uppercase">{isEnglish ? 'Origin' : '기관 기원'}</span>
            <div className="flex flex-wrap gap-2 mt-4">
              {(pattern.echoOrigin.length > 0 ? pattern.echoOrigin : pattern.agendaTags).map(tag => (
                <span key={tag} className="badge badge-muted">{tag}</span>
              ))}
            </div>
          </div>
          <div className="surface-elevated p-4 sm:p-6 lg:p-7">
            <span className="text-[11px] font-mono text-ink-600 uppercase">{isEnglish ? 'Timeline' : '타임라인'}</span>
            <p className="text-ink-300 font-mono text-sm mt-4">{pattern.yearRange || pattern.date}</p>
            {pattern.similarityHint && <p className="text-ink-600 text-sm mt-2">{pattern.similarityHint}</p>}
          </div>
        </section>

        {/* Regional Diffusion (pilot) */}
        {pattern.diffusion && <DiffusionArrow diffusion={pattern.diffusion} />}

        {/* Sources */}
        <section className="surface-elevated p-4 sm:p-6 lg:p-7">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-5">
            <h2 className="text-base font-semibold text-ink-100">{isEnglish ? 'Sources' : '출처'}</h2>
            <button
              onClick={() => {
                const md = isEnglish ? markdownEn : markdownKo;
                if (md) triggerDownload(`policyecho-${id}.md`, md, 'text/markdown');
              }}
              className="btn btn-ghost text-xs"
            >
              <Download className="w-3.5 h-3.5" />
              {isEnglish ? 'Export MD' : 'MD 내보내기'}
            </button>
          </div>
          <div className="space-y-3">
            {pattern.echoSources.length > 0 ? pattern.echoSources.map((src, i) => (
              <SourceRow
                key={i}
                icon={(src.side ? src.side === 'global' : i < originN) ? '🌍' : '🇰🇷'}
                label={src.label}
                url={src.url}
                archived={src.archived}
                archiveMatch={src.archiveMatch}
                isEnglish={isEnglish}
              />
            )) : (
              <>
                <SourceRow
                  icon="🌍"
                  label={hostLabel(pattern.globalSource)}
                  url={pattern.globalSource}
                  archived={globalArchived}
                  archiveMatch={globalArchivedMatch}
                  isEnglish={isEnglish}
                />
                <SourceRow
                  icon="🇰🇷"
                  label={pattern.koreanSourceLabelKo || hostLabel(pattern.koreanSource)}
                  url={pattern.koreanSource}
                  archived={koreanArchived}
                  archiveMatch={koreanArchivedMatch}
                  isEnglish={isEnglish}
                />
              </>
            )}
          </div>
        </section>

        {/* Linkage Evidence */}
        <LinkageEvidence pattern={pattern} />

        {/* Related Glossary Terms */}
        {relatedGlossaryTerms.length > 0 && (
          <section className="surface-elevated p-4 sm:p-6 lg:p-7">
            <h2 className="text-base font-semibold text-ink-100 mb-5">{isEnglish ? 'Related Lexicon' : '관련 어휘'}</h2>
            <div className="grid gap-3 md:grid-cols-2">
              {relatedGlossaryTerms.map(term => (
                <Link key={term.id} href={`/lexicon?q=${encodeURIComponent(term.term_en)}`}
                  className="flex items-center gap-4 p-4 rounded-xl border border-ink-800/60 hover:border-ink-600 transition-all">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-ink-200 truncate">{term.term_en}</p>
                    <p className="text-sm text-ink-600 truncate">{term.term_ko}</p>
                  </div>
                  <FileSearch className="w-4 h-4 text-ink-700 shrink-0" />
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Related Patterns */}
        {related.length > 0 && (
          <section className="surface-elevated p-4 sm:p-6 lg:p-7">
            <h2 className="text-base font-semibold text-ink-100 mb-5">{isEnglish ? 'Related Patterns' : '관련 패턴'}</h2>
            <div className="space-y-3">
              {related.slice(0, 8).map(rel => {
                const otherId = rel.sourceId === id ? rel.targetId : rel.sourceId;
                const dyadic = relatedDyadics.find(d => d.otherId === otherId);
                return (
                  <Link key={`${rel.sourceId}-${rel.targetId}`}
                    href={`/pattern/${otherId}`}
                    className="flex flex-col gap-3 p-4 sm:p-5 rounded-xl border border-ink-800/60 hover:border-ink-600 hover:bg-ink-800/50 transition-all sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <p className="text-ink-200 font-medium text-sm">{rel.sourceId === id ? rel.targetTopic : rel.sourceTopic}</p>
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {rel.sharedAgendaTags.map(tag => <span key={tag} className="text-xs px-2.5 py-1 bg-ink-800 text-ink-500 rounded">{tag}</span>)}
                      </div>
                      {dyadic && (
                        <div className="flex items-center gap-2 mt-2">
                          <Zap className="w-3 h-3 text-signal-warning" />
                          <span className="text-[11px] font-mono text-signal-warning">
                            P(B|A) = {Math.round(dyadic.conditionalProbability * 100)}%
                          </span>
                          <span className="text-[11px] font-mono text-ink-600">
                            {dyadic.diffusionType}
                          </span>
                        </div>
                      )}
                    </div>
                    <span className="text-ink-600 font-mono text-sm font-mono-num shrink-0">{Math.round(rel.similarityScore * 100)}%</span>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Semantically Related (e5 embeddings — conceptual, beyond shared keywords) */}
        {semanticNeighbors.length > 0 && (
          <section className="surface-elevated p-4 sm:p-6 lg:p-7">
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="w-4 h-4 text-signal-primary" />
              <h2 className="text-base font-semibold text-ink-100">{isEnglish ? 'Semantically Related' : '의미적으로 유사한 패턴'}</h2>
            </div>
            <p className="text-sm text-ink-500 mb-5 leading-relaxed">
              {isEnglish
                ? 'Closest patterns by multilingual embedding (e5) — conceptual similarity beyond shared keywords. A computed signal, not a sourced claim.'
                : '다국어 임베딩(e5) 기준으로 의미가 가장 가까운 패턴 — 공유 키워드를 넘어선 개념적 유사성. 계산된 신호이며 1차 출처 주장은 아닙니다.'}
            </p>
            <div className="space-y-2">
              {semanticNeighbors.map(n => (
                <Link key={n.id} href={`/pattern/${n.id}`}
                  className="flex items-center justify-between gap-3 p-4 rounded-xl border border-ink-800/60 hover:border-signal-primary/25 hover:bg-ink-800/40 transition-all">
                  <div className="min-w-0 flex-1">
                    <p className="text-ink-200 font-medium text-sm line-clamp-2">{n.topic}</p>
                    <p className="text-xs text-ink-600 mt-0.5">{isEnglish ? n.categoryLabelEn : n.categoryLabelKo}</p>
                  </div>
                  <span className="shrink-0 text-[11px] font-mono text-ink-600 font-mono-num">cos {n.score.toFixed(2)}</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Keywords */}
        <section className="surface-elevated p-4 sm:p-6 lg:p-7">
          <span className="text-[11px] font-mono text-ink-500 uppercase">{isEnglish ? 'Keywords' : '키워드'}</span>
          <div className="flex flex-wrap gap-2 mt-4">
            {pattern.relatedKeywords.map(kw => <span key={kw} className="text-xs px-3 py-1 bg-ink-800 text-ink-400 rounded border border-ink-800/40">{kw}</span>)}
          </div>
        </section>
        </div>{/* main column */}

        <aside className="lg:sticky lg:top-20 lg:self-start">
          <div className="surface p-4 space-y-4">
            <div>
              <h2 className="text-[11px] font-mono uppercase tracking-[0.14em] text-ink-500 mb-1">
                {isEnglish ? 'Primary sources' : '1차 출처'}
              </h2>
              <p className="text-[11px] text-ink-500 leading-snug">
                {isEnglish ? 'Always open these first.' : '항상 먼저 여세요.'}
              </p>
            </div>
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-signal-primary mb-1.5">
                {isEnglish ? 'Global' : '글로벌'}
              </div>
              <ul className="space-y-1.5">
                {globalLinks.map((src, i) => (
                  <li key={`g-${i}`}>
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block text-xs text-ink-300 hover:text-signal-primary truncate"
                      title={src.label}
                    >
                      {src.label || hostLabel(src.url)}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div className="border-t border-ink-800/60 pt-3">
              <div className="text-[10px] font-mono uppercase tracking-wider text-signal-secondary mb-1.5">
                {isEnglish ? 'Korean' : '한국'}
              </div>
              <ul className="space-y-1.5">
                {koreanLinks.map((src, i) => (
                  <li key={`k-${i}`}>
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block text-xs text-ink-300 hover:text-signal-primary truncate"
                      title={src.label}
                    >
                      {src.label || hostLabel(src.url)}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </aside>
        </div>{/* sources grid */}
      </div>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-6">
        <div className="rounded-xl border border-ink-800/40 bg-ink-900/20 p-4">
          <div className="text-[11px] font-mono uppercase tracking-wider text-ink-600 mb-2">{isEnglish ? 'Score Guide' : '점수 가이드'}</div>
          <div className="grid gap-3 md:grid-cols-3 text-sm text-ink-500 leading-relaxed">
            <div>
              <span className="text-ink-300 font-semibold">{isEnglish ? 'Confidence' : '신뢰도'} — </span>
              {isEnglish
                ? 'Editorial A–D tier from semantic, temporal, and linkage evidence.'
                : '의미·시점·연결 증거에 기반한 편집 등급(A–D).'}
            </div>
            <div>
              <span className="text-ink-300 font-semibold">{isEnglish ? 'Record completeness' : '기록 충실도'} — </span>
              {isEnglish
                ? 'Metadata completeness score. Rewards verified sources, paired links, explicit dates, keyword diversity, and origin tags.'
                : '메타데이터 완성도 점수. 검증된 출처, 쌍 링크, 명시적 날짜, 키워드 다양성, 기원 태그를 보상합니다.'}
            </div>
            <div>
              <span className="text-ink-300 font-semibold">{isEnglish ? 'Vocabulary Overlap' : '어휘 중복도'} — </span>
              {isEnglish
                ? 'Heuristic score measuring shared tokens between global and Korean texts. Reflects loanwords and repeated terms, not meaning across languages.'
                : '글로벌·한국 텍스트 간 공유 토큰을 측정하는 경험적 점수. 외래어와 반복 용어를 반영하며, 언어 간 의미는 측정하지 않습니다.'}
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-ink-800/60 px-4 sm:px-6 py-7 max-w-7xl mx-auto flex flex-col gap-2 text-xs text-ink-600 font-mono">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="text-ink-700">PATTERN #{id}</div>
          <span>© 2026 russkysong · MIT</span>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <span>No cookies. Cookie-free Cloudflare Web Analytics.</span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <a href="https://russkysong.com/" target="_blank" rel="noopener noreferrer" className="hover:text-signal-primary transition-colors link-underline">russkysong.com</a>
            <a href="https://codeberg.org/russkysong/PolicyEcho" target="_blank" rel="noopener noreferrer" className="hover:text-signal-primary transition-colors link-underline">Source</a>
            <a href="https://codeberg.org/russkysong/PolicyEcho/src/branch/main/SECURITY.md" target="_blank" rel="noopener noreferrer" className="hover:text-signal-primary transition-colors link-underline">Security</a>
            <a href="mailto:admin@russkysong.com" className="hover:text-signal-primary transition-colors link-underline">admin@russkysong.com</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
