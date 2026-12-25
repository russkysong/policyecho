import { Fragment, type ReactNode } from 'react';

/** Raised letters pair each matched concept across the two languages. */
export const pairLetter = (i: number) => String.fromCharCode(97 + (i % 26));

/* Korean josa (particles) attach to nouns with no space — "상장사" appears as
   "상장사에". Allow a short run of them between/after concept words so an
   ordered phrase match survives the agglutination. */
const JOSA = '(?:[은는이가을를과와의로에서께부터까지도만]{0,3})';
const SEP = `[\\s\\u00B7,/]*${JOSA}[\\s\\u00B7,/]*`;

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Strip only surrounding punctuation; keep in-word hyphens (e.g. "2024-1"). */
function cleanWord(w: string): string {
  return w.replace(/^[(),'"·]+|[(),'"·]+$/g, '').trim();
}

/** Loose ordered-phrase matcher, tolerant of whitespace, middle-dots, and josa. */
function phraseRegex(term: string): RegExp | null {
  const words = term.trim().split(/\s+/).map(cleanWord).filter(Boolean);
  if (words.length === 0) return null;
  return new RegExp(words.map(escapeRe).join(SEP), 'gi');
}

/** Fallback: the single longest significant token (≥3 chars) from the concept.
   Recovers matches when word order differs or the concept is a paraphrase.
   Prefers lexical tokens (Korean/Latin words) over bare numbers or version ids
   so we highlight "지속가능성", not "2024-1". */
function longestTokenRegex(term: string): RegExp | null {
  const tokens = term
    .split(/\s+/)
    .map(cleanWord)
    .filter(w => w.replace(/[^\w가-힣]/g, '').length >= 3);
  if (tokens.length === 0) return null;
  const lexical = tokens.filter(w => /[가-힣a-zA-Z]{2,}/.test(w));
  const pool = lexical.length > 0 ? lexical : tokens;
  pool.sort((a, b) => b.length - a.length);
  return new RegExp(escapeRe(pool[0]), 'gi');
}

/** Pick the most precise matcher that actually occurs in `text`:
   the full loose phrase first, else the longest significant token. */
function effectiveRegex(term: string, text: string): RegExp | null {
  const phrase = phraseRegex(term);
  if (phrase && new RegExp(phrase.source, 'i').test(text)) return phrase;
  const tok = longestTokenRegex(term);
  if (tok && new RegExp(tok.source, 'i').test(text)) return tok;
  return null;
}

/** Highlight matched concepts on one side and tag with its pair letter.
   Each concept is highlighted at most once (its earliest occurrence), so the
   pairing stays one-to-one and common tokens don't spray marks. */
export function highlightPaired(
  text: string,
  concepts: { global: string; korean: string }[],
  side: 'global' | 'korean',
  cls: string,
): ReactNode {
  const active = concepts
    .map((c, i) => ({ index: i, term: side === 'global' ? c.global : c.korean }))
    .filter(m => m.term && m.term.trim().length > 1)
    .map(m => ({ index: m.index, re: effectiveRegex(m.term, text) }))
    .filter((m): m is { index: number; re: RegExp } => m.re !== null);
  if (active.length === 0) return text;

  const nodes: ReactNode[] = [];
  let pos = 0;
  let guard = 0;
  while (pos <= text.length && active.length > 0 && guard++ < 300) {
    let best: { start: number; end: number; index: number; text: string } | null = null;
    let bestSlot = -1;
    for (let mi = 0; mi < active.length; mi++) {
      const m = active[mi];
      m.re.lastIndex = pos;
      const found = m.re.exec(text);
      if (!found || found[0].length === 0) continue;
      const start = found.index;
      const end = start + found[0].length;
      if (best === null || start < best.start || (start === best.start && end > best.end)) {
        best = { start, end, index: m.index, text: found[0] };
        bestSlot = mi;
      }
    }
    if (!best) break;
    if (best.start > pos) nodes.push(<Fragment key={`t${pos}`}>{text.slice(pos, best.start)}</Fragment>);
    nodes.push(
      <mark key={`m${best.start}`} className={cls}>
        <span>{best.text}</span>
        <sup>{pairLetter(best.index)}</sup>
      </mark>,
    );
    pos = best.end;
    active.splice(bestSlot, 1); // each concept highlights at most once
  }
  if (pos < text.length) nodes.push(<Fragment key={`t${pos}`}>{text.slice(pos)}</Fragment>);
  return nodes;
}
