'use client';

import type { ReactNode } from 'react';
import PageHeader from '@/components/PageHeader';

/** Method, Cite, Changelog and dossier pages: a readable column with a side rail that stacks on mobile. */
export default function TrustPageLayout({
  crumb,
  title,
  intro,
  children,
  rail,
}: {
  crumb: string;
  title: string;
  intro?: ReactNode;
  children: ReactNode;
  rail: ReactNode;
}) {
  return (
    <div className="pb-16 sm:pb-20">
      <PageHeader crumb={crumb} title={title}>{intro}</PageHeader>
      <div className="page grid grid-cols-1 items-start gap-x-12 gap-y-12 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="min-w-0 max-w-3xl space-y-12">{children}</div>
        <aside className="min-w-0 space-y-6 text-sm lg:sticky lg:top-20">{rail}</aside>
      </div>
    </div>
  );
}

export function TrustRailBlock({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-ink-700 pt-3">
      <h2 className="mb-2 font-sans text-sm font-semibold text-ink-100">{title}</h2>
      {children}
    </section>
  );
}
