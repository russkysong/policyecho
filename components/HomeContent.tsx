'use client';

import { useEffect, useRef, useState, useMemo } from 'react';
import Link from 'next/link';
import { useLocale } from '@/lib/locale-context';
import EchoHeroCard from '@/components/EchoHeroCard';
import EpistemicBanner from '@/components/EpistemicBanner';
import { type PatternListItem } from '@/lib/patterns-list';
import { usePatternList } from '@/lib/use-pattern-list';
import type { EnrichedPattern } from '@/lib/pattern-enrichment';
import { matrixKoreaRows, NETWORK_CATEGORY_MAP } from '@/lib/matrix-korea-proof';
import {
  ArrowRight, ExternalLink, ChevronDown,
} from 'lucide-react';

function hostLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url.slice(0, 32);
  }
}

/* ── Secondary tools (the "go deeper" layer) ───────────────── */
const routes = [
  {
    href: '/gallery',
    titleEn: 'Gallery',
    titleKo: '갤러리',
    descEn: 'Deck, evidence walls, origin mosaic, and year strip — different lenses on the same corpus.',
    descKo: '덱·증거 벽·기원 모자이크·연도 띠 — 같은 코퍼스를 다른 렌즈로.',
  },
  {
    href: '/tracker',
    titleEn: 'Echo Tracker',
    titleKo: '패턴 추적기',
    descEn: 'The full searchable database, every verified pattern, filterable by topic and network.',
    descKo: '검색 가능한 전체 데이터베이스, 주제·네트워크별로 거르는 모든 검증된 패턴.',
  },
  {
    href: '/ledger',
    titleEn: 'Echo Ledger',
    titleKo: '에코 원장',
    descEn: 'Every global signal set beside its Korean implementation, matched wording highlighted, strongest evidence first.',
    descKo: '모든 글로벌 신호를 한국 실행과 나란히, 매칭 문구를 강조하여 강한 증거부터.',
  },
  {
    href: '/#matrix',
    titleEn: 'Governance Matrix',
    titleKo: '거버넌스 매트릭스',
    descEn: 'Ten international networks mapped to the Korean agencies that implement them.',
    descKo: '10개 국제 네트워크와 이를 이행하는 한국 기관의 매핑.',
  },
  {
    href: '/laws',
    titleEn: 'Korean Law Explorer',
    titleKo: '한국 법령 탐색',
    descEn: 'Direct links to enacted statutes on law.go.kr. Read the source text yourself.',
    descKo: 'law.go.kr 시행 법령 직접 링크. 원문을 직접 확인하세요.',
  },
  {
    href: '/lexicon',
    titleEn: 'Lexicon',
    titleKo: '어휘집',
    descEn: 'The loaded vocabulary of global governance, decoded — what each term sounds like versus what it actually encodes.',
    descKo: '글로벌 거버넌스의 함축적 어휘 해독 — 각 용어가 들리는 바와 실제 함의의 차이.',
  },
];

/* ── How-it-works steps ────────────────────────────────────── */
const steps = [
  {
    titleEn: 'Pin the global agenda',
    titleKo: '글로벌 의제를 고정',
    descEn: 'We start from a specific line in a UN, EU, BIS, or OECD document.',
    descKo: 'UN·EU·BIS·OECD 문서의 특정 문장에서 출발합니다.',
  },
  {
    titleEn: 'Find the Korean echo',
    titleKo: '한국의 패턴을 탐색',
    descEn: 'We locate the Korean law, bill, or agency practice that mirrors it.',
    descKo: '그것을 반영하는 한국의 법·법안·기관 관행을 찾습니다.',
  },
  {
    titleEn: 'Cite the primary sources',
    titleKo: '1차 출처 인용',
    descEn: 'We highlight the matching language and link every claim to its primary source.',
    descKo: '일치하는 표현을 강조하고 모든 주장을 1차 출처에 연결합니다.',
  },
];

/* ── The Kelly chain: 10 governance networks condensed to 5 moves ───────── */
const chain = [
  {
    titleEn: 'Seed',
    titleKo: '씨앗',
    descEn: 'Advocacy and research networks put an idea on the table and build the evidence for it.',
    descKo: '옹호·연구 네트워크가 아이디어를 제시하고 근거를 쌓습니다.',
  },
  {
    titleEn: 'Set',
    titleKo: '고정',
    descEn: 'Policy bodies and standard-setters freeze it into frameworks and soft-law standards.',
    descKo: '정책·기준 설정 기구가 이를 프레임워크와 연성법 표준으로 굳힙니다.',
  },
  {
    titleEn: 'Define',
    titleKo: '정의',
    descEn: 'Treaty bodies and expert committees fix the "correct" reading and train officials to it.',
    descKo: '조약기구·전문가 위원회가 「올바른」 해석을 고정하고 관료를 교육합니다.',
  },
  {
    titleEn: 'Embed',
    titleKo: '내재화',
    descEn: 'It becomes Korean statutes and agency rules — then scorecards grade the compliance.',
    descKo: '한국의 법령·기관 규칙이 되고, 채점표가 이행을 평가합니다.',
  },
  {
    titleEn: 'Lock in',
    titleKo: '고리 닫기',
    descEn: 'Courts, treaty bodies, and funding keep all of it in place.',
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
    defEn: 'Expert networks — central bankers, regulators — that carry the same playbook across borders.',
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
    defEn: '"Voluntary" standards that harden into audits and filings firms must pay for.',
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

/* ── Scroll-reveal hook (no deps) ─────────────────────────── */
function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) { setVisible(true); return; }
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setVisible(true); observer.disconnect(); } },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, visible };
}

function Reveal({ children, className = '', delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const { ref, visible } = useReveal<HTMLDivElement>();
  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ease-out ${className}`}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : 'translateY(20px)',
        transitionDelay: `${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}

/* ── Compact runner-up row ─────────────────────────────────── */
function RunnerRow({ pattern }: { pattern: PatternListItem }) {
  const { isEnglish } = useLocale();
  const src =
    pattern.echoSources[0] ??
    (pattern.koreanSource ? { label: hostLabel(pattern.koreanSource), url: pattern.koreanSource } : null);
  return (
    <div className="group flex items-center gap-2 py-2.5">
      <Link href={`/pattern/${pattern.id}`} className="flex items-center gap-3 min-w-0 flex-1">
        <span
          className={`shrink-0 inline-flex items-center justify-center w-5 h-5 rounded text-[10px] font-mono font-semibold border ${tierBadgeClass(pattern.confidenceTier)}`}
          title={isEnglish ? `Evidence tier ${pattern.confidenceTier}` : `증거 등급 ${pattern.confidenceTier}`}
        >
          {pattern.confidenceTier}
        </span>
        <span className="min-w-0 flex-1 text-sm leading-snug text-ink-300 group-hover:text-ink-100 transition-colors truncate">
          {pattern.echoTitle || pattern.topic}
        </span>
      </Link>
      {src && (
        <a
          href={src.url}
          target="_blank"
          rel="noopener noreferrer"
          title={src.label}
          aria-label="primary source"
          className="shrink-0 text-ink-600 hover:text-signal-primary transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      )}
      <Link
        href={`/pattern/${pattern.id}`}
        aria-label="open pattern"
        className="shrink-0 text-ink-600 group-hover:text-signal-primary transition-colors"
      >
        <ArrowRight className="w-3 h-3" />
      </Link>
    </div>
  );
}

/* Evidence-tier ordering for featuring the best-documented echo first. */
const TIER_RANK: Record<string, number> = { A: 0, B: 1, C: 2, D: 3 };

/* Tier → badge classes (A strongest). Strength is shown as a tier, never a percentage. */
function tierBadgeClass(tier: string): string {
  switch (tier) {
    case 'A': return 'text-signal-success bg-signal-success/10 border-signal-success/30';
    case 'B': return 'text-signal-secondary bg-signal-secondary/10 border-signal-secondary/30';
    case 'C': return 'text-signal-warning bg-signal-warning/10 border-signal-warning/30';
    default: return 'text-ink-400 bg-ink-800/60 border-ink-700/60';
  }
}

/* ── Component ───────────────────────────────────────────── */
export function HomeContent({ featured }: { featured: EnrichedPattern | null }) {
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
  const { patterns, loading } = usePatternList();
  const [latestChange, setLatestChange] = useState<{ date: string; title: string } | null>(null);

  useEffect(() => {
    fetch('/changelog.json')
      .then((r) => r.json())
      .then((d: { date: string; title: string }[]) => {
        if (Array.isArray(d) && d[0]) setLatestChange({ date: d[0].date, title: d[0].title });
      })
      .catch(() => setLatestChange(null));
  }, []);

  /* Stats */
  const verifiedCount = patterns.filter(p => p.sourceVerified && p.confidence > 0).length;
  const agencyCount = useMemo(() => {
    const set = new Set<string>();
    patterns.forEach(p => p.koreanAgency.forEach(a => set.add(a.replace(/\s*\(.*\)$/, ''))));
    return set.size;
  }, [patterns]);
  const originCount = useMemo(() => {
    const set = new Set<string>();
    patterns.forEach(p => p.echoOrigin.forEach(o => o && set.add(o)));
    return set.size;
  }, [patterns]);

  /* Echo patterns per Kelly network lane — same category map the /matrix page uses. */
  const networkPatterns = useMemo(() => {
    const byLane: Record<string, PatternListItem[]> = {};
    for (const row of matrixKoreaRows) {
      const cats = NETWORK_CATEGORY_MAP[row.title] ?? [];
      byLane[row.title] = patterns.filter(p => cats.includes(p.echoCategory));
    }
    return byLane;
  }, [patterns]);

  /* Runner-up rows use the same ranking as the (build-time) featured hero, over the
     slim list. The slim globalText/koreanText already resolve echoData text, so the
     "highlight renders" filter matches the server pick; we drop the featured id to
     surface the next three. */
  const runners = useMemo(
    () =>
      [...patterns]
        .filter(p => {
          if (!p.sourceVerified || p.confidence <= 0 || p.matchedConcepts.length === 0) return false;
          const g = p.globalText.toLowerCase();
          const k = p.koreanText;
          return p.matchedConcepts.some(
            c => (c.global && g.includes(c.global.toLowerCase())) || (c.korean && k.includes(c.korean))
          );
        })
        .sort(
          (a, b) =>
            (TIER_RANK[a.confidenceTier] - TIER_RANK[b.confidenceTier]) ||
            (b.confidence - a.confidence) ||
            (b.diffusionScore - a.diffusionScore)
        )
        .filter(p => p.id !== featured?.id)
        .slice(0, 3),
    [patterns, featured]
  );

  return (
    <div className="min-h-[calc(100dvh-3.5rem)]">

      {/* ═══════ HERO ═══════ */}
      <section className="border-b border-ink-900/60">
        <div className="layout-narrative px-4 sm:px-6 pt-10 pb-10 sm:pt-16 sm:pb-12 lg:pt-20">
          {/* One column below lg. grid-cols-1 is minmax(0,1fr), so long
              unbreakable content (truncated titles) can never widen the track
              past the viewport — the old implicit `auto` column did, which
              clipped the hero at 390px. */}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:gap-12 lg:items-end">
            <div className="min-w-0">
              <p className="mb-4 text-sm text-ink-500">
                {isEnglish ? 'A research tracker of global agendas in Korean law' : '한국 법 속 글로벌 의제를 추적하는 연구 자료'}
              </p>

              <h1 className="max-w-3xl text-[1.75rem] sm:text-4xl lg:text-[3rem] font-semibold tracking-tight text-ink-100 leading-[1.15] sm:leading-[1.1] break-words">
                {isEnglish
                  ? <>Global rules don&rsquo;t stop at borders. Watch them echo into Korean law.</>
                  : '글로벌 규범은 국경에서 멈추지 않습니다. 한국 법 속 뻐꾸기를 추적하세요.'}
              </h1>

              <p className="mt-5 max-w-2xl text-base sm:text-lg text-ink-400 leading-relaxed">
                {isEnglish
                  ? 'PolicyEcho traces how UN, EU, BIS and OECD agendas surface almost word for word in Korean legislation. Every claim links to its primary source.'
                  : 'PolicyEcho는 UN·EU·BIS·OECD 의제가 거의 그대로 한국 법률에 나타나는 과정을 추적합니다. 모든 주장은 1차 출처와 연결됩니다.'}
              </p>

              <div className="mt-7 flex flex-col sm:flex-row flex-wrap gap-3">
                <Link href="/tracker" className="btn btn-editorial gap-2 px-5 py-2.5 text-sm w-full sm:w-auto">
                  {isEnglish ? 'Explore the echoes' : '패턴 탐색하기'}
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a href="#why" className="btn btn-editorial-outline gap-2 px-5 py-2.5 text-sm w-full sm:w-auto">
                  {isEnglish ? 'Why it echoes' : '왜 뻐꾸기일까요'}
                </a>
              </div>
            </div>

            {/* Corpus summary — ruled block, not a card */}
            <div className="min-w-0 border-t border-ink-800 pt-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
              <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                <span className={`text-4xl sm:text-5xl font-semibold font-mono-num tracking-tight text-ink-100 ${loading ? 'opacity-40' : ''}`}>
                  {loading ? '—' : patterns.filter(p => p.confidenceTier === 'A').length}
                </span>
                <span className="text-sm sm:text-base font-medium text-ink-200">
                  {isEnglish ? 'Tier A (strongest evidence)' : 'A등급 (최강 증거)'}
                </span>
                <span className="text-sm text-ink-500">
                  {loading
                    ? (isEnglish ? 'of … tracked' : '· 추적 의제 …건')
                    : (isEnglish
                      ? `of ${patterns.length} tracked · source-linked, not proven causation`
                      : `· 추적 ${patterns.length}건 · 출처 연결(인과 증명 아님)`)}
                </span>
              </div>
              <p className="mt-3 pt-3 border-t border-ink-900 text-sm text-ink-400">
                <span className="font-semibold text-ink-200 font-mono-num">{loading ? '—' : originCount}</span>{' '}
                {isEnglish ? 'global bodies' : '글로벌 기원'}
                <ArrowRight className="inline w-3.5 h-3.5 mx-1.5 text-ink-600 align-[-2px]" aria-hidden />
                <span className="font-semibold text-ink-200 font-mono-num">{loading ? '—' : agencyCount}</span>{' '}
                {isEnglish ? 'Korean agencies' : '한국 기관'}
              </p>
              {latestChange && (
                <Link
                  href="/changelog"
                  className="mt-3 pt-3 border-t border-ink-900 flex min-w-0 items-center gap-1.5 text-xs text-ink-500 hover:text-ink-200 transition-colors"
                >
                  <span className="shrink-0">{isEnglish ? 'Latest update:' : '최근 변경:'}</span>
                  <span className="min-w-0 truncate text-ink-400">{latestChange.title}</span>
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Featured echo — a genuine evidence object, so it keeps its card */}
        {featured && (
          <div className="layout-narrative px-4 sm:px-6 pb-14 sm:pb-16">
            <Reveal delay={100}>
              <EchoHeroCard pattern={featured} />
            </Reveal>

            <Reveal delay={160}>
              <EpistemicBanner className="mt-3" />
            </Reveal>

            {runners.length > 0 && (
              <Reveal delay={200} className="mt-6">
                <h2 className="text-sm text-ink-500 mb-1">
                  {isEnglish ? 'Other strong echoes' : '다른 강한 패턴'}
                </h2>
                <div className="border-t border-ink-800 divide-y divide-ink-900">
                  {runners.map(p => (
                    <RunnerRow key={p.id} pattern={p} />
                  ))}
                </div>
              </Reveal>
            )}
          </div>
        )}
      </section>

      {/* ═══════ WHY IT ECHOES ═══════ */}
      <section id="why" className="layout-narrative px-4 sm:px-6 py-14 sm:py-20 scroll-mt-20 border-b border-ink-900/60">
        <Reveal>
          <h2 className="text-xl sm:text-2xl font-semibold text-ink-100 mb-3">
            {isEnglish ? 'Why does Korean law echo global agendas?' : '왜 글로벌 의제가 한국 법의 뻐꾸기가 될까요?'}
          </h2>
          <p className="text-readable text-ink-400 max-w-3xl">
            {isEnglish
              ? 'Soft law from UN, OECD, BIS, and EU bodies travels through expert and agency networks into Korean statutes — often almost word for word. Below: five moves that chain those networks together.'
              : 'UN·OECD·BIS·EU의 연성법이 전문가·기관 네트워크를 거쳐 한국 법령으로 옮겨 옵니다 — 종종 거의 그대로. 아래는 그 네트워크를 잇는 다섯 단계입니다.'}
            {' '}
            <Link href="/methodology" className="text-ink-200 underline decoration-ink-600 underline-offset-4 hover:decoration-ink-200">
              {isEnglish ? 'Read the method' : '방법론 보기'}
            </Link>
          </p>
        </Reveal>

        {/* Kelly chain — 5 moves, as a numbered ruled list */}
        <Reveal delay={80} className="mt-8">
          <ol className="border-t border-ink-800 divide-y divide-ink-900">
            {chain.map((s, i) => (
              <li key={i} className="grid grid-cols-[2rem_minmax(0,1fr)] sm:grid-cols-[2rem_8rem_minmax(0,1fr)] gap-x-3 gap-y-0.5 py-3">
                <span className="text-sm font-mono-num text-ink-600 tabular-nums">{i + 1}.</span>
                <span className="text-sm font-semibold text-ink-100">{isEnglish ? s.titleEn : s.titleKo}</span>
                <p className="col-start-2 sm:col-start-3 text-readable-sm text-ink-400">{isEnglish ? s.descEn : s.descKo}</p>
              </li>
            ))}
          </ol>
        </Reveal>

        {/* Soft law → statute pathway, as a single line of text */}
        <Reveal delay={90} className="mt-4">
          <p
            className="text-sm text-ink-400"
            aria-label={isEnglish ? 'Soft law to Korean statute pathway' : '연성법에서 한국 법령으로의 경로'}
          >
            <span className="text-ink-500">{isEnglish ? 'Pathway: ' : '경로: '}</span>
            {(isEnglish
              ? ['Soft law', 'Networks', 'Korean statute', 'Agency rule', 'Citizen']
              : ['연성법', '네트워크', '한국 법령', '기관 규칙', '국민']
            ).join(' → ')}
          </p>
        </Reveal>

        {/* The ten networks — ruled accordion list; open a lane to see its Korea proof */}
        <Reveal delay={110} className="mt-12">
          <div id="matrix" className="scroll-mt-20">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 mb-3">
              <h3 className="text-base font-semibold text-ink-100">
                {isEnglish ? 'The ten networks and their Korean evidence' : '10개 네트워크와 한국 실증'}
              </h3>
              <span className="text-xs text-ink-500">
                {isEnglish ? 'Right column: patterns per network' : '오른쪽 숫자: 네트워크별 패턴 수'}
              </span>
            </div>
            <div className="border-t border-ink-800 divide-y divide-ink-900 border-b">
              {matrixKoreaRows.map(row => {
                const pats = networkPatterns[row.title] ?? [];
                return (
                  <details key={row.n} className="group">
                    <summary className="list-none cursor-pointer flex items-start gap-3 py-3 [&::-webkit-details-marker]:hidden">
                      <span className="shrink-0 w-6 pt-px text-sm font-mono-num text-ink-600 tabular-nums">
                        {row.n}.
                      </span>
                      <div className="min-w-0 flex-1 sm:grid sm:grid-cols-[14rem_minmax(0,1fr)] sm:gap-4">
                        <div className="text-sm font-semibold text-ink-100 group-hover:underline group-open:underline underline-offset-4 decoration-ink-600">
                          {row.title}
                        </div>
                        <div className="text-sm text-ink-400 leading-snug">{row.role}</div>
                      </div>
                      <span className="shrink-0 w-8 text-right text-sm font-mono-num text-ink-300 tabular-nums">
                        {loading ? '—' : pats.length}
                      </span>
                      <ChevronDown className="shrink-0 mt-0.5 w-4 h-4 text-ink-600 transition-transform duration-200 group-open:rotate-180" aria-hidden />
                    </summary>

                    <div className="pl-9 pr-1 pb-5 space-y-4 max-w-3xl">
                      <div>
                        <div className="text-xs text-ink-500">{isEnglish ? 'Korean evidence' : '한국 실증'}</div>
                        <p className="text-ink-300 text-readable-sm mt-1">{row.koreaProof}</p>
                        {!isEnglish && <p className="text-ink-400 text-readable-sm mt-2 border-l border-ink-700 pl-4">{row.koreaProofKo}</p>}
                      </div>

                      <div className="border-l-2 border-ink-700 pl-4">
                        <div className="text-xs text-ink-500">{isEnglish ? 'Therefore' : '따라서'}</div>
                        <p className="text-ink-300 text-sm mt-1 leading-relaxed">{row.therefore}</p>
                        {!isEnglish && <p className="text-ink-400 text-sm mt-2 leading-relaxed">{row.thereforeKo}</p>}
                      </div>

                      {pats.length > 0 && (
                        <div>
                          <div className="text-xs text-ink-500">
                            {isEnglish ? 'Related echo patterns' : '관련 패턴'}
                          </div>
                          <ul className="mt-1 space-y-1">
                            {pats.slice(0, 4).map(p => (
                              <li key={p.id}>
                                <Link
                                  href={`/pattern/${p.id}`}
                                  className="text-sm text-ink-200 underline decoration-ink-700 underline-offset-4 hover:decoration-ink-200"
                                >
                                  {p.echoTitle || p.topic}
                                </Link>
                              </li>
                            ))}
                            {pats.length > 4 && (
                              <li>
                                <Link
                                  href={`/tracker?category=${(NETWORK_CATEGORY_MAP[row.title] ?? [])[0] ?? ''}`}
                                  className="text-sm text-ink-500 hover:text-ink-200 transition-colors"
                                >
                                  {isEnglish ? `+${pats.length - 4} more` : `+${pats.length - 4}개 더`}
                                </Link>
                              </li>
                            )}
                          </ul>
                        </div>
                      )}

                      <a href={row.sourceUrl} target="_blank" rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 text-sm text-ink-500 hover:text-ink-200 transition-colors">
                        <ExternalLink className="w-3.5 h-3.5" />
                        {row.sourceLabel}
                      </a>
                    </div>
                  </details>
                );
              })}
            </div>
            <p className="mt-3 text-xs text-ink-500">
              {isEnglish ? 'Ten networks, five moves. Framework: James P. Kelly III.' : '10개 네트워크, 5단계. 틀: James P. Kelly III.'}
            </p>
          </div>
        </Reveal>

        {/* Recurring mechanisms — definition list */}
        <Reveal delay={140} className="mt-12">
          <h3 className="text-base font-semibold text-ink-100 mb-1">
            {isEnglish ? 'The recurring mechanisms' : '반복되는 메커니즘'}
          </h3>
          <p className="text-readable-sm text-ink-400 mb-4 max-w-xl">
            {isEnglish
              ? 'The same handful of forces show up behind almost every echo.'
              : '거의 모든 패턴 뒤에는 같은 몇 가지 힘이 작동합니다.'}
          </p>
          <dl className="border-t border-ink-800 divide-y divide-ink-900">
            {mechanisms.map((m, i) => (
              <div key={i} className="grid gap-x-6 gap-y-0.5 py-3 sm:grid-cols-[14rem_minmax(0,1fr)]">
                <dt className="text-sm">
                  <span className="font-semibold text-ink-100">{isEnglish ? m.termEn : m.termKo}</span>
                  <span className="ml-2 text-ink-500">{isEnglish ? m.termKo : m.termEn}</span>
                </dt>
                <dd className="text-readable-sm text-ink-400">{isEnglish ? m.defEn : m.defKo}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-sm">
            <Link href="/lexicon" className="text-ink-200 underline decoration-ink-600 underline-offset-4 hover:decoration-ink-200">
              {isEnglish ? 'Browse the agenda-wording lexicon' : '어휘집에서 의제 표현 보기'}
            </Link>
          </p>
        </Reveal>
      </section>

      {/* ═══════ HOW WE VERIFY ═══════ */}
      <section id="how" className="layout-narrative px-4 sm:px-6 py-14 sm:py-20 scroll-mt-20 border-b border-ink-900/60">
        <Reveal>
          <h2 className="text-xl sm:text-2xl font-semibold text-ink-100 mb-2">
            {isEnglish ? 'How we verify each echo' : '각 패턴을 검증하는 방법'}
          </h2>
          <p className="text-readable-sm text-ink-400 mb-8 max-w-xl">
            {isEnglish
              ? 'Each pattern goes through three steps, and each step cites a primary source.'
              : '각 패턴은 세 단계를 거치며, 단계마다 1차 출처를 인용합니다.'}
          </p>
        </Reveal>

        <figure className="mb-8 max-w-3xl">
          <video data-workflow-preview controls muted loop playsInline preload="none"
            poster="/media/policy-workflow.jpg" width="960" height="540"
            className="block w-full h-auto rounded-xl border border-ink-800"
            aria-label={isEnglish ? 'PolicyEcho walkthrough: open a pattern, inspect evidence, and check primary sources' : 'PolicyEcho 사용 예시: 패턴 열기, 근거 검토, 1차 출처 확인'}>
            <source src="/media/policy-workflow.mp4" type="video/mp4" />
            <a href="/media/policy-workflow.mp4">{isEnglish ? 'Watch the walkthrough' : '사용 예시 보기'}</a>
          </video>
          <figcaption className="mt-3 text-sm text-ink-400">
            {isEnglish ? 'Open a pattern. Inspect the evidence. Check the primary sources.' : '패턴을 열고, 근거를 검토하고, 1차 출처를 확인하세요.'}
          </figcaption>
        </figure>

        <Reveal>
          <ol className="border-t border-ink-800 divide-y divide-ink-900 max-w-3xl">
            {steps.map((step, i) => (
              <li key={i} className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 py-3">
                <span className="text-sm font-mono-num text-ink-600 tabular-nums">{i + 1}.</span>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-ink-100">
                    {isEnglish ? step.titleEn : step.titleKo}
                  </h3>
                  <p className="text-readable-sm text-ink-400">
                    {isEnglish ? step.descEn : step.descKo}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </Reveal>
      </section>

      {/* ═══════ GO DEEPER ═══════ */}
      <section className="layout-narrative px-4 sm:px-6 py-14 sm:py-20">
        <Reveal>
          <h2 className="text-xl sm:text-2xl font-semibold text-ink-100 mb-2">
            {isEnglish ? 'Go deeper' : '더 깊이 보기'}
          </h2>
          <p className="text-readable-sm text-ink-400 mb-6 max-w-xl">
            {isEnglish
              ? 'Six views of one database. Every pattern links back to primary sources.'
              : '하나의 데이터베이스, 여섯 가지 보기. 모든 패턴은 1차 출처로 이어집니다.'}
          </p>
        </Reveal>

        <Reveal>
          <ul className="border-t border-ink-800 divide-y divide-ink-900 border-b">
            {routes.map(route => (
              <li key={route.href}>
                <Link
                  href={route.href}
                  className="group grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[12rem_minmax(0,1fr)_auto] items-baseline gap-x-4 gap-y-0.5 py-3"
                >
                  <span className="text-sm font-semibold text-ink-100 group-hover:underline underline-offset-4 decoration-ink-600">
                    {isEnglish ? route.titleEn : route.titleKo}
                  </span>
                  <ArrowRight className="sm:order-last w-3.5 h-3.5 text-ink-600 group-hover:text-ink-200 transition-colors self-center" aria-hidden />
                  <span className="col-span-2 sm:col-span-1 text-readable-sm text-ink-400">
                    {isEnglish ? route.descEn : route.descKo}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Reveal>
      </section>

      {/* ═══════ SOURCING NOTE ═══════ */}
      <section className="border-t border-ink-900/60">
        <div className="layout-narrative px-4 sm:px-6 py-10 sm:py-12">
          <Reveal>
            <p className="text-readable-sm text-ink-400 max-w-2xl">
              {isEnglish
                ? 'Every pattern links to the original global document and the matching Korean statute, so each claim can be checked against its source.'
                : '모든 패턴은 원본 글로벌 문서와 일치하는 한국 법령에 연결되어, 각 주장을 출처와 대조해 확인할 수 있습니다.'}
            </p>
          </Reveal>
        </div>
      </section>

      {/* ═══════ FOOTER ═══════ */}
      <footer className="border-t border-ink-900/60">
        <div className="layout-narrative px-4 sm:px-6 py-5 flex flex-col gap-2">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <span className="text-caption text-ink-600 font-mono">
              {loading ? '…' : patterns.length} patterns · {loading ? '…' : patterns.filter(p => p.confidenceTier === 'A').length} Tier A · {loading ? '…' : verifiedCount} source-linked · {loading ? '…' : agencyCount} agencies
            </span>
            <span className="text-caption text-ink-600 font-mono">
              © 2026 russkysong · MIT
            </span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-caption text-ink-600 font-mono">
            <span>No cookies. Cookie-free Cloudflare Web Analytics.</span>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <a
                href="https://russkysong.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-signal-primary transition-colors link-underline"
              >
                russkysong.com
              </a>
              <a
                href="https://codeberg.org/russkysong/policyecho"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-signal-primary transition-colors link-underline"
              >
                Source
              </a>
              <a
                href="https://codeberg.org/russkysong/policyecho/src/branch/main/SECURITY.md"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-signal-primary transition-colors link-underline"
              >
                Security
              </a>
              <a
                href="mailto:admin@russkysong.com"
                className="hover:text-signal-primary transition-colors link-underline"
              >
                admin@russkysong.com
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
