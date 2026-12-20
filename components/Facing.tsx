import type { ReactNode } from 'react';
import { TEXT_STATUS_LABEL, type TextStatus } from '@/lib/text-status';
import { hasHangul } from '@/lib/facing-title';
import { pairLetter } from '@/lib/highlight-paired';

/** One row of the facing pages: global side, the column between, Korean side. */
export function Spread({
  left,
  centre,
  right,
  rule = false,
  sides = 'pair',
  className = '',
  id,
}: {
  id?: string;
  left?: ReactNode;
  centre?: ReactNode;
  right?: ReactNode;
  /** Ink rule across both pages: starts a new part. */
  rule?: boolean;
  /**
   * What stacking on a phone must preserve. `pair`: the right side is Korean and keeps its own
   * edge. `named`: both sides also say which they are. `loose`: the two sides are unrelated.
   */
  sides?: 'pair' | 'named' | 'loose';
  className?: string;
}) {
  const named = sides === 'named';
  return (
    <div id={id} className={`spread ${rule ? 'spread-rule' : ''} ${className}`}>
      <div className="leaf-l">
        {named && <p className="side-name">Global side</p>}
        {left}
      </div>
      <div className="leaf-c">{centre}</div>
      <div className={`leaf-r ${sides === 'loose' ? '' : 'leaf-ko'}`}>
        {named && <p className="side-name">Korean side</p>}
        {right}
      </div>
    </div>
  );
}

export const langOf = (text: string) => (hasHangul(text) ? 'ko' : undefined);

/** Says whether the reader has the source's words or ours. */
export function TextStatusLabel({ status, isEnglish, className = '' }: { status: TextStatus; isEnglish: boolean; className?: string }) {
  return (
    <p data-text-status={status} className={`text-sm text-ink-500 ${status === 'quotation' ? '' : 'italic'} ${className}`}>
      {isEnglish ? TEXT_STATUS_LABEL[status].en : TEXT_STATUS_LABEL[status].ko}
    </p>
  );
}

/** Footnote line under a pair: a term : its Korean counterpart. */
export function Apparatus({ concepts, className = '' }: { concepts: { global: string; korean: string }[]; className?: string }) {
  if (concepts.length === 0) return null;
  return (
    <p className={`text-sm text-ink-500 ${className}`}>
      {concepts.map((c, i) => (
        <span key={i}>
          <span className="pair-letter">{pairLetter(i)}</span> {c.global} : <span lang={langOf(c.korean)}>{c.korean}</span>
          {i < concepts.length - 1 ? '; ' : ''}
        </span>
      ))}
    </p>
  );
}

export function gapLabel(gap: number | null | undefined, isEnglish: boolean): string {
  if (gap == null) return '';
  if (gap === 0) return isEnglish ? 'same year' : '같은 해';
  const n = Math.abs(gap);
  const years = isEnglish ? `${n} year${n === 1 ? '' : 's'}` : `${n}년`;
  return gap > 0 ? years : isEnglish ? `Korea first, by ${years}` : `한국 ${years} 선행`;
}
