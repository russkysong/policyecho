'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, ExternalLink } from 'lucide-react';
import { useLocale } from '@/lib/locale-context';
import { Apparatus, gapLabel, Spread, TextStatusLabel } from '@/components/Facing';
import EpistemicBanner from '@/components/EpistemicBanner';
import { highlightPaired } from '@/lib/highlight-paired';
import { matrixKoreaRows } from '@/lib/matrix-korea-proof';
import { EVIDENCE_LABELS, type ConfidenceTier } from '@/lib/confidence-tier';
import { NAV, OTHER_PAGES } from '@/lib/navigation';
import type { FacingRecord, HomeData } from '@/lib/home-data';

/* ── How-it-works steps ────────────────────────────────────── */
const steps = [
  {
    titleEn: 'Identify the global text',
    titleKo: '글로벌 의제를 고정',
    descEn: 'Each entry starts from a specific passage in a UN, EU, BIS or OECD document.',
    descKo: 'UN·EU·BIS·OECD 문서의 특정 문장에서 출발합니다.',
  },
  {
    titleEn: 'Find the Korean counterpart',
    titleKo: '한국의 패턴을 탐색',
    descEn: 'We look for the Korean law, bill or agency practice that uses the same concept or wording.',
    descKo: '그것을 반영하는 한국의 법·법안·기관 관행을 찾습니다.',
  },
  {
    titleEn: 'Cite the primary sources',
    titleKo: '1차 출처 인용',
    descEn: 'Matching language is marked in both texts, and both documents are linked.',
    descKo: '일치하는 표현을 강조하고 모든 주장을 1차 출처에 연결합니다.',
  },
];

/* ── The Kelly chain: 10 governance networks condensed to 5 moves ───────── */
const chain = [
  {
    titleEn: 'Seed',
    titleKo: '씨앗',
    descEn: 'Advocacy and research networks propose an idea and build the evidence for it.',
    descKo: '옹호·연구 네트워크가 아이디어를 제시하고 근거를 쌓습니다.',
  },
  {
    titleEn: 'Set',
    titleKo: '고정',
    descEn: 'Policy bodies and standard-setters write it into frameworks and soft-law standards.',
    descKo: '정책·기준 설정 기구가 이를 프레임워크와 연성법 표준으로 굳힙니다.',
  },
  {
    titleEn: 'Define',
    titleKo: '정의',
    descEn: 'Treaty bodies and expert committees settle its interpretation and train officials in it.',
    descKo: '조약기구·전문가 위원회가 「올바른」 해석을 고정하고 관료를 교육합니다.',
  },
  {
    titleEn: 'Embed',
    titleKo: '내재화',
    descEn: 'It enters Korean statutes and agency rules, and compliance is then scored.',
    descKo: '한국의 법령·기관 규칙이 되고, 채점표가 이행을 평가합니다.',
  },
  {
    titleEn: 'Lock in',
    titleKo: '고리 닫기',
    descEn: 'Courts, treaty bodies and funding conditions maintain it.',
    descKo: '법원·조약기구·자금이 이 모든 것을 유지합니다.',
  },
];

/* ── Recurring diffusion mechanisms (plain-language, from the glossary) ──── */
const mechanisms = [
  {
    termEn: 'Soft law',
    termKo: '연성법',
    defEn: 'Non-binding guidelines and frameworks that still become the default.',
    defKo: '구속력은 없지만 사실상 기본값이 되는 가이드라인·프레임워크.',
  },
  {
    termEn: 'Epistemic communities',
    termKo: '인식 공동체',
    defEn: 'Expert networks, such as central bankers and regulators, that share methods across borders.',
    defKo: '중앙은행가·규제당국 등 같은 각본을 국경 너머로 옮기는 전문가 네트워크.',
  },
  {
    termEn: 'Emulation',
    termKo: '모방',
    defEn: 'Copying what peer countries and global bodies have already adopted.',
    defKo: '동료 국가·국제기구가 이미 채택한 것을 따라 함.',
  },
  {
    termEn: 'Coercion via standards',
    termKo: '표준을 통한 강제',
    defEn: 'Voluntary standards that become audit and disclosure requirements in practice.',
    defKo: '기업이 비용을 치르는 감사·공시로 굳어지는 「자율」 표준.',
  },
  {
    termEn: 'Policy learning',
    termKo: '정책 학습',
    defEn: "Studying and importing another country's successful policy.",
    defKo: '다른 국가의 성공한 정책을 학습하여 도입.',
  },
  {
    termEn: 'Judicial dialogue',
    termKo: '사법 대화',
    defEn: 'Korean courts citing international rulings, embedding global norms into national law.',
    defKo: '한국 법원이 국제 판결을 인용하여 글로벌 규범을 국내법에 내재화.',
  },
];

const LIKELIHOOD: Record<string, string> = { 'very high': 'Very likely', high: 'Likely', medium: 'Possible' };

function Maker({ by, year, ko }: { by: string; year?: number; ko?: boolean }) {
  return <p lang={ko ? 'ko' : undefined} className="text-sm text-ink-500">{[by, year].filter(Boolean).join(', ')}</p>;
}

function Grade({ tier, gap, isEnglish }: { tier: ConfidenceTier; gap: number | null; isEnglish: boolean }) {
  return (
    <>
      <span className="text-[1.0625rem] font-semibold leading-[1.625rem] text-ink-100">
        <span className="lg:hidden">{isEnglish ? 'Tier ' : ''}</span>{tier}
      </span>
      <span>{gapLabel(gap, isEnglish)}</span>
    </>
  );
}

function RecordPair({ record: r, isEnglish }: { record: FacingRecord; isEnglish: boolean }) {
  return (
    <article>
      <Spread
        sides="named"
        className="pt-10 pb-3 lg:pb-5"
        left={
          <>
            <h3 className="facing-head">
              <Link href={`/pattern/${r.id}`} className="decoration-1 underline-offset-4 hover:text-signal-primary hover:underline">
                {r.left.title}
              </Link>
            </h3>
            <Maker by={r.left.by} year={r.left.year} />
            <p className="facing-text mt-2.5">{highlightPaired(r.left.text, r.concepts, 'global', 'mark-global')}</p>
            <Apparatus concepts={r.concepts} className="mt-3" />
          </>
        }
        centre={<Grade tier={r.tier} gap={r.gap} isEnglish={isEnglish} />}
        right={
          <>
            <p lang="ko" className="facing-head">{r.right.title}</p>
            <Maker by={r.right.by} year={r.right.year} ko />
            <p lang="ko" className="facing-text mt-2.5">{highlightPaired(r.right.text, r.concepts, 'korean', 'mark-korean')}</p>
          </>
        }
      />
    </article>
  );
}

function PartHead({ children, ko }: { children: string; ko?: boolean }) {
  return <h2 lang={ko ? 'ko' : undefined} className="facing-head pt-4 lg:text-[1.5rem]">{children}</h2>;
}

export function HomeContent({ data }: { data: HomeData }) {
  useEffect(() => {
    // Play the silent walkthrough only while it is visible and motion is welcome.
    const preview = document.querySelector<HTMLVideoElement>('video[data-workflow-preview]');
    if (preview) {
      const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
      let visible = false;
      const update = () => {
        if (visible && !motion.matches && !document.hidden) preview.play().catch(() => {});
        else preview.pause();
      };
      const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        update();
      }, { threshold: 0.25 });
      observer.observe(preview);
      motion.addEventListener('change', update);
      document.addEventListener('visibilitychange', update);
      return () => {
        observer.disconnect();
        motion.removeEventListener('change', update);
        document.removeEventListener('visibilitychange', update);
        preview.pause();
      };
    }
  }, []);

  const { isEnglish } = useLocale();
  const [latestChange, setLatestChange] = useState<{ date: string; title: string } | null>(null);

  useEffect(() => {
    fetch('/changelog.json')
      .then((r) => r.json())
      .then((d: { date: string; title: string }[]) => {
        if (Array.isArray(d) && d[0]) setLatestChange({ date: d[0].date, title: d[0].title });
      })
      .catch(() => setLatestChange(null));
  }, []);

  const { opening } = data;
  const lead = data.forecasts.slice(0, 3);
  const restForecasts = data.forecasts.slice(3);
  const figures = [
    { en: 'Both sources checked', ko: '양쪽 출처 확인', value: data.bothChecked },
    { en: 'Global bodies', ko: '글로벌 기관', value: data.origins },
    { en: 'Korean agencies', ko: '한국 기관', value: data.agencies },
    { en: 'Forecasts, our estimates', ko: '예측(자체 추정)', value: data.forecastTotal },
  ];

  return (
    <div>
      {/* ═══════ TITLE PAGES ═══════ */}
      <Spread
        className="title-pages pt-10 pb-12 lg:pt-16 lg:pb-16"
        left={
          <>
            <h1 className="facing-title">How global policy language enters Korean law</h1>
            <p className="mt-6 max-w-[31rem] text-[1.125rem] leading-[1.62] text-ink-400 lg:text-[1.1875rem]">
              PolicyEcho records where the wording and concepts of UN, EU, BIS and OECD documents reappear in Korean
              statutes, agency rules and national plans. Each entry sets the two sides next to each other, grades the
              evidence, and links the primary sources.
            </p>
            <p className="mt-7 flex flex-wrap gap-x-8 gap-y-3 text-[1.125rem] font-semibold">
              <Link href="/tracker" className="border-b border-ink-100 pb-1 hover:border-signal-primary hover:text-signal-primary">
                All {data.total} patterns
              </Link>
              <Link href="/forecast" className="border-b border-ink-100 pb-1 hover:border-signal-primary hover:text-signal-primary">
                What Korea may adopt next
              </Link>
            </p>
          </>
        }
        right={
          <div lang="ko" className="max-lg:pb-2 max-lg:pt-1">
            <p className="facing-title" role="presentation">글로벌 정책 언어는 어떻게 한국 법이 되는가</p>
            <p className="mt-6 max-w-[31rem] text-[1.0625rem] leading-[1.85] text-ink-400">
              PolicyEcho는 UN·EU·BIS·OECD 문서의 표현과 개념이 한국 법령·기관 규칙·국가계획에 다시 나타나는 사례를 기록합니다.
              각 항목은 두 쪽을 나란히 놓고 증거 등급을 매기며 1차 출처를 연결합니다.
            </p>
          </div>
        }
      />

      {/* ═══════ THE RECORD, FACING ═══════ */}
      <section aria-label={isEnglish ? 'Examples from the record' : '기록 예시'}>
        <Spread
          rule
          className="max-lg:!hidden"
          left={<p className="pt-4">{isEnglish ? 'Global side' : '글로벌'}</p>}
          centre={<span className="pt-[1.125rem]">{isEnglish ? 'Tier, gap' : '등급, 시차'}</span>}
          right={<p className="pt-4">{isEnglish ? 'Korean side' : '한국'}</p>}
        />

        <article>
          <Spread
            sides="named"
            className="pt-8 pb-4 lg:pt-9 lg:pb-8"
            left={
              <>
                <h3 className="facing-head">
                  <Link href={`/pattern/${opening.id}`} className="decoration-1 underline-offset-4 hover:text-signal-primary hover:underline">
                    {opening.left.title}
                  </Link>
                </h3>
                <Maker by={opening.left.by} year={opening.left.year} />
                <TextStatusLabel status="quotation" isEnglish={isEnglish} className="mt-3" />
                <blockquote className="mt-1">
                  <p className="facing-text facing-text-lg">
                    <span className="block text-ink-500">{opening.left.head}</span>
                    {opening.left.text}
                  </p>
                </blockquote>
              </>
            }
            centre={<Grade tier={opening.tier} gap={opening.gap} isEnglish={isEnglish} />}
            right={
              <>
                <p lang="ko" className="facing-head">{opening.right.title}</p>
                <Maker by={opening.right.by} year={opening.right.year} ko />
                <TextStatusLabel status="quotation" isEnglish={isEnglish} className="mt-3" />
                <blockquote className="mt-1">
                  <p lang="ko" className="facing-text facing-text-lg">
                    <span className="block text-ink-500">{opening.right.head}</span>
                    {opening.right.text}
                  </p>
                </blockquote>
              </>
            }
          />
        </article>

        {/* The remaining records give both sides in our own words, so the label heads the whole run. */}
        <Spread
          className="pt-10 lg:pt-12 max-lg:[&>.leaf-r]:hidden"
          left={
            <p data-text-status="summary" className="border-t border-ink-800 pt-3 text-sm italic text-ink-500">
              {isEnglish ? 'From here both sides are PolicyEcho summaries, not quotations.' : '아래 양쪽은 모두 PolicyEcho 요약이며 원문 인용이 아닙니다.'}
            </p>
          }
          right={
            <p lang="ko" data-text-status="summary" className="border-t border-ink-800 pt-3 text-sm text-ink-500">
              아래 글은 PolicyEcho가 쓴 요약입니다. 원문은 각 항목에서 열 수 있습니다.
            </p>
          }
        />
        {data.records.map((r) => <RecordPair key={r.id} record={r} isEnglish={isEnglish} />)}
        <Spread
          sides="loose"
          className="pt-8 pb-16 lg:pt-10 lg:pb-24"
          left={<EpistemicBanner />}
          right={
            <p>
              <Link href="/ledger" className="text-link">
                {isEnglish ? `The ${data.tiers.A} best-supported patterns` : `근거가 가장 강한 ${data.tiers.A}건`}
              </Link>
            </p>
          }
        />
      </section>

      {/* ═══════ FORECAST ═══════ */}
      <section id="forecast" className="scroll-mt-20" aria-labelledby="forecast-title">
        <Spread
          rule
          sides="loose"
          className="pb-2"
          left={
            <>
              <h2 id="forecast-title" className="facing-title pt-6 !text-[2rem] lg:!text-[2.625rem]">
                {isEnglish ? 'What Korea may adopt next' : '한국이 다음에 받아들일 수 있는 것'}
              </h2>
            </>
          }
          centre={<span className="pt-2 font-semibold text-signal-primary lg:pt-[2.35rem]">{isEnglish ? 'Estimates' : '추정'}</span>}
          right={
            <p className="max-w-[30rem] text-ink-400 lg:pt-[2.1rem]">
              {isEnglish
                ? 'These are our judgement, not recorded cases. Each one lists its reasons and the signs to watch for.'
                : '기록된 사례가 아니라 저희의 판단입니다. 항목마다 이유와 지켜볼 신호를 적었습니다.'}
            </p>
          }
        />
        <Spread
          className="max-lg:!hidden"
          left={<p className="border-t border-ink-800 pt-3 text-sm text-ink-500 mt-6">{isEnglish ? 'Global rule today' : '현재 글로벌 규범'}</p>}
          right={<p className="border-t border-ink-800 pt-3 text-sm text-ink-500 mt-6">{isEnglish ? 'Korean law today, as we read it' : '현재 한국 법(저희 해석)'}</p>}
        />
        {lead.map((f) => (
          <Spread
            key={f.id}
            sides="named"
            className="pt-8 pb-2 lg:pb-4"
            left={
              <>
                <h3 className="facing-head">
                  <Link href={`/forecast#${f.id}`} className="decoration-1 underline-offset-4 hover:text-signal-primary hover:underline">{f.title}</Link>
                </h3>
                <p className="mt-2">{f.globalRule}</p>
              </>
            }
            centre={
              <>
                <span className="font-semibold leading-[1.625rem] text-ink-100">{f.window}</span>
                <span>{LIKELIHOOD[f.likelihood]}</span>
              </>
            }
            right={
              <>
                <p className="lg:pt-[2.125rem]">{f.koreaNow}</p>
                {f.signal && (
                  <p className="mt-2 text-sm text-ink-500">
                    {isEnglish ? 'Watch for: ' : '지켜볼 신호: '}{f.signal}
                  </p>
                )}
              </>
            }
          />
        ))}
        <Spread
          sides="loose"
          className="pt-8 pb-16 lg:pb-24"
          left={
            restForecasts.length > 0 && (
              <p>
                <span className="text-ink-500">{isEnglish ? 'Also: ' : '그 밖에: '}</span>
                {restForecasts.map((f, i) => (
                  <span key={f.id}>
                    <Link href={`/forecast#${f.id}`} className="text-link">{f.title}</Link>
                    {i < restForecasts.length - 1 ? '; ' : ''}
                  </span>
                ))}
              </p>
            )
          }
          right={
            <p>
              <Link href="/forecast" className="text-link">
                {isEnglish ? 'All forecasts, with reasons and sources' : '모든 예측, 이유와 출처'}
              </Link>
            </p>
          }
        />
      </section>

      {/* ═══════ CONTENTS ═══════ */}
      <section aria-labelledby="contents-title">
        <Spread
          rule
          sides="loose"
          className="pb-16 lg:pb-24"
          left={
            <>
              <h2 id="contents-title" className="facing-head pt-4 lg:text-[1.5rem]">{isEnglish ? 'Contents by policy area' : '정책 분야별 차례'}</h2>
              <ul className="mt-4">
                {data.areas.map((a) => (
                  <li key={a.id}>
                    <Link href={`/tracker?category=${a.id}`} className="group flex min-h-[2.25rem] items-baseline gap-2 hover:text-signal-primary">
                      <span>{a.label}</span>
                      <span aria-hidden className="min-w-4 flex-1 translate-y-[-0.2em] border-b border-dotted border-ink-700" />
                      <span className="font-mono-num">{a.count}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          }
          right={
            <>
              <PartHead>{isEnglish ? 'How strong the evidence is' : '증거의 강도'}</PartHead>
              <dl className="mt-4 space-y-2.5">
                {(['A', 'B', 'C', 'D'] as const).map((t) => (
                  <div key={t} className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] gap-x-2">
                    <dt className="font-semibold">{t}</dt>
                    <dd className="text-ink-400">{(isEnglish ? EVIDENCE_LABELS.tier[t].en : EVIDENCE_LABELS.tier[t].ko).split(' — ')[0]}</dd>
                    <dd className="font-mono-num">{data.tiers[t]}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4">
                <Link href="/methodology" className="text-link">{isEnglish ? 'How we grade' : '등급 기준'}</Link>
              </p>
              <dl className="mt-8 border-t border-ink-800 pt-4">
                {figures.map((f) => (
                  <div key={f.en} className="flex items-baseline justify-between gap-4 py-1">
                    <dt className="text-ink-400">{isEnglish ? f.en : f.ko}</dt>
                    <dd className="font-mono-num">{f.value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 border-t border-ink-800 pt-4 text-ink-400">
                {isEnglish
                  ? `The global text has the earlier year in ${data.gaps.globalFirst} of ${data.gaps.total} dated patterns. `
                  : `연도가 있는 ${data.gaps.total}건 중 ${data.gaps.globalFirst}건에서 글로벌 문서가 앞섭니다. `}
                <Link href="/tracker?view=timeline" className="text-link whitespace-nowrap">{isEnglish ? 'See the timeline' : '타임라인 보기'}</Link>
              </p>
              {latestChange && (
                <p className="mt-4 text-sm text-ink-500">
                  {isEnglish ? 'Last update: ' : '최근 변경: '}
                  <Link href="/changelog" className="text-link">{latestChange.title}</Link>
                  {`, ${latestChange.date}`}
                </p>
              )}
            </>
          }
        />
      </section>

      {/* ═══════ HOW IT HAPPENS, HOW IT IS CHECKED ═══════ */}
      <section id="why" className="scroll-mt-20">
        <Spread
          rule
          sides="loose"
          className="pb-14 lg:pb-20"
          left={
            <>
              <PartHead>{isEnglish ? 'Why Korean law echoes global agendas' : '왜 한국 법에 글로벌 의제가 나타나는가'}</PartHead>
              <p className="mt-3 text-ink-400">
                {isEnglish
                  ? 'Soft law from UN, OECD, BIS and EU bodies reaches Korean statutes through expert and agency networks, sometimes with its wording largely intact. The process can be described in five stages.'
                  : 'UN·OECD·BIS·EU의 연성법은 전문가·기관 네트워크를 거쳐 한국 법령에 도달하며, 표현이 거의 그대로 남는 경우도 있습니다. 그 과정은 다섯 단계로 설명할 수 있습니다.'}
              </p>
              <ol className="mt-5 space-y-3">
                {chain.map((s, i) => (
                  <li key={s.titleEn} className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-2">
                    <span className="font-mono-num text-ink-500">{i + 1}</span>
                    <p>
                      <b className="font-semibold">{isEnglish ? s.titleEn : s.titleKo}.</b>{' '}
                      <span className="text-ink-400">{isEnglish ? s.descEn : s.descKo}</span>
                    </p>
                  </li>
                ))}
              </ol>
            </>
          }
          right={
            <>
              <PartHead>{isEnglish ? 'Recurring mechanisms' : '반복되는 메커니즘'}</PartHead>
              <dl className="mt-3 space-y-3">
                {mechanisms.map((m) => (
                  <div key={m.termEn}>
                    <dt className="inline font-semibold">
                      {isEnglish ? m.termEn : m.termKo}{' '}
                      <span lang={isEnglish ? 'ko' : undefined} className="text-[0.9em] font-normal text-ink-500">{isEnglish ? m.termKo : m.termEn}</span>
                    </dt>
                    <dd className="text-ink-400">{isEnglish ? m.defEn : m.defKo}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-5">
                <Link href="/lexicon" className="text-link">{isEnglish ? 'More terms in the dictionary' : '사전에서 더 보기'}</Link>
              </p>
            </>
          }
        />
      </section>

      {/* Full width: the ten networks are a table, not a pair. */}
      <section id="matrix" className="page scroll-mt-20 pb-16 lg:pb-24">
        <div className="doc-section">
          <h2 className="section-title">{isEnglish ? 'The ten networks and their Korean evidence' : '10개 네트워크와 한국 실증'}</h2>
          <p className="mb-5 mt-2 text-ink-500">
            {isEnglish
              ? 'Framework: James P. Kelly III. Figures are patterns recorded per network. Open a row for the evidence.'
              : '틀: James P. Kelly III. 숫자는 네트워크별 패턴 수입니다. 행을 열면 근거가 보입니다.'}
          </p>
          <div className="ruled">
            {matrixKoreaRows.map((row, i) => {
              const net = data.networks[i];
              return (
                <details key={row.n} className="group">
                  <summary className="list-none cursor-pointer flex items-baseline gap-3 py-3 [&::-webkit-details-marker]:hidden">
                    <span className="shrink-0 w-7 text-ink-500 font-mono-num">{row.n}</span>
                    <div className="min-w-0 flex-1 sm:grid sm:grid-cols-[14rem_minmax(0,1fr)] sm:gap-4">
                      <div className="font-semibold text-ink-100 group-hover:underline underline-offset-4">{row.title}</div>
                      <div className="text-ink-400">{row.role}</div>
                    </div>
                    <span className="shrink-0 w-10 text-right text-ink-100 font-mono-num">{net.count}</span>
                    <ChevronDown className="shrink-0 self-center w-4 h-4 text-ink-500 transition-transform duration-200 group-open:rotate-180" aria-hidden />
                  </summary>

                  <div className="pl-10 pb-6 space-y-4 max-w-[46rem] text-readable text-ink-300">
                    <p>{row.koreaProof}</p>
                    {!isEnglish && <p>{row.koreaProofKo}</p>}
                    <p>
                      <span className="font-semibold text-ink-100">{isEnglish ? 'Therefore: ' : '따라서: '}</span>
                      {isEnglish ? row.therefore : row.thereforeKo}
                    </p>
                    {net.count > 0 && (
                      <ul className="space-y-1">
                        {net.examples.map(p => (
                          <li key={p.id}>
                            <Link href={`/pattern/${p.id}`} className="text-link">{p.title}</Link>
                          </li>
                        ))}
                        {net.count > 4 && (
                          <li>
                            <Link href={`/tracker?category=${net.firstArea}`} className="text-link">
                              {isEnglish ? `${net.count - 4} more in all patterns` : `전체 목록에서 ${net.count - 4}건 더 보기`}
                            </Link>
                          </li>
                        )}
                      </ul>
                    )}
                    <p className="text-sm">
                      <a href={row.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-link inline-flex items-center gap-1.5">
                        {row.sourceLabel}
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden />
                      </a>
                    </p>
                  </div>
                </details>
              );
            })}
          </div>
        </div>
      </section>

      <section id="how" className="scroll-mt-20">
        <Spread
          rule
          sides="loose"
          className="pb-14 lg:pb-20"
          left={
            <>
              <PartHead>{isEnglish ? 'How each pattern is checked' : '각 패턴을 검증하는 방법'}</PartHead>
              <ol className="mt-4 space-y-4">
                {steps.map((step, i) => (
                  <li key={step.titleEn} className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-2">
                    <span className="font-mono-num text-ink-500">{i + 1}</span>
                    <div>
                      <h3 className="font-semibold">{isEnglish ? step.titleEn : step.titleKo}</h3>
                      <p className="text-ink-400">{isEnglish ? step.descEn : step.descKo}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </>
          }
          right={
            <div className="pt-5">
          <figure className="min-w-0">
            <video data-workflow-preview controls muted loop playsInline preload="none"
              poster="/media/policy-workflow.jpg?v=2" width="960" height="960"
              className="block w-full h-auto border border-ink-800"
              aria-label={isEnglish ? 'PolicyEcho walkthrough: open a pattern, inspect evidence, and check primary sources' : 'PolicyEcho 사용 예시: 패턴 열기, 근거 검토, 1차 출처 확인'}>
              <source src="/media/policy-workflow.mp4?v=2" type="video/mp4" />
              <a href="/media/policy-workflow.mp4?v=2">{isEnglish ? 'Watch the walkthrough' : '사용 예시 보기'}</a>
            </video>
            <figcaption className="mt-2 text-sm text-ink-500">
              {isEnglish ? 'Walkthrough: opening a pattern, reading its evidence, and checking the primary sources.' : '사용 예시: 패턴을 열고, 근거를 읽고, 1차 출처를 확인합니다.'}
            </figcaption>
          </figure>
            </div>
          }
        />
      </section>

      <section aria-labelledby="other-title">
        <Spread
          rule
          sides="loose"
          className="pb-12 lg:pb-20"
          left={
            <>
              <h2 id="other-title" className="facing-head pt-4 lg:text-[1.5rem]">{isEnglish ? 'The main pages' : '주요 페이지'}</h2>
              <PageList pages={NAV.slice(1).map((n) => ({ href: n.href, label: n.label, note: n.note ?? '' }))} />
            </>
          }
          right={
            <>
              <PartHead>{isEnglish ? 'Other ways to read the record' : '기록을 보는 다른 방법'}</PartHead>
              <PageList pages={[...OTHER_PAGES]} />
            </>
          }
        />
      </section>
    </div>
  );
}

function PageList({ pages }: { pages: { href: string; label: string; note: string }[] }) {
  return (
    <ul className="mt-4 space-y-2.5">
      {pages.map((p) => (
        <li key={p.href}>
          <Link href={p.href} className="text-link font-semibold">{p.label}</Link>
          <span className="block text-ink-500">{p.note}</span>
        </li>
      ))}
    </ul>
  );
}
