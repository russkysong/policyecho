'use client';

import { useState } from 'react';
import { useLocale } from '@/lib/locale-context';
import type { EnrichedPattern } from '@/lib/pattern-enrichment';
import { archiveMatchQuality } from '@/lib/echo-categories';
import { EVIDENCE_LABELS } from '@/lib/confidence-tier';
import TierBadge from '@/components/TierBadge';

// Templated answers rendered from the record's own fields — no generation, no
// free-text input, so retrieved text can never act as instructions
// (mirrors docs/rag/ask.py render()).

const TIER_LABEL_EN: Record<string, string> = {
  A: 'verified echo', B: 'probable echo', C: 'suggestive similarity', D: 'weak signal',
};
const TIER_LABEL_KO: Record<string, string> = {
  A: '검증된 패턴', B: '개연성 있는 패턴', C: '유사성 시사', D: '약한 신호',
};

type QKey = 'why' | 'sources' | 'weak' | 'first' | 'flow' | 'scored';

type Props = {
  pattern: EnrichedPattern;
  verificationNotes: string[];
  globalArchived?: string;
  koreanArchived?: string;
};

function AnswerBlock({ children }: { children: React.ReactNode }) {
  return <div className="space-y-3 text-ink-300 leading-relaxed max-w-[42rem] break-words">{children}</div>;
}

export default function EvidenceQA({ pattern, verificationNotes, globalArchived, koreanArchived }: Props) {
  const { isEnglish } = useLocale();
  const [open, setOpen] = useState<QKey | null>('why');

  const tier = pattern.confidenceTier;
  const tierLabel = isEnglish ? TIER_LABEL_EN[tier] : TIER_LABEL_KO[tier];
  const sc = pattern.evidenceScorecard;
  const semantic = pattern.semanticDiffusion;
  const mech = pattern.mechanisticEvidence;
  const lang = isEnglish ? 'en' : 'ko';

  const questions: { key: QKey; en: string; ko: string }[] = [
    { key: 'why', en: 'Why is this pattern linked?', ko: '이 패턴은 왜 연결되었나요?' },
    { key: 'first', en: 'Which came first?', ko: '어느 쪽이 먼저였나요?' },
    { key: 'flow', en: 'How could influence have flowed?', ko: '영향은 어떤 경로로 흘렀을까요?' },
    { key: 'sources', en: 'What sources support it?', ko: '어떤 출처가 뒷받침하나요?' },
    { key: 'weak', en: 'Where is the evidence weak?', ko: '증거가 약한 부분은 어디인가요?' },
    { key: 'scored', en: 'How was this scored?', ko: '점수는 어떻게 매겨졌나요?' },
  ];

  const archiveLink = (archiveUrl: string | undefined, liveUrl: string) => {
    if (!archiveUrl) return null;
    const isAdjacent = archiveMatchQuality(liveUrl) === 'adjacent';
    return (
      <a href={archiveUrl} target="_blank" rel="noopener noreferrer"
        title={isAdjacent
          ? (isEnglish
            ? 'Wayback snapshot of a related topic page (not this exact URL)'
            : '이 URL이 아닌 관련 주제 페이지의 웨이백 스냅샷')
          : (isEnglish ? 'Archived snapshot of this URL (Wayback Machine)' : '이 URL의 아카이브 스냅샷 (웨이백 머신)')}
        className="text-sm text-ink-500 hover:text-ink-100 hover:underline ml-2">
        {isAdjacent
          ? (isEnglish ? 'related page archive (not this URL)' : '관련 페이지 아카이브 (이 URL 아님)')
          : (isEnglish ? 'archived' : '아카이브')}
      </a>
    );
  };

  return (
    <section className="doc-section">
      <h2 className="section-title mb-1">{isEnglish ? 'Questions about this evidence' : '증거에 대한 질문'}</h2>
      <p className="text-sm text-ink-500 mb-5 leading-relaxed">
        {isEnglish
          ? 'Answers are taken directly from this record’s curated fields. Nothing is generated.'
          : '답변은 이 레코드의 큐레이션된 필드에서 직접 렌더링됩니다 — 생성된 내용이 없습니다.'}
      </p>

      <div className="flex flex-wrap gap-x-6 gap-y-1 mb-5 border-b border-ink-800">
        {questions.map(q => (
          <button
            key={q.key}
            type="button"
            aria-pressed={open === q.key}
            onClick={() => setOpen(open === q.key ? null : q.key)}
            className="tab -mb-px"
          >
            {isEnglish ? q.en : q.ko}
          </button>
        ))}
      </div>

      {open === 'why' && (
        <AnswerBlock>
          <p className="flex flex-wrap items-center gap-2">
            <TierBadge tier={tier} className="!text-base" />
            <span className="text-ink-400">{tierLabel}</span>
          </p>
          <ul className="space-y-1 text-ink-400">
            <li><span className="text-ink-500 mr-2">{isEnglish ? 'Semantic' : '의미'}</span>{EVIDENCE_LABELS.semantic[sc.semantic][lang]}</li>
            <li><span className="text-ink-500 mr-2">{isEnglish ? 'Temporal' : '시점'}</span>{EVIDENCE_LABELS.temporal[sc.temporal][lang]}</li>
            <li><span className="text-ink-500 mr-2">{isEnglish ? 'Linkage' : '연결'}</span>{EVIDENCE_LABELS.linkage[sc.linkage][lang]}</li>
          </ul>
          {pattern.echoData?.notes && (
            <p>{isEnglish ? pattern.echoData.notes : pattern.agendaArc?.reasoningEchoKo ?? pattern.echoData.notes}</p>
          )}
          {pattern.matchedConcepts.length > 0 ? (
            <p>
              {isEnglish ? 'Matched concepts: ' : '매칭된 개념: '}
              {pattern.matchedConcepts.slice(0, 5).map((m, i) => (
                <span key={i}>
                  {i > 0 && '; '}
                  {m.global} <span className="text-ink-600">↔</span> {m.korean}
                </span>
              ))}
            </p>
          ) : (
            <p className="text-ink-500">{isEnglish ? 'No curated concept matches recorded yet.' : '아직 큐레이션된 개념 매칭이 없습니다.'}</p>
          )}
          {semantic.score > 0 && (
            <p className="text-ink-500">
              {isEnglish
                ? `Cross-lingual similarity ${semantic.score}/100 (${semantic.method === 'multilingual-embedding' ? 'multilingual e5 embedding' : 'heuristic fallback'}) — a computed signal, not proof.`
                : `교차 언어 유사도 ${semantic.score}/100 (${semantic.method === 'multilingual-embedding' ? '다국어 e5 임베딩' : '휴리스틱 대체'}) — 계산된 신호이며 증거는 아닙니다.`}
            </p>
          )}
          {pattern.similarityHint && (
            <p>{isEnglish ? 'Similarity type: ' : '유사성 유형: '}<span className="text-ink-400">{pattern.similarityHint}</span></p>
          )}
        </AnswerBlock>
      )}

      {open === 'first' && (
        <AnswerBlock>
          <p>
            <span className="text-ink-500 mr-2">{isEnglish ? 'Temporal evidence' : '시점 증거'}</span>
            {EVIDENCE_LABELS.temporal[sc.temporal][lang]}
          </p>
          {pattern.echoTimeline?.global || pattern.echoTimeline?.korean ? (
            <p className="text-ink-300">
              {pattern.echoTimeline.global
                ? `${pattern.echoTimeline.global.dateLabel || pattern.echoTimeline.global.year} ${isEnglish ? 'global' : '글로벌'}`
                : '—'}
              {' → '}
              {pattern.echoTimeline.korean
                ? `${pattern.echoTimeline.korean.dateLabel || pattern.echoTimeline.korean.year} ${isEnglish ? 'Korea' : '한국'}`
                : '—'}
              {pattern.echoTimeline.lagYears != null && (
                <span className="text-ink-600 ml-2">
                  ({pattern.echoTimeline.lagYears === 0
                    ? (isEnglish ? 'same year' : '동일 연도')
                    : pattern.echoTimeline.lagYears > 0
                      ? (isEnglish ? `${pattern.echoTimeline.lagYears}y lag` : `${pattern.echoTimeline.lagYears}년 시차`)
                      : (isEnglish ? `${Math.abs(pattern.echoTimeline.lagYears)}y Korea lead` : `한국 ${Math.abs(pattern.echoTimeline.lagYears)}년 선행`)})
                </span>
              )}
            </p>
          ) : (
            <p>
              <span className="text-ink-500 mr-2">{isEnglish ? 'Timeline' : '타임라인'}</span>
              <span>{pattern.yearRange || pattern.date}</span>
            </p>
          )}
          {pattern.temporalPrecision?.firstKoreanMention && (
            <p>
              <span className="text-ink-500 mr-2">{isEnglish ? 'First Korean mention' : '국내 최초 언급'}</span>
              {pattern.temporalPrecision.firstKoreanMention}
            </p>
          )}
        </AnswerBlock>
      )}

      {open === 'flow' && (
        <AnswerBlock>
          <p>
            <span className="text-ink-500 mr-2">{isEnglish ? 'Linkage' : '연결'}</span>
            {EVIDENCE_LABELS.linkage[sc.linkage][lang]}
          </p>
          {pattern.influenceMechanism.length > 0 && (
            <p>{pattern.influenceMechanism.join(', ')}</p>
          )}
          {mech && (mech.citations?.length || mech.committeeOverlap?.length || mech.publicComments?.length || mech.intermediaries?.length) ? (
            <ul className="space-y-1 text-ink-400">
              {(mech.citations?.length ?? 0) > 0 && (
                <li>{isEnglish ? `${mech.citations!.length} documented citation(s), e.g. ${mech.citations![0].source}.` : `기록된 인용 ${mech.citations!.length}건, 예: ${mech.citations![0].source}.`}</li>
              )}
              {(mech.committeeOverlap?.length ?? 0) > 0 && (
                <li>{isEnglish ? `Committee/expert overlap: ${mech.committeeOverlap![0].body}.` : `위원회·전문가 중복: ${mech.committeeOverlap![0].body}.`}</li>
              )}
              {(mech.publicComments?.length ?? 0) > 0 && (
                <li>{isEnglish ? `Public consultation record: ${mech.publicComments![0].body}.` : `공청회·의견수렴 기록: ${mech.publicComments![0].body}.`}</li>
              )}
              {(mech.intermediaries?.length ?? 0) > 0 && (
                <li>{isEnglish ? `Intermediary actor: ${mech.intermediaries![0].name}.` : `중간 행위자: ${mech.intermediaries![0].name}.`}</li>
              )}
            </ul>
          ) : (
            <p className="text-ink-500">
              {isEnglish
                ? 'No mechanistic evidence recorded — the pathway is inferred from similarity and timing, not documented actors.'
                : '기록된 메커니즘 증거 없음 — 경로는 문서화된 행위자가 아닌 유사성과 시점에서 추론됩니다.'}
            </p>
          )}
          <p className="text-ink-500 text-sm">
            {isEnglish ? 'Full details are under “People, citations and consultations” below.' : '자세한 내용은 아래 “인물·인용·협의”에 있습니다.'}
          </p>
        </AnswerBlock>
      )}

      {open === 'sources' && (
        <AnswerBlock>
          <p>
            <span className="text-ink-500 mr-2">{isEnglish ? 'Global' : '글로벌'}</span>
            <a href={pattern.globalSource} target="_blank" rel="noopener noreferrer" className="text-link break-all">{pattern.globalSource}</a>
            {archiveLink(globalArchived, pattern.globalSource)}
          </p>
          <p>
            <span className="text-ink-500 mr-2">{isEnglish ? 'Korean' : '한국'}</span>
            <a href={pattern.koreanSource} target="_blank" rel="noopener noreferrer" className="text-link break-all">{pattern.koreanSource}</a>
            {pattern.koreanSourceLabelKo && <span className="text-ink-600"> ({pattern.koreanSourceLabelKo})</span>}
            {archiveLink(koreanArchived, pattern.koreanSource)}
          </p>
          {pattern.quoteBank && ((pattern.quoteBank.global?.length ?? 0) + (pattern.quoteBank.korean?.length ?? 0) > 0) && (
            <div className="space-y-2 pt-1">
              <p className="text-ink-500 text-sm">{isEnglish ? 'Source notes' : '인용 앵커'}</p>
              {(pattern.quoteBank.global ?? []).slice(0, 2).map((q, i) => (
                <p key={`qg-${i}`} className="text-ink-400">
                  <span className="text-ink-500 mr-2">G</span>
                  {q.ref ? <span className="text-ink-500">{q.ref}: </span> : null}
                  <span className="italic">{q.text.length > 160 ? `${q.text.slice(0, 160)}…` : q.text}</span>
                </p>
              ))}
              {(pattern.quoteBank.korean ?? []).slice(0, 2).map((q, i) => (
                <p key={`qk-${i}`} className="text-ink-400">
                  <span className="text-ink-500 mr-2">K</span>
                  {q.ref ? <span className="text-ink-500">{q.ref}: </span> : null}
                  <span className="italic">{q.text.length > 160 ? `${q.text.slice(0, 160)}…` : q.text}</span>
                </p>
              ))}
            </div>
          )}
        </AnswerBlock>
      )}

      {open === 'weak' && (
        <AnswerBlock>
          {verificationNotes.length > 0 && (
            <ul className="space-y-2">
              {verificationNotes.map((note, i) => (
                <li key={i} className="text-ink-400">{note}</li>
              ))}
            </ul>
          )}
          {sc.alternativeExplanations.length > 0 && (
            <div>
              <p className="text-ink-500 mb-1">{isEnglish ? 'Could also be' : '다른 가능성'}</p>
              <ul className="space-y-1 text-ink-400 list-disc list-inside">
                {sc.alternativeExplanations.map((alt, i) => <li key={i}>{alt}</li>)}
              </ul>
            </div>
          )}
          {verificationNotes.length === 0 && sc.alternativeExplanations.length === 0 && (
            <p className="text-ink-500">
              {isEnglish
                ? 'No specific weaknesses recorded during verification.'
                : '검증 과정에서 기록된 특이 약점이 없습니다.'}
            </p>
          )}
        </AnswerBlock>
      )}

      {open === 'scored' && (
        <AnswerBlock>
          <p className="flex flex-wrap items-center gap-2">
            <TierBadge tier={tier} />
            <span className="text-ink-400">{EVIDENCE_LABELS.tier[tier][lang]}</span>
          </p>
          <p className="text-ink-400">
            {isEnglish
              ? 'The tier triangulates three independent evidence legs — semantic alignment, temporal precedence, and mechanistic linkage. This pattern scores:'
              : '등급은 세 가지 독립적 증거 축 — 의미 정렬, 시점 선행, 메커니즘 연결 — 을 삼각측량합니다. 이 패턴의 평가:'}
          </p>
          <ul className="space-y-1 text-ink-400">
            <li><span className="text-ink-500 mr-2">{isEnglish ? 'Semantic' : '의미'}</span>{EVIDENCE_LABELS.semantic[sc.semantic][lang]}</li>
            <li><span className="text-ink-500 mr-2">{isEnglish ? 'Temporal' : '시점'}</span>{EVIDENCE_LABELS.temporal[sc.temporal][lang]}</li>
            <li><span className="text-ink-500 mr-2">{isEnglish ? 'Linkage' : '연결'}</span>{EVIDENCE_LABELS.linkage[sc.linkage][lang]}</li>
          </ul>
          {pattern.confidence > 0 && !pattern.echoData?.evidence_scorecard && (
            <p className="text-ink-500">
              {isEnglish
                ? `Editorial confidence ${pattern.confidence}% — judgment informed by the scorecard, not a measurement.`
                : `편집 신뢰도 ${pattern.confidence}% — 스코어카드를 반영한 판단이며 측정값이 아닙니다.`}
            </p>
          )}
        </AnswerBlock>
      )}
    </section>
  );
}
