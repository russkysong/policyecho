import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="page py-16 sm:py-24">
      <p className="mb-3 text-ink-500">404</p>
      <h1 className="page-title">Page not found</h1>
      <p className="mt-4 max-w-xl text-readable text-ink-400">
        This address does not exist or has moved. Search for a pattern above, or start from one of these pages.
      </p>
      <p className="mt-6 flex gap-x-6">
        <Link href="/" className="text-link">Home</Link>
        <Link href="/tracker" className="text-link">All patterns</Link>
      </p>
    </div>
  );
}
