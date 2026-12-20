/**
 * Borrowed English words in Korean policy writing, counted in the Korean
 * passages of the quote bank. Only passages taken from official sources are
 * counted; summaries in our own words are left out, because counting them would
 * measure PolicyEcho's writing rather than the government's.
 */
import quoteBankJson from '@/data/pattern-quote-bank.json';

type Passage = { text: string; ref?: string; url: string };
const quoteBank = quoteBankJson as unknown as Record<string, { global: Passage[]; korean: Passage[] }>;

export type SourceKind = 'law' | 'agency';

/** Where Korea publishes the text of laws, decrees, notices and treaties. */
const LAW_HOSTS = /(^|\.)(law\.go\.kr|opinion\.lawmaking\.go\.kr|likms\.assembly\.go\.kr)$/;
/** How a provision reads: numbered, or in the obligation forms Korean statutes use. */
const PROVISION =
  /^\W*(①|②|③|④|⑤|⑥|⑦|제\d+조|제\d+장|\d+\.|[가-하]\. |\[시행|부 ?칙|<법률)|하여야 한다|해야 한다|아니 된다|아니한다|다음 각 (호|목)|<(개정|신설)|정하는 바에|말한다|할 수 있다|정한다\.$|목적으로 한다|으로 한다|같다\.$|처한다|공포합니다/;
/** Our own notes on a law-site link: comparisons with the global text, ending in a noun. */
const OUR_WORDING = /EU |OECD|반영\.$|전환\.$|정합|에코|어휘|담론|트랙|→|WCT|근거\.$|연결\.$|체계\.$|운영\.$|프레임/;
const NUMBERED_PROVISION = /^\W*(①|②|제\d+조\()|<(개정|신설)/;

const hangulCount = (s: string) => (s.match(/[가-힣]/g) ?? []).length;

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

/** Law site and reads as a provision: law. Any other official site: agency. Otherwise not counted. */
export function sourceKind(p: Passage): SourceKind | null {
  if (hangulCount(p.text) < 10) return null;
  const host = hostOf(p.url);
  if (!host) return null;
  if (LAW_HOSTS.test(host)) {
    const ours = OUR_WORDING.test(p.text) && !NUMBERED_PROVISION.test(p.text);
    return PROVISION.test(p.text) && !ours ? 'law' : null;
  }
  return 'agency';
}

export type OfficialPassage = Passage & { kind: SourceKind; patternIds: string[]; document: string };

/** The same passage can be filed under several patterns; it is counted once. */
function documentOf(url: string): string {
  const m = decodeURIComponent(url).match(/law\.go\.kr\/(?:법령|행정규칙)\/([^/?]+)/);
  return m ? m[1].replace(/\s/g, '') : url;
}

export const officialPassages: OfficialPassage[] = (() => {
  const byText = new Map<string, OfficialPassage>();
  for (const [id, entry] of Object.entries(quoteBank)) {
    for (const p of entry.korean) {
      const text = p.text.replace(/\s+/g, ' ').trim();
      const seen = byText.get(text);
      if (seen) {
        seen.patternIds.push(id);
        continue;
      }
      const kind = sourceKind({ ...p, text });
      if (kind) byText.set(text, { ...p, text, kind, patternIds: [id], document: documentOf(p.url) });
    }
  }
  return [...byText.values()];
})();

export type WordCount = { law: number; agency: number; documents: number };

export function countWord(pattern: RegExp): WordCount {
  const re = new RegExp(pattern.source, 'g');
  const out = { law: 0, agency: 0 };
  const docs = new Set<string>();
  for (const p of officialPassages) {
    const n = p.text.match(re)?.length ?? 0;
    if (n === 0) continue;
    out[p.kind] += n;
    docs.add(p.document);
  }
  return { ...out, documents: docs.size };
}

export function corpusSize() {
  const law = officialPassages.filter((p) => p.kind === 'law');
  const agency = officialPassages.filter((p) => p.kind === 'agency');
  return {
    law: law.length,
    agency: agency.length,
    lawDocuments: new Set(law.map((p) => p.document)).size,
    agencyDocuments: new Set(agency.map((p) => p.document)).size,
  };
}

export type Verdict = 'choice' | 'name' | 'plain' | 'both';

export type Example = {
  patternId: string;
  /** Shortest stretch of the passage that shows the word in use; must occur in it word for word. */
  excerpt: string;
  english: string;
  source: { en: string; ko: string };
  verdict: Verdict;
  note: string;
};

export type DictionaryWord = {
  slug: string;
  word: string;
  english: string;
  pattern: RegExp;
  alternatives: { word: string; gloss: string; pattern: RegExp }[];
  standfirst: string;
  examples: Example[];
};

/** 세계 also begins the Korean names of several bodies; those uses are not a choice of word. */
const SEGYE = /세계(?!무역기구|보건기구|관세기구|지식재산|도핑|기상|은행|인권)/;

export const DICTIONARY: DictionaryWord[] = [
  {
    slug: 'global',
    word: '글로벌',
    english: 'global',
    pattern: /글로벌/,
    alternatives: [
      { word: '국제', gloss: 'international, between countries', pattern: /국제/ },
      { word: '세계', gloss: 'world', pattern: SEGYE },
    ],
    standfirst: 'A borrowed English word. Plain Korean has two: 국제 ("international", between countries) and 세계 ("world").',
    examples: [
      {
        patternId: 'fatf-dnfbp-aml-1',
        excerpt: '④ 글로벌 정합성 개선',
        english: 'Improve global alignment',
        source: { en: 'Financial Services Commission, work plan of the Financial Intelligence Unit, 2026', ko: '금융위원회 금융정보분석원 업무계획, 2026' },
        verdict: 'choice',
        note: 'We think 국제 would fit here.',
      },
      {
        patternId: 'icao-ltag-1',
        excerpt: '국내 생산능력 , 해외 의무 수준 , 글로벌 시장 상황 등을 종합 고려하여',
        english: 'considering domestic capacity, overseas mandates and global market conditions',
        source: { en: 'Industry and Transport ministries, aviation fuel roadmap, 2025', ko: '산업통상자원부·국토교통부 SAF 로드맵, 2025' },
        verdict: 'choice',
        note: 'We think 세계 would fit, though 글로벌 is common in business writing.',
      },
      {
        patternId: 'oecd-pillar-two-1',
        excerpt: '국제적으로 합의한 글로벌최저한세 규칙',
        english: 'the internationally agreed global minimum tax rules',
        source: { en: 'Adjustment of International Taxes Act, article 60, added 2022', ko: '국제조세조정에 관한 법률 제60조, 2022 신설' },
        verdict: 'name',
        note: 'It translates the name of the rules. The same sentence also uses 국제.',
      },
      {
        patternId: 'unesco-higher-education-1',
        excerpt: '고등교육 자격 인정에 관한 글로벌 협약',
        english: 'Global Convention on the Recognition of Qualifications concerning Higher Education',
        source: { en: 'Treaty no. 2612, promulgated 2025', ko: '조약 제2612호, 2025 공포' },
        verdict: 'name',
        note: 'It translates the treaty’s title.',
      },
      {
        patternId: 'unesco-global-citizenship-1',
        excerpt: '세계시민교육이 빠르게 확산됨에 따라',
        english: 'as global citizenship education spreads quickly',
        source: { en: 'Ministry of Education, press release, 2016', ko: '교육부 보도자료, 2016' },
        verdict: 'plain',
        note: 'The English "global" became 세계 here.',
      },
    ],
  },
  {
    slug: 'infrastructure',
    word: '인프라',
    english: 'infrastructure',
    pattern: /인프라/,
    alternatives: [{ word: '기반시설', gloss: 'infrastructure, literally "base facilities"', pattern: /기반 ?시설/ }],
    standfirst: 'A shortened borrowing of "infrastructure". The plain Korean is 기반시설, or 기반 alone.',
    examples: [
      {
        patternId: 'unesco-education-emergencies-1',
        excerpt: '교육부장관 및 교육감은 학교등의 원격교육 인프라 구축을 위하여',
        english: 'the Minister of Education and superintendents, to build remote-education infrastructure for schools',
        source: { en: 'Framework Act on Digital Remote Education, article 7, in force 2026', ko: '디지털 기반의 원격교육 활성화 기본법 제7조, 2026 시행' },
        verdict: 'choice',
        note: 'The article title uses the same word. We think 기반시설 would fit.',
      },
      {
        patternId: 'oecd-ltc-1',
        excerpt: '확충하여 커뮤니티케어의 핵심 기반(인프라)으로 기능하도록 한다',
        english: 'expanded to work as the core base (infrastructure) of community care',
        source: { en: 'Ministry of Health and Welfare, community care plan, 2018', ko: '보건복지부 커뮤니티케어 기본계획, 2018' },
        verdict: 'both',
        note: 'The plain word first, the borrowed one in brackets.',
      },
      {
        patternId: 'cbdc-001',
        excerpt: '미래 디지털화폐 인프라를 시범 구축하고',
        english: 'build a pilot of future digital currency infrastructure',
        source: { en: 'Bank of Korea, CBDC page, Project Hangang', ko: '한국은행 CBDC 안내, 프로젝트 한강' },
        verdict: 'choice',
        note: 'We think 기반 would fit.',
      },
    ],
  },
  {
    slug: 'monitoring',
    word: '모니터링',
    english: 'monitoring',
    pattern: /모니터/,
    alternatives: [
      { word: '점검', gloss: 'inspection, checking', pattern: /점검/ },
      { word: '감시', gloss: 'surveillance, watching', pattern: /감시/ },
    ],
    standfirst: 'A borrowing of "monitoring", sometimes shortened to 모니터. Plain Korean has 점검 ("checking") and 감시 ("watching").',
    examples: [
      {
        patternId: 'imdrf-medical-device-1',
        excerpt: '제25조의4(의료기기광고 모니터링)',
        english: 'Article 25-4 (Monitoring of medical device advertising)',
        source: { en: 'Medical Devices Act, article 25-4, added 2021', ko: '의료기기법 제25조의4, 2021 신설' },
        verdict: 'choice',
        note: 'An article title. Laws usually say 점검 or 감시.',
      },
      {
        patternId: 'oecd-ltc-1',
        excerpt: '지자체별로 운영상황을 모니터링하고 성과평가를 실시한다',
        english: 'monitor how each local government runs it and evaluate the results',
        source: { en: 'Ministry of Health and Welfare, community care plan, 2018', ko: '보건복지부 커뮤니티케어 기본계획, 2018' },
        verdict: 'choice',
        note: 'We think 점검 would fit.',
      },
      {
        patternId: 'wada-compliance-1',
        excerpt: '가맹기구의 규약준수를 모니터할 의무에 따라',
        english: 'under its duty to monitor signatories’ compliance with the Code',
        source: { en: 'Korea Anti-Doping Agency, translation of a WADA standard, 2024', ko: '한국도핑방지위원회, WADA 국제표준 번역본, 2024' },
        verdict: 'choice',
        note: 'A translation of the English "monitor", kept close to the original.',
      },
    ],
  },
  {
    slug: 'consulting',
    word: '컨설팅',
    english: 'consulting',
    pattern: /컨설팅/,
    alternatives: [
      { word: '상담', gloss: 'consultation, counselling', pattern: /상담/ },
      { word: '자문', gloss: 'advice', pattern: /자문/ },
    ],
    standfirst: 'A borrowing of "consulting". Plain Korean has 상담 ("consultation") and 자문 ("advice").',
    examples: [
      {
        patternId: 'ilo-working-hours-1',
        excerpt: '1:1 컨설팅 제공',
        english: 'one-to-one consulting',
        source: { en: 'Ministry of Employment and Labor, press release, 2021', ko: '고용노동부 보도자료, 2021' },
        verdict: 'choice',
        note: 'We think 상담 would fit.',
      },
      {
        patternId: 'wco-data-model-2',
        excerpt: '관세행정 현대화 컨설팅 사업을 실시한',
        english: 'carried out consulting projects on modernising customs administration',
        source: { en: 'Korea Customs Service, press release, 2025', ko: '관세청 보도자료, 2025' },
        verdict: 'choice',
        note: 'We think 자문 would fit.',
      },
      {
        patternId: 'unfccc-just-transition-1',
        excerpt: '업종전환 등 기업의 사업전환에 관한 컨설팅 및 지원',
        english: 'consulting and support for firms changing business',
        source: { en: 'Framework Act on Carbon Neutrality, article 53', ko: '기후위기 대응을 위한 탄소중립·녹색성장 기본법 제53조' },
        verdict: 'choice',
        note: 'The one use in a law that we quote.',
      },
    ],
  },
];

export function passageFor(example: Example): OfficialPassage | undefined {
  const squash = (s: string) => s.replace(/\s+/g, ' ');
  return officialPassages.find((p) => p.patternIds.includes(example.patternId) && p.text.includes(squash(example.excerpt)));
}

export const VERDICT_LABEL: Record<Verdict, string> = {
  choice: 'A choice',
  name: 'A fixed name',
  plain: 'Plain word used',
  both: 'Both words',
};
