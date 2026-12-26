/** Guard: no Claude or Gemini invocation path left in the code. */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = path.resolve(__dirname, '..');
const PATTERN = new RegExp(
  [
    String.raw`@google/generative-ai`, String.raw`@google/genai`, String.raw`google\.generativeai`,
    String.raw`generativelanguage\.googleapis`, String.raw`GEMINI_API_KEY`, String.raw`gemini-audit`,
    String.raw`export-gemini-pack`, String.raw`@anthropic-ai`, String.raw`ANTHROPIC_API_KEY`,
    String.raw`\bclaude\s+-p\b`, String.raw`spawn\w*\(\s*['"](?:gemini|claude)['"]`,
  ].join('|'),
  'i',
);
const CODE = /\.(m?[jt]sx?|cjs|py|sh|toml|ya?ml)$|^package\.json$/;
const SELF = 'lib/no-hosted-model-calls.test.ts';

describe('no hosted-model invocation', () => {
  it('has no Claude or Gemini call path in tracked code', () => {
    const files = execFileSync('git', ['ls-files'], { cwd: root, encoding: 'utf8' })
      .split('\n')
      .filter((f) => f && f !== SELF && CODE.test(path.basename(f)) && fs.existsSync(path.join(root, f)));
    const hits: string[] = [];
    for (const f of files) {
      fs.readFileSync(path.join(root, f), 'utf8').split('\n').forEach((line, i) => {
        if (PATTERN.test(line)) hits.push(`${f}:${i + 1}: ${line.trim().slice(0, 120)}`);
      });
    }
    expect(hits).toEqual([]);
  });

  it('removed paths are gone', () => {
    for (const p of ['scripts/run-gemini-audit.mjs', 'docs/gemini-campaign', 'stages/01_discovery/output/gemini']) {
      expect(fs.existsSync(path.join(root, p)), p).toBe(false);
    }
  });
});
