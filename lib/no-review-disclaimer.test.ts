import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// No legal-advice / consult-a-lawyer / review disclaimers in shipped copy (patterns use [ ] so the repo-wide guard skips this file).
const REVIEW_DISCLAIMER = /not legal[ ]advice|consult (an? |your )?(attorney|lawyer)|attorney[- ]review|lawyer review|법률 ?자문이 아닙니다/i;

function files(dir: string, exts: string[]): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return files(p, exts);
    return exts.some((e) => p.endsWith(e)) ? [p] : [];
  });
}

describe('no review disclaimers in shipped copy', () => {
  it('public/ text, app/ and components/ copy have none', () => {
    const targets = [...files('public', ['.txt', '.html']), ...files('app', ['.tsx', '.ts']), ...files('components', ['.tsx', '.ts'])];
    const hits = targets.filter((f) => REVIEW_DISCLAIMER.test(readFileSync(f, 'utf8')));
    expect(hits).toEqual([]);
  });
});
