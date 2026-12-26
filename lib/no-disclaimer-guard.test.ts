// No-disclaimer guard.
// Scans every tracked text file, and the text of every tracked PDF (via pdftotext), for disclaimer-type
// safeguards in English and Korean. Words may be separated by any whitespace, including line breaks,
// repeated spaces and no-break spaces. Patterns use \\s so this file does not match itself.
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const BANNED = new RegExp([
  String.raw`not\s+legal\s+advice`,
  String.raw`no\s+legal\s+advice`,
  String.raw`educational\s+(?:use|purposes|practice)\s+only`,
  String.raw`for\s+educational\s+purposes`,
  String.raw`for\s+study\s+only`,
  String.raw`study\s+aids?\s+only`,
  String.raw`(?:consult|ask|see|contact|talk\s+to|speak\s+(?:to|with)|route\s+to)\s+(?:with\s+)?(?:an?\s+|your\s+)?(?:licensed\s+|qualified\s+)?(?:attorney|lawyer)`,
  String.raw`not\s+a\s+substitute\s+for\s+(?:a\s+|an\s+|the\s+|your\s+)?(?:law\s+)?(?:professor|lawyer|attorney|legal)`,
  String.raw`always\s+verify\s+(?:the\s+|your\s+|all\s+|generated\s+)?outputs?`,
  String.raw`attorney[-\s]+(?:review|reviewed|approved|approval|sign[-\s]*off|verified)`,
  String.raw`(?:not\s+yet|pending)\s+attorney`,
  String.raw`reviewed\s+by\s+(?:an?\s+)?(?:attorney|lawyer)`,
  String.raw`sign[-\s]*off\s+required`,
  String.raw`needs?\s+(?:an?\s+)?(?:attorney\s+|lawyer\s+)?sign[-\s]*off`,
  String.raw`reviewed\s+by\s*:`,
  String.raw`법률\s*자문이\s*아닙니다`,
  String.raw`법률\s*(?:자문|조언)이\s*아님`,
  String.raw`법률\s*(?:자문|조언)을\s*대체하지`,
  String.raw`(?:교육|학습)\s*목적으로만`,
  String.raw`(?:교육|학습)용으로만`,
  String.raw`변호사(?:와|에게|와의)?\s*(?:상담|문의)`,
].join('|'), 'gi');
const TEXT = /\.(?:md|mdx|txt|html?|css|js|mjs|cjs|ts|tsx|jsx|json|jsonc|jsonl|ipynb|vue|svelte|astro|py|toml|ya?ml|sh|tex|svg|xml|csv|webmanifest)$/i;

export function hitsIn(rel: string, text: string): string[] {
  const hits: string[] = [];
  for (const m of text.matchAll(BANNED)) {
    const n = text.slice(0, m.index).split('\n').length;
    hits.push(`${rel}:${n}: ${m[0].split(/\s+/).join(' ')}`);
  }
  return hits;
}

function tracked(root: string): string[] {
  return execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' }).split('\0').filter((rel) => {
    try { return rel !== '' && statSync(path.join(root, rel)).isFile(); } catch { return false; }
  });
}

export function scan(root: string): string[] {
  return tracked(root).filter((rel) => TEXT.test(rel)).flatMap((rel) => hitsIn(rel, readFileSync(path.join(root, rel), 'utf8')));
}

export const hasPdftotext = spawnSync('pdftotext', ['-v']).error === undefined;

export function scanPdfs(root: string): string[] {
  return tracked(root).filter((rel) => /\.pdf$/i.test(rel)).flatMap((rel) =>
    hitsIn(rel, execFileSync('pdftotext', ['-layout', path.join(root, rel), '-'], { encoding: 'utf8' })));
}

import { describe, expect, it } from 'vitest';

describe('no-disclaimer guard', () => {
  it('no tracked text file carries a disclaimer-type safeguard', () => {
    expect(scan(process.cwd())).toEqual([]);
  });
  it.skipIf(!hasPdftotext)('no tracked PDF carries a disclaimer-type safeguard', () => {
    expect(scanPdfs(process.cwd())).toEqual([]);
  });
});
