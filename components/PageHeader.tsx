'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { useLocale } from '@/lib/locale-context';

/** Breadcrumb, title and standfirst shared by every top-level route. */
export default function PageHeader({
  crumb,
  parent,
  title,
  lang,
  children,
}: {
  crumb: string;
  /** A level between Home and this page. */
  parent?: { href: string; label: string };
  title: string;
  lang?: string;
  children?: ReactNode;
}) {
  const { isEnglish } = useLocale();
  return (
    <header className="page pt-8 sm:pt-12 pb-8">
      <nav className="flex items-center gap-2 text-sm text-ink-500 mb-6" aria-label={isEnglish ? 'Breadcrumb' : '이동 경로'}>
        <Link href="/" className="hover:text-ink-100 hover:underline underline-offset-4">{isEnglish ? 'Home' : '홈'}</Link>
        <span aria-hidden>/</span>
        {parent && (
          <>
            <Link href={parent.href} className="hover:text-ink-100 hover:underline underline-offset-4">{parent.label}</Link>
            <span aria-hidden>/</span>
          </>
        )}
        <span lang={lang}>{crumb}</span>
      </nav>
      <h1 className="page-title max-w-3xl">{title}</h1>
      {children && <div className="mt-4 max-w-2xl text-readable text-ink-400">{children}</div>}
    </header>
  );
}
