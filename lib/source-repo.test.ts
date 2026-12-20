import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** Everything the build publishes comes from these. */
const PUBLISHED = ['app', 'components', 'lib', 'data', 'public'];
const TEXT = new Set(['', '.css', '.html', '.js', '.json', '.mjs', '.svg', '.ts', '.tsx', '.txt', '.webmanifest', '.xml']);
const OLD_HOST = new RegExp(['code', 'berg'].join(''), 'i');

function files(path: string): string[] {
  if (statSync(path).isDirectory()) return readdirSync(path).flatMap((name) => files(join(path, name)));
  return TEXT.has(extname(path)) ? [path] : [];
}

describe('public source links', () => {
  it('name GitHub and never the previous host', () => {
    expect(PUBLISHED.flatMap(files).filter((f) => OLD_HOST.test(readFileSync(f, 'utf8')))).toEqual([]);
    const footer = readFileSync('components/SiteFooter.tsx', 'utf8');
    expect(footer).toContain("href: SOURCE_REPO, label: 'Source'");
    expect(footer).toContain("`${SOURCE_REPO}/blob/main/SECURITY.md`, label: 'Security'");
    expect(readFileSync('lib/source-repo.ts', 'utf8')).toContain("'https://github.com/russkysong/policyecho'");
  });
});
