'use client';

import { langOf, Spread } from '@/components/Facing';
import { hasHangul } from '@/lib/facing-title';
import type { AgendaArc, AgendaArcStage } from '@/lib/agenda-arc';
import { AGENDA_ARC_SIDE_LABELS, AGENDA_ARC_STAGE_LABELS } from '@/lib/agenda-arc';

interface AgendaArcViewProps {
  arc: AgendaArc & { provenance?: 'curated' | 'structured' | 'derived' };
  isEnglish: boolean;
}

export default function AgendaArcView({ arc, isEnglish }: AgendaArcViewProps) {
  const provenance = arc.provenance ?? 'curated';
  const blurb =
    provenance === 'derived'
      ? {
          en: 'Built live from origin, soft-law type, timeline and sources; not a new research claim. Global and Korean purposes are observed framings, not proof of coordination.',
          ko: '기존 출처·연성규범·타임라인 필드로 즉석 구성한 경로입니다. 글로벌·한국 목적은 관찰된 프레이밍이며 공모의 증거가 아닙니다.',
        }
      : provenance === 'structured'
        ? {
            en: 'Corpus backfill from each pattern’s existing timeline and primary sources. Global and Korean purposes compare stated rationales, not intent.',
            ko: '각 패턴의 기존 타임라인·1차 출처로 구축한 코퍼스 백필입니다. 글로벌·한국 목적은 표명된 이유의 비교이며 의도가 아닙니다.',
          }
        : {
            en: 'Global purpose, Korean purpose, and precursor stages. The reasoning echo is an observation about discourse, not proof of coordination.',
            ko: '글로벌 목적·한국 목적·법 이전 전구 단계. 추론 에코는 담론 관찰이며 공모의 증거가 아닙니다.',
          };

  // Global column follows UI language. Korean column always leads with domestic
  // KO rationale (the Korean *why*), with an EN gloss when it adds Latin text.
  const globalPurpose = isEnglish ? arc.purpose : arc.purposeKo ?? arc.purpose;
  const koreanPrimary = arc.koreanPurposeKo ?? arc.koreanPurpose;
  const koreanGlossEn =
    arc.koreanPurpose &&
    arc.koreanPurposeKo &&
    arc.koreanPurpose !== arc.koreanPurposeKo &&
    !arc.koreanPurpose.startsWith(arc.koreanPurposeKo.slice(0, 24))
      ? arc.koreanPurpose
      : undefined;
  const reasoningEcho = isEnglish
    ? arc.reasoningEcho ?? arc.reasoningEchoKo
    : arc.reasoningEchoKo ?? arc.reasoningEcho;

  const stage = (s: AgendaArcStage) => {
    const kind = AGENDA_ARC_STAGE_LABELS[s.kind];
    return (
      <div className="break-words">
        <p>
          <b className="font-semibold">{isEnglish ? s.title : s.titleKo ?? s.title}</b>
          <span className="block text-sm text-ink-500">
            {[isEnglish ? kind.en : kind.ko, s.side === 'bridge' && (isEnglish ? AGENDA_ARC_SIDE_LABELS.bridge.en : AGENDA_ARC_SIDE_LABELS.bridge.ko), s.where].filter(Boolean).join(', ')}
          </span>
        </p>
        <p className="mt-1 text-ink-400">{isEnglish ? s.summary : s.summaryKo ?? s.summary}</p>
        {s.sourceUrl && (
          <a href={s.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-link mt-1 inline-block text-sm">
            {isEnglish ? 'Primary source' : '1차 출처'}
          </a>
        )}
      </div>
    );
  };

  const missing = isEnglish
    ? 'Domestic rationale not yet extracted; see the Korean primary source.'
    : '국내 목적이 아직 추출되지 않음 — 한국 1차 출처 참조.';

  return (
    <>
      <div className="pb-12 lg:pb-16">
        <Spread
          rule
          className="pb-1"
          left={
            <>
              <h2 className="facing-head pt-4">{isEnglish ? 'Stated purpose' : '글로벌 목적'}</h2>
              <p className="mt-2">{globalPurpose}</p>
            </>
          }
          right={
            <>
              <h3 className="facing-head lg:pt-4">{isEnglish ? 'Korean purpose' : '한국 목적'}</h3>
              <p lang={langOf(koreanPrimary ?? '')} className="mt-2">{koreanPrimary || missing}</p>
              {isEnglish && koreanGlossEn && !hasHangul(koreanGlossEn) && <p className="mt-1 text-sm text-ink-500">{koreanGlossEn}</p>}
            </>
          }
        />
        <Spread
          sides="loose"
          className="pt-4"
          left={
            <dl className="space-y-2">
              <div>
                <dt className="inline font-semibold">{isEnglish ? 'Where it started' : '출발지'}. </dt>
                <dd className="inline text-ink-400">{isEnglish ? arc.startedWhere : arc.startedWhereKo ?? arc.startedWhere}</dd>
              </div>
              <div>
                <dt className="inline font-semibold">{isEnglish ? 'How it started' : '시작 방식'}. </dt>
                <dd className="inline text-ink-400">{isEnglish ? arc.startedHow : arc.startedHowKo ?? arc.startedHow}</dd>
              </div>
            </dl>
          }
          right={reasoningEcho && (
            <p>
              <b className="font-semibold">{isEnglish ? 'Shared reasoning' : '추론 에코'}. </b>
              <span className="text-ink-400">{reasoningEcho}</span>
            </p>
          )}
        />
      </div>

      {arc.stages.length > 0 && (
        <div className="pb-12 lg:pb-16">
          <Spread
            rule
            sides="loose"
            className="pb-2"
            left={<h2 className="facing-head pt-4">{isEnglish ? 'Step by step' : '단계'}</h2>}
            right={<p className="text-sm text-ink-500 lg:pt-5">{isEnglish ? blurb.en : blurb.ko}</p>}
          />
          {arc.stages.map((s, i) => (
            <Spread
              key={`${s.kind}-${i}`}
              className="spread-dated py-3"
              left={s.side === 'korean' ? undefined : stage(s)}
              centre={s.year && <span className="font-semibold leading-[1.65rem] text-ink-100">{s.year}</span>}
              right={s.side === 'korean' ? stage(s) : undefined}
            />
          ))}
        </div>
      )}
    </>
  );
}
