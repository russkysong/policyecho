/** Split "Global instrument → Korean measure → Korean agency" into the two pages' headings. */
export function facingTitle(p: {
  echoTitle?: string;
  topic: string;
  koreanAgency: string[];
  koreanSourceLabelKo?: string;
}): { left: string; right: string; agency: string } {
  const [left, ...rest] = (p.echoTitle || p.topic).split('→').map((s) => s.trim().replace(/\s+·\s+/g, ', ')).filter(Boolean);
  const right = rest[0] ?? p.koreanSourceLabelKo ?? p.koreanAgency[0] ?? '';
  // "한국은행 (Bank of Korea)" under a heading that already says Bank of Korea
  const agency = (rest[1] ?? p.koreanAgency[0] ?? '').replace(/\s*\(([^)]*)\)$/, (all, inner) => (inner === right ? '' : all));
  return { left: left ?? p.topic, right: right || 'Korea', agency: agency === right ? '' : agency };
}

export const hasHangul = (s: string) => /[가-힣]/.test(s);

/** "X → Korean Y (Z driven)" gives the two page headings X and Korean Y; Z is already listed as the origin. */
export function forecastHeadings(topic: string): { global: string; korean: string } {
  const [global, ...rest] = topic.split('→').map((s) => s.trim());
  const korean = rest.join(' → ').replace(/\s*\([^()]*driven\)\s*$/i, '').replace(/^Korean Domestic /, 'Korean ').trim();
  return { global, korean: korean || 'Korea' };
}
