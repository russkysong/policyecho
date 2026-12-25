/**
 * What kind of text a reader is looking at.
 *
 * The two texts stored on a pattern are PolicyEcho's own summaries. The quote
 * bank holds source passages, but some of its entries are paraphrases too and
 * nothing in the data says which. The only passages that identify themselves
 * are provisions that open with their own article or paragraph number.
 */
export type TextStatus = 'summary' | 'quotation' | 'recorded';

const KOREAN_PROVISION = /^\W*제\s?\d+조(?:의\d+)?\s*(?:제\d+항\s*)?\(|^\s*[①-⑳]/;
const GLOBAL_PROVISION = /^\W*(?:Article|Section|Principle|Rule|Regulation)\s+\d+|^\s*\(?\d{1,3}[.)]\s+[A-Z]/;

export function passageStatus(text: string): 'quotation' | 'recorded' {
  return KOREAN_PROVISION.test(text) || GLOBAL_PROVISION.test(text) ? 'quotation' : 'recorded';
}

const squash = (s: string) => s.replace(/[\s"'“”‘’「」.,·ㆍ]/g, '').toLowerCase();

/** A pattern's own text counts as a quotation only if a quoted provision contains it word for word. */
export function sideTextStatus(text: string, passages: { text: string }[] = []): 'summary' | 'quotation' {
  const body = squash(text);
  const found =
    body.length > 0 && passages.some((p) => passageStatus(p.text) === 'quotation' && squash(p.text).includes(body));
  return found ? 'quotation' : 'summary';
}

export const TEXT_STATUS_LABEL: Record<TextStatus, { en: string; ko: string }> = {
  summary: { en: 'PolicyEcho summary, not a quotation', ko: 'PolicyEcho 요약, 원문 인용 아님' },
  quotation: { en: 'Quoted from the source', ko: '원문 인용' },
  recorded: { en: 'Recorded passage, wording not confirmed', ko: '기록된 구절, 원문 대조 전' },
};

/** Working notes left in some references ("reader turn213 lines265–274") mean nothing to a reader. */
const WORKING_NOTE = /turn\d|lines?\s?\d|reader|complete|retained|preserved|certif|cutoff|official\w*(full|article)|^current|full ?(block|provision|original)|effective ?\d|substantive|\($/i;

export function passageReference(ref: string | undefined, text: string, url?: string): string {
  if (ref && !WORKING_NOTE.test(ref)) return ref;
  const article = text.match(/^\W*(제\s?\d+조(?:의\d+)?\s*\([^)]{1,40}\)|Article\s+\d+)/)?.[1];
  let host = '';
  try {
    host = url ? new URL(url).hostname.replace(/^www\./, '') : '';
  } catch {
    host = '';
  }
  return [article, host].filter(Boolean).join(', ');
}
