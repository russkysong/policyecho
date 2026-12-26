'use client';

import { Suspense, type ReactNode } from 'react';
import { PatternsSwitch, PhoneNav, SiteHeader, SiteHeaderFallback } from './SiteHeader';
import { SiteFooter } from './SiteFooter';
import { KeyboardShortcuts } from './KeyboardShortcuts';
import { UsageCounts } from './UsageCounts';

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-vault-base text-ink-200">
      <Suspense fallback={<SiteHeaderFallback />}>
        <SiteHeader />
      </Suspense>
      <PatternsSwitch />
      <div className="min-w-0 flex-1 overflow-x-clip pb-14 lg:pb-0" data-page-transition>
        {children}
        <SiteFooter />
      </div>
      <PhoneNav />
      <KeyboardShortcuts />
      <UsageCounts />
    </div>
  );
}
