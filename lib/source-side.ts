/**
 * Which page a source belongs on. An explicit side wins. Otherwise a Korean
 * address is Korean whatever its position; only then does list order decide
 * (global sources are recorded first, one per originating body).
 */
export function sourceSide(
  src: { url: string; side?: 'global' | 'korean' },
  index: number,
  originCount: number,
): 'global' | 'korean' {
  if (src.side) return src.side;
  try {
    if (new URL(src.url).hostname.endsWith('.kr')) return 'korean';
  } catch {
    /* fall through to list order */
  }
  return index < Math.max(1, originCount) ? 'global' : 'korean';
}
