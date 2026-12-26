/**
 * X discourse discovery leads mapped to pilot patterns.
 * Epistemic rule: discourse validates search keywords and surfaces candidates —
 * NOT confidence-tier evidence. Primary docs only upgrade tiers.
 */

export interface DiscourseLead {
  cluster: string;
  /** Short label for the discourse thread (e.g. E1, K4). */
  refs: string[];
  summaryEn: string;
  summaryKo: string;
  /** Representative X or thread URL — discovery context only. */
  exampleUrl?: string;
}

/** Pilot pattern ID → discourse leads that helped discover or keyword this echo. */
export const PILOT_DISCOURSE_LEADS: Record<string, DiscourseLead[]> = {
  'cbdc-1': [
    {
      cluster: 'Institutional finance / BIS coordination',
      refs: ['K1'],
      summaryEn:
        'MOFA and BIS-tracker discourse frames CBDC as part of Korea’s expanding global-governance role — useful for search terms, not as a citation.',
      summaryKo:
        '외교부·BIS 추적 담론은 CBDC를 한국의 글로벌 거버넌스 확대 프레임으로 다룸 — 검색 키워드용이며 인용 근거가 아님.',
      exampleUrl: 'https://www.mofa.go.kr/www/brd/m_4080/view.do?seq=375777',
    },
  ],
  'ai-1': [
    {
      cluster: 'Cluster A — Judicial + information control',
      refs: ['E1', 'E4', 'K4'],
      summaryEn:
        'X threads (Brazil–Korea judicial/fake-news parallels; Avaaz→EU DSA pressure) and KCI papers on EU digital-norm transfer flagged AI labeling as a high-salience echo lane — led to re-checking EU AI Act Art. 50 vs 「인공지능기본법」.',
      summaryKo:
        'X 스레드(브라질·한국 사법/가짜뉴스 병행, Avaaz→EU DSA 압력)와 EU 규범 이전 KCI 논문이 AI 라벨링을 고관심 패턴 축으로 지목 — EU AI법 제50조 대 「인공지능기본법」 재대조로 이어짐.',
      exampleUrl: 'https://x.com/viiv_333/status/2044240680680337768',
    },
    {
      cluster: 'Cluster B — EU institutional push',
      refs: ['K4'],
      summaryEn:
        'Academic discourse (KCI) documents EU AI Act / DSA as formally received in Korea — institutional framing that complements primary law.go.kr anchors.',
      summaryKo:
        '학술 담론(KCI)은 EU AI법·DSA가 한국에 형식적으로 수용되는 과정을 기록 — law.go.kr 1차 출처를 보완하는 제도적 맥락.',
      exampleUrl: 'https://www.kci.go.kr/kciportal/ci/sereArticleSearch/ciSereArtiView.kci?sereArticleSearchBean.artiId=ART003255536',
    },
  ],
  'deepfake-1': [
    {
      cluster: 'Cluster A — synthetic media',
      refs: ['E1', 'E4'],
      summaryEn:
        'Discourse on deepfake criminalization and DSA manipulated-media duties surfaced Korea’s parallel Article 14-2 + AI Act labeling path.',
      summaryKo:
        '딥페이크 형사화·DSA 조작미디어 의무 담론이 한국의 형법 제14조의2 + AI법 라벨링 경로를 재조명함.',
      exampleUrl: 'https://threadreaderapp.com/thread/1924911695450776003.html',
    },
  ],
  'fatf-crypto-1': [
    {
      cluster: 'Finance / AML coordination',
      refs: ['K1'],
      summaryEn:
        'Institutional posts on Korea’s FATF mutual-evaluation cycle helped prioritize travel-rule amendments in the corpus.',
      summaryKo:
        '한국 FATF 상호평가 주기에 대한 제도 담론이 트래블 룰 개정 패턴 우선순위를 높이는 데 기여.',
    },
  ],
  'oecd-beps-1': [
    {
      cluster: 'Tax / OECD inclusive framework',
      refs: ['K1'],
      summaryEn:
        'Policy discourse on Korea as “linker state” in multilateral tax reform aligned with Pillar Two implementation timing.',
      summaryKo:
        '다자 조세 개혁에서 한국의 ‘연결국’ 역할 담론이 Pillar Two 이행 시점과 정렬.',
      exampleUrl: 'https://www.pressian.com/pages/articles/2026020510044068521',
    },
  ],
  'competition-pcpa-1': [
    {
      cluster: 'Cluster B — EU DMA model',
      refs: ['E4', 'K4'],
      summaryEn:
        'EU gatekeeper / NGO-pressure discourse (DSA thread) cross-fed KFTC PCPA debates citing DMA obligations explicitly.',
      summaryKo:
        'EU 게이트키퍼·NGO 압력 담론(DSA 스레드)이 DMA 의무를 명시 인용하는 공정위 PCPA 논의와 교차.',
      exampleUrl: 'https://threadreaderapp.com/thread/1997724099464897020.html',
    },
  ],
  'fake-news-1': [
    {
      cluster: 'Cluster A',
      refs: ['E1', 'K6'],
      summaryEn:
        'Brazil–Korea “fake news” parallel posts (viiv_333) triggered comparative DSA ↔ AI Act KR row expansion.',
      summaryKo:
        '브라질–한국 “가짜뉴스” 병행 게시물(viiv_333)이 DSA ↔ 한국 AI법 비교 행 확장을 촉발.',
      exampleUrl: 'https://x.com/viiv_333/status/2044240680680337768',
    },
  ],
  'judicial-pressure-1': [
    {
      cluster: 'Cluster A — prosecution concentration',
      refs: ['E1'],
      summaryEn:
        'X discourse on prosecutorial power concentration (Brazil comparator) led to UPR + 검찰청법 anchor review.',
      summaryKo:
        '검찰권 집중 담론(브라질 비교)이 UPR + 검찰청법 앵커 재검토로 이어짐.',
      exampleUrl: 'https://x.com/viiv_333/status/2044240680680337768',
    },
  ],
  'brazil-kr-info-offence-1': [
    {
      cluster: 'Cluster A',
      refs: ['E1', 'K6'],
      summaryEn:
        'Same Brazil–Korea judicial/fake-news thread motivated the PL 2630 ↔ AI Act comparative pattern.',
      summaryKo:
        '동일 브라질–한국 사법/가짜뉴스 스레드가 PL 2630 ↔ AI법 비교 패턴을 촉발.',
      exampleUrl: 'https://x.com/viiv_333/status/2044240680680337768',
    },
  ],
  'who-fctc-1': [
    {
      cluster: 'Cluster C — health governance',
      refs: ['E3', 'K1'],
      summaryEn:
        'WHO health-sovereignty threads (Pandemic Agreement discourse) cross-fed FCTC pictorial-warning implementation keywords in the corpus.',
      summaryKo:
        'WHO 보건 주권 담론(팬데믹 협약)이 FCTC 그림 경고 이행 키워드를 코퍼스에 연결.',
      exampleUrl: 'https://threadreaderapp.com/thread/1924911695450776003.html',
    },
  ],
  'imo-sulphur-1': [
    {
      cluster: 'Climate / maritime institutional',
      refs: ['K1'],
      summaryEn:
        'MOFA global-governance posts on climate supply chains helped surface IMO MARPOL sulphur-cap rows for port-state enforcement.',
      summaryKo:
        '외교부 글로벌 거버넌스·기후 공급망 담론이 IMO MARPOL 황 한도 항만국 집행 행을 표면화.',
    },
  ],
  'basel-banking-1': [
    {
      cluster: 'Finance / BIS coordination',
      refs: ['K1'],
      summaryEn:
        'Institutional discourse on Korea’s BIS RCAP compliance cycles prioritized Basel III domestication keywords.',
      summaryKo:
        '한국 BIS RCAP 준수 주기에 대한 제도 담론이 바젤3 국내 이행 키워드를 우선순위화.',
    },
  ],
  'imdrf-medical-1': [
    {
      cluster: 'Health / harmonization',
      refs: ['K4'],
      summaryEn:
        'Academic discourse on EU digital-norm transfer (KCI) flagged IMDRF SaMD harmonization as a Korea MFDS alignment lane.',
      summaryKo:
        'EU 규범 이전 KCI 논문이 IMDRF SaMD 조화를 MFDS 정렬 축으로 지목.',
      exampleUrl: 'https://www.kci.go.kr/kciportal/ci/sereArticleSearch/ciSereArtiView.kci?sereArticleSearchBean.artiId=ART003255536',
    },
  ],
  'wco-safe-1': [
    {
      cluster: 'Trade / customs institutional',
      refs: ['K1'],
      summaryEn:
        'Linker-state trade-governance discourse (Pressian) helped map WCO SAFE AEO mutual-recognition rows.',
      summaryKo:
        '연결국 통상 거버넌스 담론(프레시안)이 WCO SAFE AEO 상호인정 행 매핑에 기여.',
      exampleUrl: 'https://www.pressian.com/pages/articles/2026020510044068521',
    },
  ],
  'oecd-crs-1': [
    {
      cluster: 'Tax / automatic exchange',
      refs: ['K1'],
      summaryEn:
        'Multilateral tax-governance discourse on Korea’s middle-power broker role surfaced CRS/AEOI implementation timing.',
      summaryKo:
        '한국 중견국 조세 거버넌스 담론이 CRS/AEOI 이행 시점을 표면화.',
    },
  ],
  'eu-ai-office-1': [
    {
      cluster: 'Cluster B — EU institutional',
      refs: ['K4', 'E4'],
      summaryEn:
        'EU AI Office / DSA NGO-pressure discourse (Avaaz thread) and KCI norm-transfer papers led to re-checking Korea’s National AI Committee mirror.',
      summaryKo:
        'EU AI Office·DSA NGO 압력 담론(Avaaz)과 KCI 규범 이전 논문이 국가인공지능위원회 거울 구조 재대조로 이어짐.',
      exampleUrl: 'https://threadreaderapp.com/thread/1997724099464897020.html',
    },
  ],
  'automotive-cyber-1': [
    {
      cluster: 'UN WP.29 / industrial',
      refs: ['K1'],
      summaryEn:
        'Global supply-chain governance discourse (MOFA) helped prioritize UN R155 domestic type-approval keywords in the corpus.',
      summaryKo:
        '글로벌 공급망 거버넌스 담론(외교부)이 UN R155 국내 형식승인 키워드를 코퍼스에서 우선화.',
    },
  ],
};

export function getDiscourseLeadsForPattern(patternId: string): DiscourseLead[] {
  return PILOT_DISCOURSE_LEADS[patternId] ?? [];
}