/** The six entries of the site menu. Every other page belongs to one of them. */
export interface NavEntry {
  href: string;
  label: string;
  /** Name in the phone bar, where room is short. Entries without one are not in the bar. */
  phone?: string;
  /** What the reader finds there. */
  note?: string;
  /** Other addresses whose pages sit under this entry. */
  covers?: string[];
}

export const PATTERN_COUNT = 572;
export const TIER_A_COUNT = 39;

export const NAV: NavEntry[] = [
  { href: '/', label: 'Home', phone: 'Home', covers: ['/matrix'] },
  {
    href: '/tracker',
    label: 'All patterns',
    phone: 'Patterns',
    note: `Search all ${PATTERN_COUNT} cases`,
    covers: ['/pattern', '/gallery', '/laws', '/assembly', '/themes', '/diffusion', '/dossier', '/ask'],
  },
  { href: '/ledger', label: 'Strongest evidence', note: `The ${TIER_A_COUNT} best supported`, covers: ['/insights'] },
  { href: '/forecast', label: 'Forecast', phone: 'Forecast', note: 'What Korea may adopt next' },
  { href: '/lexicon', label: 'Dictionary', phone: 'Dictionary', note: 'Borrowed words in policy', covers: ['/glossary'] },
  {
    href: '/methodology',
    label: 'How we grade',
    phone: 'Grades',
    note: 'What tiers A to D mean',
    covers: ['/changelog', '/cite'],
  },
];

const under = (path: string, base: string) => path === base || path.startsWith(`${base}/`);

export function currentEntry(pathname: string): NavEntry | undefined {
  return NAV.find((n) => pathname === n.href || [n.href, ...(n.covers ?? [])].some((base) => base !== '/' && under(pathname, base)));
}

/** Pages reached from Home and from search rather than from the menu. */
export const OTHER_PAGES = [
  { href: '/tracker?view=timeline', label: 'Timeline', note: 'Each pair drawn from its global year to its Korean year.' },
  { href: '/dossier/ai-basic-act', label: 'AI Basic Act dossier', note: 'One statute followed through its sources.' },
  { href: '/changelog', label: 'Changelog', note: 'What changed, and when.' },
] as const;

/** Dictionary entries, for search. Kept apart from lib/dictionary, which loads the whole quote bank. */
export const DICTIONARY_PAGES = [
  { href: '/lexicon/global', label: '글로벌 “global”', note: 'Dictionary entry: a borrowed word and its plain Korean alternatives.' },
  { href: '/lexicon/infrastructure', label: '인프라 “infrastructure”', note: 'Dictionary entry: a borrowed word and its plain Korean alternative.' },
  { href: '/lexicon/monitoring', label: '모니터링 “monitoring”', note: 'Dictionary entry: a borrowed word and its plain Korean alternatives.' },
  { href: '/lexicon/consulting', label: '컨설팅 “consulting”', note: 'Dictionary entry: a borrowed word and its plain Korean alternatives.' },
] as const;
