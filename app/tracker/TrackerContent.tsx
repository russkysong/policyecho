'use client';

import dynamic from 'next/dynamic';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useLocale } from '@/lib/locale-context';
import { PolicyTable } from '@/components/PolicyTable';
import TrackerOverview from '@/components/TrackerOverview';
import EpistemicBanner from '@/components/EpistemicBanner';
import PageHeader from '@/components/PageHeader';
import { usePatternList } from '@/lib/use-pattern-list';
import { ListSkeleton } from '@/components/SkeletonCard';
import type { LawEntry } from '@/lib/law-index';

function TabLoading({ label }: { label: string }) {
  return (
    <ListSkeleton label={label} className="min-h-[400px]" />
  );
}

// Tab-gated heavy views — loaded on demand so recharts stays out of first load.
const ProvenanceFlow = dynamic(() => import('@/components/ProvenanceFlow').then(m => m.ProvenanceFlow), {
  ssr: false,
  loading: () => <TabLoading label="Loading flow…" />,
});

const PatternTimeline = dynamic(() => import('@/components/PatternTimeline').then(m => m.PatternTimeline), {
  ssr: false,
  loading: () => <TabLoading label="Loading timeline…" />,
});

const OriginMinistryMatrix = dynamic(() => import('@/components/OriginMinistryMatrix').then(m => m.OriginMinistryMatrix), {
  ssr: false,
  loading: () => <TabLoading label="Loading matrix…" />,
});

type TrackerTab = 'overview' | 'database' | 'map' | 'network' | 'timeline';

const TABS: Array<{ id: TrackerTab; labelEn: string; labelKo: string }> = [
  { id: 'database', labelEn: 'List', labelKo: '목록' },
  { id: 'timeline', labelEn: 'Timeline', labelKo: '타임라인' },
  { id: 'overview', labelEn: 'Overview', labelKo: '개요' },
  { id: 'map', labelEn: 'Provenance', labelKo: '기원 흐름' },
  { id: 'network', labelEn: 'Origins and ministries', labelKo: '기원과 부처' },
];

function TabIntro({ titleEn, titleKo, descEn, descKo }: { titleEn: string; titleKo: string; descEn: string; descKo: string }) {
  const { isEnglish } = useLocale();
  return (
    <div className="mb-6">
      <h2 className="section-title">{isEnglish ? titleEn : titleKo}</h2>
      <p className="mt-1 max-w-2xl text-sm text-ink-500">{isEnglish ? descEn : descKo}</p>
    </div>
  );
}

/** The address decides the view, so a view can be linked to and survives going back. */
function ViewFromAddress({ onView }: { onView: (view: TrackerTab) => void }) {
  const asked = useSearchParams().get('view');
  useEffect(() => {
    onView(TABS.find((t) => t.id === asked)?.id ?? 'database');
  }, [asked, onView]);
  return null;
}

export default function TrackerContent({ laws }: { laws: LawEntry[] }) {
  const { isEnglish } = useLocale();
  const { patterns, loading } = usePatternList();
  const [activeTab, setActiveTab] = useState<TrackerTab>('database');

  const [category, setCategory] = useState<string>();

  const open = (view: TrackerTab) => {
    const params = new URLSearchParams();
    const area = new URLSearchParams(window.location.search).get('category');
    if (view !== 'database') params.set('view', view);
    if (area) params.set('category', area);
    window.history.replaceState({}, '', params.size ? `/tracker?${params}` : '/tracker');
    setCategory(area ?? undefined);
    setActiveTab(view);
  };

  const browse = (id: string) => {
    window.history.replaceState({}, '', `/tracker?category=${id}`);
    setCategory(id);
    setActiveTab('database');
  };

  return (
    <div className="pb-16 sm:pb-20">
      <Suspense fallback={null}>
        <ViewFromAddress onView={setActiveTab} />
      </Suspense>
      <PageHeader crumb={isEnglish ? 'All patterns' : '전체 패턴'} title={isEnglish ? 'All patterns' : '전체 패턴'}>
        <p>
          {isEnglish
            ? `${loading ? 'All' : `All ${patterns.length}`} recorded cases in which wording or concepts from a global body reappear in a Korean statute, rule or plan.`
            : `글로벌 기관의 문구나 개념이 한국 법령·규칙·계획에 다시 나타난 ${loading ? '' : `${patterns.length}건의 `}기록입니다.`}
        </p>
      </PageHeader>

      <div className="page">
        <div className="mb-6 flex gap-x-6 overflow-x-auto border-b border-ink-800 scrollbar-hide" role="tablist" aria-label={isEnglish ? 'Ways to view the patterns' : '보기 방식'}>
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              onClick={() => open(tab.id)}
              className="tab min-h-[44px]"
            >
              {isEnglish ? tab.labelEn : tab.labelKo}
            </button>
          ))}
        </div>

        {activeTab === 'overview' && <TrackerOverview onBrowse={browse} />}

        {activeTab === 'database' && (
          <>
            <EpistemicBanner compact dismissKey="pe-tracker-epistemic-v1" />
            <Suspense fallback={<TabLoading label="Loading database…" />}>
              <PolicyTable seedCategory={category} laws={laws} />
            </Suspense>
          </>
        )}

        {activeTab === 'map' && (
          <section>
            <TabIntro
              titleEn="Provenance"
              titleKo="기원 흐름"
              descEn="The recorded path of each pattern from global origin to mechanism, Korean ministry and policy area. Select a bar to list the patterns that pass through it."
              descKo="각 패턴이 글로벌 기원에서 전달 방식, 한국 부처, 정책 영역으로 이어지는 경로입니다. 막대를 선택하면 해당 패턴이 나열됩니다."
            />
            <ProvenanceFlow />
          </section>
        )}

        {activeTab === 'network' && (
          <section>
            <TabIntro
              titleEn="Origins and ministries"
              titleKo="기원과 부처"
              descEn="How many patterns connect each family of global origins to each Korean ministry. Darker cells hold more patterns. Select a cell, row or column to list them."
              descKo="글로벌 기원 그룹과 한국 부처를 잇는 패턴 수입니다. 진할수록 패턴이 많습니다. 셀·행·열을 선택하면 목록이 나타납니다."
            />
            <OriginMinistryMatrix />
          </section>
        )}

        {activeTab === 'timeline' && <PatternTimeline />}
      </div>
    </div>
  );
}
