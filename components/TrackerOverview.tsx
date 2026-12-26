'use client';

import { useMemo } from 'react';
import Link from 'next/link';
import { useLocale } from '@/lib/locale-context';
import { type PatternListItem } from '@/lib/patterns-list';
import { usePatternList } from '@/lib/use-pattern-list';
import { ECHO_CATEGORIES, echoCategoryLabel } from '@/lib/echo-categories';
import TierBadge from '@/components/TierBadge';
import { EVIDENCE_LABELS } from '@/lib/confidence-tier';
import { highlightPaired } from '@/lib/highlight-paired';
import { ListSkeleton } from '@/components/SkeletonCard';

const CATEGORY_NOTES: Record<string, { en: string; ko: string; example: string }> = {
  finance: {
    en: 'CBDC, stablecoins, AML, and cross-border tax rules reflected in Korean financial law.',
    ko: 'CBDC·스테이블코인·자금세탁방지·국제조세 규칙이 한국 금융법에 반영된 사례.',
    example: 'CBDC / Project Hangang',
  },
  ai: {
    en: 'EU AI Act, deepfake labeling, and algorithmic transparency reflected in Korean AI law.',
    ko: 'EU AI법·딥페이크 라벨링·알고리즘 투명성이 한국 AI법에 반영된 사례.',
    example: 'AI labeling obligation',
  },
  esg: {
    en: 'Paris Agreement, ISSB, CSRD, and supply-chain due diligence reflected in Korean disclosure rules.',
    ko: '파리협정·ISSB·CSRD·공급망 실사가 한국 공시 규칙에 반영된 사례.',
    example: 'Carbon neutrality disclosure',
  },
  climate: {
    en: 'NGFS climate stress tests, CBAM, and green taxonomy reflected in Korean climate policy.',
    ko: 'NGFS 기후 스트레스 테스트·CBAM·녹색 분류법이 한국 기후 정책에 반영된 사례.',
    example: 'Climate stress test',
  },
  'digital-id': {
    en: 'Digital Public Infrastructure, mobile IDs, and cross-border data flow frameworks in Korean e-government.',
    ko: 'DPI·모바일 신분증·국경 간 데이터 이동 프레임워크가 한국 전자정부에 반영된 사례.',
    example: 'Mobile driver license',
  },
  immigration: {
    en: 'UNHCR guidance and the Global Compact on Refugees reflected in Korean detention and asylum policy.',
    ko: 'UNHCR 지침·글로벌 난민협약이 한국 구금·난민 정책에 반영된 사례.',
    example: 'Alternatives to detention',
  },
  tax: {
    en: 'OECD Pillar Two global minimum tax and digital VAT reflected in Korean tax law.',
    ko: 'OECD Pillar Two 글로벌 최저세·디지털 부가가치세가 한국 세법에 반영된 사례.',
    example: 'Global minimum tax',
  },
  trade: {
    en: 'EU battery regulation, critical raw materials, and US export controls shaping Korean industrial policy.',
    ko: 'EU 배터리규제·핵심원자재·미국 수출 통제가 한국 산업정책에 반영된 사례.',
    example: 'Critical minerals',
  },
  other: {
    en: 'Defense standards, aviation safety, disaster risk reduction, and other cross-cutting topics.',
    ko: '국방 표준·항공안전·재난위험경감 등 기타 영역의 교차 패턴 사례.',
    example: 'NATO interoperability',
  },
};

/* ── Definition ────────────────────────────────────────────── */

function Definition() {
  const { isEnglish } = useLocale();
  const steps = isEnglish
    ? [
        { title: 'A global body sets the wording', desc: 'A UN, EU, OECD or BIS framework defines a policy concept and its terms.' },
        { title: 'The concept appears in Korea', desc: 'The same idea turns up in Korean laws, guidelines or agency programs under matching terms.' },
        { title: 'A statute or agency adopts it', desc: 'The adopted text can be traced to a primary source on each side.' },
      ]
    : [
        { title: '글로벌 기관이 문구를 설정', desc: 'UN·EU·OECD·BIS 등의 프레임워크가 정책 개념과 용어를 정의합니다.' },
        { title: '같은 개념이 한국에 등장', desc: '동일한 아이디어가 한국 법률·지침·기관 프로그램에 일치하는 용어로 나타납니다.' },
        { title: '법령이나 기관이 채택', desc: '채택된 텍스트는 양쪽의 1차 출처로 추적할 수 있습니다.' },
      ];
  return (
    <section>
      <h2 className="section-title">{isEnglish ? 'What counts as a pattern' : '패턴의 정의'}</h2>
      <p className="mt-2 mb-5 max-w-2xl text-readable text-ink-400">
        {isEnglish
          ? 'A pattern is a global policy idea that reappears in closely matching terms in Korean law or agency practice.'
          : '패턴은 글로벌 정책 아이디어가 한국 법이나 기관 관행에 거의 같은 용어로 다시 나타난 사례입니다.'}
      </p>
      <ol className="ruled">
        {steps.map((step, i) => (
          <li key={step.title} className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-4 py-3 sm:grid-cols-[1.5rem_16rem_minmax(0,1fr)]">
            <span className="text-ink-500 font-mono-num">{i + 1}</span>
            <span className="font-medium text-ink-100">{step.title}</span>
            <span className="col-start-2 text-ink-400 sm:col-start-3">{step.desc}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ── Examples ──────────────────────────────────────────────── */

function FeaturedPatterns({ patterns }: { patterns: PatternListItem[] }) {
  const { isEnglish } = useLocale();

  const featured = useMemo(() => {
    const candidates = [...patterns]
      .filter(p => p.sourceVerified && p.confidence > 0 && p.globalText && p.koreanText)
      .sort((a, b) => {
        const aScore = a.semanticMethod === 'multilingual-embedding' ? a.semanticScore : a.diffusionScore;
        const bScore = b.semanticMethod === 'multilingual-embedding' ? b.semanticScore : b.diffusionScore;
        return bScore - aScore;
      });

    const distinct: PatternListItem[] = [];
    const seenCategories = new Set<string>();
    for (const p of candidates) {
      if (!seenCategories.has(p.echoCategory)) {
        distinct.push(p);
        seenCategories.add(p.echoCategory);
      }
      if (distinct.length >= 3) break;
    }
    return distinct.slice(0, 3);
  }, [patterns]);

  if (featured.length === 0) return null;

  return (
    <section className="doc-section">
      <h2 className="section-title">{isEnglish ? 'Three examples' : '대표 사례 3건'}</h2>
      <p className="mt-1 mb-6 text-sm text-ink-500">
        {isEnglish
          ? 'The closest texts by similarity score, one per policy area. Matched terms are marked on both sides.'
          : '정책 분야별로 유사도가 가장 높은 텍스트입니다. 매칭 용어를 양쪽에 표시했습니다.'}
      </p>
      <div className="space-y-8">
        {featured.map(pattern => <FeaturedPair key={pattern.id} pattern={pattern} />)}
      </div>
    </section>
  );
}

function FeaturedPair({ pattern }: { pattern: PatternListItem }) {
  const { isEnglish } = useLocale();
  const purpose = isEnglish ? pattern.purpose : pattern.purposeKo ?? pattern.purpose;
  const siblings = pattern.sourceFamilySiblings?.length ?? 0;

  return (
    <article className="surface">
      <header className="px-4 py-4 sm:px-6">
        <h3 className="font-display text-lg font-semibold leading-snug text-ink-100">
          <Link href={`/pattern/${pattern.id}`} className="hover:underline decoration-1 underline-offset-4">
            {pattern.echoTitle || pattern.topic}
          </Link>
        </h3>
        <p className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-ink-500">
          <TierBadge tier={pattern.confidenceTier} showLabel />
          <span>{echoCategoryLabel(pattern.echoCategory, isEnglish)}</span>
          {pattern.temporalEvidence && <span>{EVIDENCE_LABELS.temporal[pattern.temporalEvidence][isEnglish ? 'en' : 'ko']}</span>}
          {siblings > 0 && (
            <span>
              {isEnglish ? `Same global source as ${siblings} other ${siblings === 1 ? 'pattern' : 'patterns'}` : `동일 글로벌 출처 패턴 ${siblings}건`}
            </span>
          )}
        </p>
        {purpose && <p className="mt-2 max-w-3xl text-sm text-ink-400">{purpose}</p>}
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 border-y border-ink-800 bg-ink-950 divide-y md:divide-y-0 md:divide-x divide-ink-800">
        <div className="min-w-0 p-4 sm:p-6">
          <h4 className="mb-2 text-sm font-semibold text-ink-100">{isEnglish ? 'Global side, our summary' : '글로벌, 자체 요약'}</h4>
          <p className="font-display leading-relaxed text-ink-200">
            {highlightPaired(pattern.globalText, pattern.matchedConcepts, 'global', 'mark-global')}
          </p>
        </div>
        <div className="min-w-0 p-4 sm:p-6">
          <h4 className="mb-2 text-sm font-semibold text-ink-100">{isEnglish ? 'Korean side, our summary' : '한국, 자체 요약'}</h4>
          <p lang="ko" className="font-display leading-relaxed text-ink-200">
            {highlightPaired(pattern.koreanText, pattern.matchedConcepts, 'korean', 'mark-korean')}
          </p>
        </div>
      </div>

      <p className="flex flex-wrap gap-x-5 gap-y-1 px-4 py-3 text-sm text-ink-500 sm:px-6">
        {pattern.semanticMethod === 'multilingual-embedding' && (
          <span>{isEnglish ? 'Semantic similarity' : '의미 유사도'} {pattern.semanticScore}%</span>
        )}
        <span>{isEnglish ? 'Vocabulary overlap' : '어휘 중복'} {pattern.diffusionScore}%</span>
        {pattern.matchedConcepts.length > 0 && (
          <span>
            {isEnglish ? 'Matched terms: ' : '매칭 용어: '}
            {pattern.matchedConcepts.slice(0, 3).map(c => `${c.global} → ${c.korean}`).join('; ')}
          </span>
        )}
      </p>
    </article>
  );
}

/* ── Policy areas ──────────────────────────────────────────── */

function PolicyAreas({ counts, onBrowse }: { counts: Map<string, number>; onBrowse: (category: string) => void }) {
  const { isEnglish } = useLocale();
  return (
    <section className="doc-section">
      <h2 className="section-title mb-4">{isEnglish ? 'Patterns by policy area' : '정책 분야별 패턴'}</h2>
      <ul className="ruled">
        {ECHO_CATEGORIES.filter(cat => counts.get(cat.id)).map(cat => {
          const note = CATEGORY_NOTES[cat.id];
          return (
            <li key={cat.id} className="grid grid-cols-[minmax(0,1fr)_3rem] gap-x-6 gap-y-1 py-3 sm:grid-cols-[14rem_minmax(0,1fr)_3rem]">
              <button type="button" onClick={() => onBrowse(cat.id)} className="text-left font-medium text-signal-primary hover:underline underline-offset-4">
                {isEnglish ? cat.labelEn : cat.labelKo}
              </button>
              <p className="order-last col-span-2 text-sm text-ink-400 sm:order-none sm:col-span-1">
                {note && (isEnglish ? note.en : note.ko)}
                {note?.example && <span className="text-ink-500"> {isEnglish ? 'Example: ' : '예시: '}{note.example}.</span>}
              </p>
              <span className="text-right text-ink-100 font-mono-num">{counts.get(cat.id)}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ── Ranking ───────────────────────────────────────────────── */

function MostCompleteRecords({ patterns }: { patterns: PatternListItem[] }) {
  const { isEnglish } = useLocale();
  const ranked = useMemo(() => [...patterns].sort((a, b) => b.echoStrength - a.echoStrength).slice(0, 10), [patterns]);

  return (
    <section className="doc-section">
      <h2 className="section-title">{isEnglish ? 'Ten most complete records' : '가장 완전한 기록 10건'}</h2>
      <p className="mt-1 mb-4 text-sm text-ink-500">
        {isEnglish ? 'Ranked by how many source, date and tag fields are filled in. The evidence tier is judged separately.' : '출처·날짜·태그 필드가 얼마나 채워졌는지를 기준으로 합니다. 증거 등급은 별도로 판단합니다.'}
      </p>
      <ol className="ruled">
        {ranked.map((p, i) => (
          <li key={p.id} className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-4 py-4">
            <span className="text-ink-500 font-mono-num">{i + 1}</span>
            <div className="min-w-0">
              <Link href={`/pattern/${p.id}`} className="font-medium text-ink-100 hover:underline underline-offset-4">
                {p.echoTitle || p.topic}
              </Link>
              <p className="flex flex-wrap gap-x-4 text-sm text-ink-500">
                {p.confidence === 0
                  ? <span className="font-semibold text-signal-warning">{isEnglish ? 'Draft' : '초안'}</span>
                  : <TierBadge tier={p.confidenceTier} showLabel />}
                <span>{echoCategoryLabel(p.echoCategory, isEnglish)}</span>
                {p.temporalEvidence && <span>{EVIDENCE_LABELS.temporal[p.temporalEvidence][isEnglish ? 'en' : 'ko']}</span>}
                {!p.sourceVerified && <span className="text-signal-warning">{isEnglish ? 'Sources incomplete' : '출처 미비'}</span>}
              </p>
              <div className="mt-2 grid grid-cols-1 gap-x-10 gap-y-2 text-sm leading-relaxed text-ink-300 md:grid-cols-2">
                <p className="line-clamp-3">{highlightPaired(p.globalText, p.matchedConcepts, 'global', 'mark-global')}</p>
                <p lang="ko" className="line-clamp-3">{highlightPaired(p.koreanText, p.matchedConcepts, 'korean', 'mark-korean')}</p>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ── Main component ────────────────────────────────────────── */

export default function TrackerOverview({ onBrowse }: { onBrowse: (category: string) => void }) {
  const { isEnglish } = useLocale();
  const { patterns, loading } = usePatternList();

  const categoryCounts = useMemo(() => {
    const c = new Map<string, number>();
    for (const p of patterns) c.set(p.echoCategory, (c.get(p.echoCategory) || 0) + 1);
    return c;
  }, [patterns]);

  if (loading) {
    return (
      <div className="space-y-14">
        <Definition />
        <ListSkeleton count={3} />
      </div>
    );
  }

  const count = (test: (p: PatternListItem) => boolean) => patterns.filter(test).length;
  const curated = count(p => p.agendaArcProvenance === 'curated');
  const structured = count(p => p.agendaArcProvenance === 'structured');
  const figures = [
    { label: isEnglish ? 'Patterns tracked' : '추적 패턴', value: patterns.length },
    {
      label: isEnglish ? 'Source-linked' : '출처 연결',
      note: isEnglish ? 'Source URLs are present. This is not proof of influence.' : 'URL이 있다는 뜻이며 영향의 증명은 아닙니다.',
      value: count(p => p.sourceVerified),
    },
    { label: isEnglish ? 'Tier A, strongest evidence' : 'A등급, 가장 강한 증거', value: count(p => p.confidenceTier === 'A') },
    {
      label: isEnglish ? 'With an agenda arc' : '의제 경로 포함',
      note: isEnglish ? `${curated} recorded for the pattern, ${structured} built from its other fields.` : `패턴별로 기록 ${curated}, 다른 항목으로 구성 ${structured}.`,
      value: count(p => Boolean(p.purpose)),
    },
  ];

  return (
    <div className="space-y-14">
      <Definition />
      <dl className="ruled text-sm">
        {figures.map(f => (
          <div key={f.label} className="grid grid-cols-[minmax(0,1fr)_4rem] gap-x-6 py-2.5 sm:grid-cols-[16rem_minmax(0,1fr)_4rem]">
            <dt className="text-ink-300">{f.label}</dt>
            <dd className={`order-last col-span-2 text-ink-500 sm:order-none sm:col-span-1 ${f.note ? '' : 'hidden sm:block'}`}>{f.note}</dd>
            <dd className="text-right text-lg leading-none text-ink-100 font-mono-num">{f.value}</dd>
          </div>
        ))}
      </dl>
      <FeaturedPatterns patterns={patterns} />
      <PolicyAreas counts={categoryCounts} onBrowse={onBrowse} />
      <MostCompleteRecords patterns={patterns} />
    </div>
  );
}
