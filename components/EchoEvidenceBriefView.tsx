/** Goal deliverable: plain-DOM blockquote evidence view (harness round 5). */
import type { EchoEvidenceBriefContent } from '@/lib/echo-evidence-brief';
import { EVIDENCE_LABELS } from '@/lib/confidence-tier';
import { highlightPaired } from '@/lib/highlight-paired';

type Locale = 'en' | 'ko';

export default function EchoEvidenceBriefView({
  brief,
  locale = 'en',
}: {
  brief: EchoEvidenceBriefContent;
  locale?: Locale;
}) {
  if (!brief.hasContent) {
    return (
      <section className="doc-section" data-evidence-gap="true">
        <p className="text-sm text-ink-400">{locale === 'en'
          ? 'Primary passages are not recorded for both sides in this brief.'
          : '이 요약에는 양쪽의 1차 출처 구절이 모두 기록되어 있지 않습니다.'}</p>
      </section>
    );
  }

  const isEnglish = locale === 'en';
  const title = isEnglish ? 'Echo Evidence Brief' : '패턴 증거 요약';
  const subtitle = isEnglish
    ? 'Compare the recorded passages, document dates and institutional pathway.'
    : '기록된 구절과 문서 날짜, 기관별 경로를 비교합니다.';

  const globalQuote = brief.globalQuote!;
  const koreanQuote = brief.koreanQuote!;
  const temporalLabel = isEnglish
    ? EVIDENCE_LABELS.temporal[brief.temporal].en
    : EVIDENCE_LABELS.temporal[brief.temporal].ko;

  const pathwaySteps = isEnglish
    ? [
        { label: 'Global instrument', detail: globalQuote.source },
        { label: 'Temporal direction', detail: `${temporalLabel} · ${brief.timeline}` },
        { label: 'Korean instrument', detail: koreanQuote.source },
      ]
    : [
        { label: '글로벌 기준', detail: globalQuote.source },
        { label: '시간적 방향', detail: `${temporalLabel} · ${brief.timeline}` },
        { label: '한국 문서', detail: koreanQuote.source },
      ];

  return (
    <section
      className="doc-section"
      data-testid="echo-evidence-brief"
      data-ssr-echo-brief="true"
    >
      <h2 className="section-title">{title}</h2>
      <p className="mt-1 text-sm text-ink-500">{subtitle}</p>

      <p className="mt-4 text-readable text-ink-300 max-w-[42rem]">
        {isEnglish ? brief.summaryEn : brief.summaryKo}
      </p>

      <EchoPathway steps={pathwaySteps} isEnglish={isEnglish} />

      {brief.matchedConcepts.length > 0 && (
        <VocabularyBridge concepts={brief.matchedConcepts} isEnglish={isEnglish} />
      )}

      <h3 className="mt-8 font-semibold text-ink-100">
        {isEnglish ? 'Side-by-side comparison' : '본문 비교'}
      </h3>
      <div className="surface mt-2 grid grid-cols-1 md:grid-cols-2 !bg-ink-950 divide-y md:divide-y-0 md:divide-x divide-ink-800">
        <ComparisonColumn
          label={isEnglish ? `Global (${brief.origin}), our summary` : `글로벌 (${brief.origin})`}
          text={brief.globalBody}
          concepts={brief.matchedConcepts}
          side="global"
          markClass="mark-global"
        />
        <ComparisonColumn
          label={isEnglish ? `Korean (${brief.agency}), our summary` : `한국 패턴 (${brief.agency})`}
          text={brief.koreanBody}
          concepts={brief.matchedConcepts}
          side="korean"
          markClass="mark-korean"
        />
      </div>

      <div className="ruled mt-8">
        <QuoteBlock
          label={isEnglish ? 'Global source note' : '글로벌 출처 메모'}
          source={globalQuote.source}
          url={globalQuote.url}
          quote={globalQuote.quote}
          dataQuote="global"
        />
        <QuoteBlock
          label={isEnglish ? 'Korean source note' : '한국 출처 메모'}
          source={koreanQuote.source}
          url={koreanQuote.url}
          quote={koreanQuote.quoteKo || koreanQuote.quote}
          dataQuote="korean"
        />
      </div>

      {brief.discourseLeads.length > 0 && (
        <div className="mt-8">
          <h3 className="font-semibold text-ink-100 mb-2">
            {isEnglish ? 'X / discourse discovery leads' : 'X·담론 발견 맥락'}
            <span className="ml-2 text-sm font-normal text-ink-500">
              ({isEnglish ? 'not tier evidence' : '등급 증거 아님'})
            </span>
          </h3>
          <ul className="space-y-3">
            {brief.discourseLeads.map((lead, i) => (
              <li key={i} className="text-sm text-ink-400">
                <span className="text-ink-600 mr-2">[{lead.refs.join(', ')}]</span>
                {isEnglish ? lead.summaryEn : lead.summaryKo}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function EchoPathway({
  steps,
  isEnglish,
}: {
  steps: { label: string; detail: string }[];
  isEnglish: boolean;
}) {
  return (
    <div className="mt-8">
      <h3 className="font-semibold text-ink-100">{isEnglish ? 'Echo pathway' : '패턴 전파 경로'}</h3>
      <ol className="ruled mt-2">
        {steps.map((step) => (
          <li key={step.label} className="grid gap-x-4 gap-y-0.5 py-2.5 sm:grid-cols-[11rem_minmax(0,1fr)]">
            <span className="text-ink-500">{step.label}</span>
            <span className="min-w-0 text-ink-200 break-words">{step.detail}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function VocabularyBridge({
  concepts,
  isEnglish,
}: {
  concepts: { global: string; korean: string }[];
  isEnglish: boolean;
}) {
  return (
    <div className="mt-8">
      <h3 className="font-semibold text-ink-100">
        {isEnglish ? 'Vocabulary bridge (matched concepts)' : '어휘 다리 (매칭 개념)'}
      </h3>
      <p className="mt-1 text-sm text-ink-500 max-w-[42rem]">
        {isEnglish
          ? 'Term pairs that express the same policy concept in each language.'
          : '같은 정책 개념을 각 언어로 표현한 용어 쌍입니다.'}
      </p>
      <p className="mt-2 text-ink-200">
        {concepts.slice(0, 6).map((c) => `${c.global} → ${c.korean}`).join('; ')}
      </p>
    </div>
  );
}

function ComparisonColumn({
  label,
  text,
  concepts,
  side,
  markClass,
}: {
  label: string;
  text: string;
  concepts: { global: string; korean: string }[];
  side: 'global' | 'korean';
  markClass: string;
}) {
  return (
    <div className="min-w-0 p-4 sm:p-5">
      <h4 className="text-sm font-semibold text-ink-100">{label}</h4>
      <p className="mt-2 text-ink-300 leading-relaxed break-words">
        {highlightPaired(text, concepts, side, markClass)}
      </p>
    </div>
  );
}

function QuoteBlock({
  label,
  source,
  url,
  quote,
  dataQuote,
}: {
  label: string;
  source: string;
  url: string;
  quote: string;
  dataQuote: string;
}) {
  return (
    <div className="grid gap-x-4 gap-y-1 py-4 sm:grid-cols-[11rem_minmax(0,1fr)]">
      <h3 className="text-ink-500">{label}</h3>
      <div className="min-w-0">
        <p className="font-semibold text-ink-100 break-words">{source}</p>
        <p className="mt-1 text-ink-300 leading-relaxed break-words" data-source-note={dataQuote}>
          {quote}
        </p>
        <p className="mt-1.5 text-sm text-ink-500 break-all">{url}</p>
      </div>
    </div>
  );
}
