import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { enrichedPatterns } from '@/lib/pattern-enrichment';
import { NAV, OTHER_PAGES, PATTERN_COUNT, TIER_A_COUNT, currentEntry } from '@/lib/navigation';

const APP = join(process.cwd(), 'app');

/** Every address the site served before the six-entry menu. Removing one breaks a published link. */
const ADDRESSES = [
  '/', '/ask', '/assembly', '/changelog', '/cite', '/diffusion', '/dossier/ai-basic-act', '/forecast', '/gallery',
  '/glossary', '/insights', '/laws', '/ledger', '/lexicon', '/matrix', '/methodology', '/pattern/[id]', '/themes', '/tracker',
];

const REDIRECTS: Record<string, string> = {
  '/ask': '/tracker',
  '/assembly': '/tracker',
  '/cite': '/methodology#cite',
  '/diffusion': '/tracker',
  '/gallery': '/tracker',
  '/glossary': '/lexicon',
  '/insights': '/ledger',
  '/laws': '/tracker',
  '/matrix': '/#matrix',
  '/themes': '/tracker',
};

const pageFile = (address: string) => join(APP, address, 'page.tsx');

function routesOnDisk(dir = APP, base = ''): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) return routesOnDisk(full, `${base}/${name}`);
    return name === 'page.tsx' ? [base || '/'] : [];
  });
}

describe('site navigation', () => {
  it('keeps every existing address', () => {
    for (const address of ADDRESSES) expect(existsSync(pageFile(address)), address).toBe(true);
  });

  it('still sends each old name to its page', () => {
    for (const [from, to] of Object.entries(REDIRECTS)) {
      expect(readFileSync(pageFile(from), 'utf8'), from).toContain(`"${to}"`);
    }
  });

  it('leaves no page without a way in', () => {
    const reachable = new Set<string>([...NAV, ...OTHER_PAGES].map((p) => p.href));
    // Entry pages are linked from their list pages.
    const listed = new Set(['/pattern/[id]', '/lexicon/[slug]']);
    const orphans = routesOnDisk().filter((r) => !listed.has(r) && !(r in REDIRECTS) && !reachable.has(r));
    expect(orphans).toEqual([]);
  });

  it('marks a menu entry as current on every page', () => {
    for (const address of ADDRESSES) expect(currentEntry(address), address).toBeDefined();
    expect(currentEntry('/')?.href).toBe('/');
    expect(currentEntry('/no-such-page')).toBeUndefined();
    expect(currentEntry('/pattern/ai-1')?.href).toBe('/tracker');
    expect(currentEntry('/changelog')?.href).toBe('/methodology');
    expect(currentEntry('/lexicon/global')?.href).toBe('/lexicon');
  });

  it('states counts that match the record', () => {
    expect(PATTERN_COUNT).toBe(enrichedPatterns.length);
    expect(TIER_A_COUNT).toBe(enrichedPatterns.filter((p) => p.confidenceTier === 'A').length);
  });

  it('has six entries, five of them in the phone bar', () => {
    expect(NAV.map((n) => n.label)).toEqual([
      'Home', 'All patterns', 'Strongest evidence', 'Forecast', 'Dictionary', 'How we grade',
    ]);
    expect(NAV.filter((n) => n.phone).map((n) => n.phone)).toEqual(['Home', 'Patterns', 'Forecast', 'Dictionary', 'Grades']);
  });
});
