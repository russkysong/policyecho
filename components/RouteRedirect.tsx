'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

/* Client-side redirect stub for renamed routes. Static export can't do server
   redirects, so the old URL renders this: JS replaces the history entry on
   mount, and a visible link covers the no-JS / slow case. */
export function RouteRedirect({ to, carry = [] }: { to: string; carry?: string[] }) {
  const router = useRouter();
  const keys = carry.join(',');
  useEffect(() => {
    const from = new URLSearchParams(window.location.search);
    const kept = new URLSearchParams();
    for (const key of keys.split(',').filter(Boolean)) {
      const value = from.get(key);
      if (value) kept.set(key, value);
    }
    router.replace(kept.size ? `${to}${to.includes('?') ? '&' : '?'}${kept}` : to);
  }, [router, to, keys]);

  return (
    <p className="page py-16">
      This page has moved to <Link href={to} className="text-link">{to}</Link>.
    </p>
  );
}
