import { SOURCE_REPO } from '@/lib/source-repo';
import { COUNTS_ON } from '@/lib/usage-counts';

const LINKS = [
  { href: 'https://russkysong.com/', label: 'russkysong.com' },
  { href: SOURCE_REPO, label: 'Source' },
  { href: `${SOURCE_REPO}/blob/main/SECURITY.md`, label: 'Security' },
];

const linkClass = 'hover:text-ink-100 hover:underline underline-offset-4';

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-ink-800">
      <div className="page py-6 flex flex-col gap-2 text-sm text-ink-500 sm:flex-row sm:flex-wrap sm:items-baseline sm:justify-between sm:gap-x-6">
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className={linkClass}>
              {l.label}
            </a>
          ))}
          <a href="mailto:admin@russkysong.com" className={linkClass}>admin@russkysong.com</a>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <span>
            {COUNTS_ON
              ? 'No cookies. Visits are counted with Cloudflare Web Analytics, and feature use with PostHog.'
              : 'No cookies. Cookie-free Cloudflare Web Analytics.'}
          </span>
          <span>© 2026 russkysong · MIT</span>
        </div>
      </div>
    </footer>
  );
}
