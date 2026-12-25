'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import TrustPageLayout, { TrustRailBlock } from '@/components/TrustPageLayout';
import TierBadge from '@/components/TierBadge';
import EpistemicBanner from '@/components/EpistemicBanner';
import { echoCategoryLabel } from '@/lib/echo-categories';
import { useLocale } from '@/lib/locale-context';
import { usePatternList } from '@/lib/use-pattern-list';
import type { PatternListItem } from '@/lib/patterns-list';

/** Stable statute permalink for 인공지능 발전과 신뢰 기반 조성 등에 관한 기본법. */
const AI_BASIC_ACT_URL = 'https://www.law.go.kr/lsInfoP.do?lsId=014820';
const AI_BASIC_ACT_LSID = '014820';

/** Flagship + satellite pattern ids that should surface even if Korean URL variants differ. */
const FEATURED_IDS = [
  'ai-high-impact-1',
  'ai-fria-1',
  'ai-local-rep-1',
  'ai-1',
  'ai-framework-1',
  'deepfake-1',
  'eu-ai-act-2',
  'eu-ai-act-korea',
  'eu-ai-office-1',
  'unesco-ai-ethics-1',
  'oecd-ai-1',
  'oecd-ai-principles-2',
  'g7-ai-governance-2',
] as const;

function isAiBasicActSource(url?: string): boolean {
  if (!url) return false;
  return url.includes(`lsId=${AI_BASIC_ACT_LSID}`) || /인공지능\s*기본법|인공지능발전과신뢰/i.test(url);
}

function rankPattern(p: PatternListItem): number {
  const tierRank: Record<string, number> = { A: 0, B: 1, C: 2, D: 3 };
  const featured = (FEATURED_IDS as readonly string[]).indexOf(p.id);
  const feat = featured === -1 ? 50 : featured;
  return feat * 10 + (tierRank[p.confidenceTier] ?? 9);
}

export default function AiBasicActDossier() {
  const { isEnglish } = useLocale();
  const { patterns, loading } = usePatternList();

  const related = useMemo(() => {
    const byId = new Map(patterns.map((p) => [p.id, p]));
    const picked = new Map<string, PatternListItem>();

    for (const id of FEATURED_IDS) {
      const p = byId.get(id);
      if (p) picked.set(id, p);
    }
    for (const p of patterns) {
      if (isAiBasicActSource(p.koreanSource)) picked.set(p.id, p);
      // High-signal AI Act / FRIA / local-rep wording without forcing every ai-* row
      if (
        p.echoCategory === 'ai' &&
        /high-?impact|high-?risk|fria|fundamental.?rights|local.?rep|authorised representative|국내\s*대리|고영향|기본권\s*영향/i.test(
          `${p.topic} ${p.globalText} ${p.koreanText}`,
        )
      ) {
        picked.set(p.id, p);
      }
    }
    return [...picked.values()].sort((a, b) => rankPattern(a) - rankPattern(b));
  }, [patterns]);

  const tierCounts = useMemo(() => {
    const c: Record<string, number> = { A: 0, B: 0, C: 0, D: 0 };
    for (const p of related) c[p.confidenceTier] = (c[p.confidenceTier] ?? 0) + 1;
    return c;
  }, [related]);

  return (
    <TrustPageLayout
      crumb={isEnglish ? 'AI Basic Act dossier' : '인공지능기본법 자료집'}
      title={isEnglish ? 'AI Basic Act dossier' : '인공지능기본법 자료집'}
      intro={
        <p>
          {isEnglish
            ? 'Patterns connected to Korea’s AI Basic Act (「인공지능 발전과 신뢰 기반 조성 등에 관한 기본법」, lsId 014820). Each pairs a global text with a Korean one on the basis of similarity.'
            : '한국 「인공지능 발전과 신뢰 기반 조성 등에 관한 기본법」(lsId 014820)과 연결된 패턴입니다. 각 패턴은 유사성을 바탕으로 글로벌 텍스트와 한국 텍스트를 짝지은 것입니다.'}
        </p>
      }
      rail={
        <>
          <TrustRailBlock title={isEnglish ? 'Statute' : '법령'}>
            <a href={AI_BASIC_ACT_URL} target="_blank" rel="noopener noreferrer" className="text-link">인공지능기본법</a>
            <p className="mt-1 text-ink-500">law.go.kr, lsId {AI_BASIC_ACT_LSID}</p>
          </TrustRailBlock>

          <TrustRailBlock title={isEnglish ? 'Patterns by tier' : '등급별 패턴'}>
            <dl className="flex gap-x-5">
              {(['A', 'B', 'C', 'D'] as const).map((t) => (
                <div key={t} className="flex gap-x-1.5">
                  <dt><TierBadge tier={t} /></dt>
                  <dd className="text-ink-300 font-mono-num">{tierCounts[t] ?? 0}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-2 text-ink-500">
              {isEnglish
                ? 'Tier A is the strongest documented link. Tier C is suggestive similarity only.'
                : 'A등급은 문서화된 연결이 가장 강한 패턴, C등급은 암시적 유사성입니다.'}
            </p>
          </TrustRailBlock>

          <TrustRailBlock title={isEnglish ? 'Related' : '관련 페이지'}>
            <ul className="space-y-1.5">
              <li><Link href="/methodology" className="text-link">{isEnglish ? 'Method' : '방법론'}</Link></li>
              <li><Link href="/methodology#cite" className="text-link">{isEnglish ? 'How to cite' : '인용 방법'}</Link></li>
              <li><Link href="/tracker?category=ai" className="text-link">{isEnglish ? 'All AI and digital patterns' : 'AI·디지털 패턴 전체'}</Link></li>
            </ul>
          </TrustRailBlock>
        </>
      }
    >
      <section className="doc-section">
        <h2 className="section-title mb-3">{isEnglish ? 'Reading the dossier' : '자료집 읽는 법'}</h2>
        <ul className="list-disc space-y-2 pl-5 text-readable text-ink-300">
          <li>
            {isEnglish
              ? 'Start from the statute, then open each pattern’s primary sources on EUR-Lex, UNESCO, OECD or law.go.kr.'
              : '법령에서 시작한 뒤 각 패턴의 1차 출처(EUR-Lex, UNESCO, OECD, law.go.kr)를 여세요.'}
          </li>
          <li>
            {isEnglish
              ? 'Compare evidence tiers before quoting. Tiers A and B can support a finding. Tier C is a lead.'
              : '인용 전에 증거 등급을 비교하세요. A·B등급은 근거로 쓸 수 있고 C등급은 단서입니다.'}
          </li>
          <li>
            {isEnglish
              ? 'High-impact classification, fundamental-rights impact assessment and local-representative rules come first because they recur in both the EU AI Act and the Korean act.'
              : '고영향 분류·기본권 영향평가·국내 대리인 규칙은 EU AI법과 한국법 양쪽에 반복해서 나타나므로 먼저 배치했습니다.'}
          </li>
          <li>
            {isEnglish
              ? 'Shared wording does not prove coordination. Parallel drafting, policy learning and coincidence remain possible explanations.'
              : '표현이 비슷하다고 해서 공조가 증명되지는 않습니다. 병행 입안·정책 학습·우연도 가능한 설명입니다.'}
          </li>
        </ul>
      </section>

      <section className="doc-section">
        <h2 className="section-title">{isEnglish ? 'Related patterns' : '관련 패턴'}</h2>
        <p className="mb-4 text-sm text-ink-500">
          {loading ? (isEnglish ? 'Loading patterns…' : '불러오는 중…') : `${related.length} ${isEnglish ? 'patterns' : '건'}`}
        </p>
        <ul className="ruled">
          {related.map((p) => (
            <li key={p.id} className="py-3">
              <Link href={`/pattern/${p.id}`} className="font-medium leading-snug text-ink-100 hover:underline underline-offset-4">
                {p.echoTitle || p.topic}
              </Link>
              <p className="mt-0.5 flex flex-wrap gap-x-4 text-sm text-ink-500">
                <TierBadge tier={p.confidenceTier} showLabel />
                <span>{echoCategoryLabel(p.echoCategory, isEnglish)}</span>
                {isAiBasicActSource(p.koreanSource) && <span>{isEnglish ? 'Cites the act directly' : '법령 직접 인용'}</span>}
              </p>
              {p.matchedConcepts?.[0] && (
                <p className="mt-0.5 text-sm text-ink-400">
                  {p.matchedConcepts[0].global} → {p.matchedConcepts[0].korean}
                </p>
              )}
            </li>
          ))}
        </ul>
        {!loading && related.length === 0 && (
          <p className="text-sm text-ink-500">{isEnglish ? 'No related patterns loaded.' : '관련 패턴이 없습니다.'}</p>
        )}
      </section>

      <EpistemicBanner />
    </TrustPageLayout>
  );
}
