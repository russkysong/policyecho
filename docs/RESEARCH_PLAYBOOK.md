# PolicyEcho Research Playbook
## How to Find and Verify New Global → Korea Echo Patterns

**Version:** 1.0  
**Date:** 2026-06-15  
**Purpose:** Systematic, repeatable methodology for discovering, sourcing, and drafting new Echo Patterns for the PolicyEcho database.

---

## 1. The "Echo" Definition

An **Echo Pattern** exists when:
1. A **global institution** (UN, EU, OECD, IMF, BIS, WHO, ITU, ICAO, IMO, NATO, UNECE, IMDRF, IAEA, ILO, WIPO, FAO/WHO Codex, etc.) issues a **standard, framework, convention, or recommendation**.
2. Korea **transposes, adopts, or aligns** with it through one or more of:
   - Domestic **legislation** (National Assembly act / presidential decree / enforcement rule)
   - **Institutional creation or reorganization** (new agency, renamed ministry, special committee)
   - **National master plan or strategy** (5-year plan, basic plan, roadmap)
   - **Regulatory or supervisory rule** (FSC/FSS prudential regulation, MFDS standard)
   - **Ratification of a treaty or convention**
3. There is **documented evidence** of both the global origin AND the Korean implementation.

**Non-echo signals (ignore or flag separately):**
- Purely domestic policy with no global lineage (e.g., Korea-specific electoral reform)
- Reverse echo (Korea originating a standard that later becomes global — rare but exists)
- Speculative/inferred causality ("probably influenced by" without a source)

---

## 2. Institution → Korean Agency Mapping

Use this as the primary routing table when you spot a global development.

| Global Institution | Typical Korean Counterpart Agency | Law/Act Domain |
|---|---|---|
| **UN / UNSC** | 외교부 (MOFA) | UN sanctions, treaty ratification |
| **UNESCO** | 문화체육관광부 (MCST) / 국가유산청 (KHS) | Heritage, education, SDG4 |
| **WHO** | 보건복지부 (MOHW) | Health acts, infectious disease |
| **ILO** | 고용노동부 (MOEL) | Labour Standards Act, employment insurance |
| **IMF** | 기획재정부 (MOEF) / 한국은행 (BOK) | Fiscal policy, macro surveillance |
| **OECD** | 기획재정부 (MOEF) / 관련 부처 | Tax, education, employment, AI |
| **BIS / BCBS** | 금융위원회 (FSC) / 금융감독원 (FSS) | Banking regulation, capital adequacy |
| **WTO** | 산업통상자원부 (MOTIE) / 외교부 (MOFA) | Trade, tariffs, dispute settlement |
| **ITU** | 과학기술정보통신부 (MSIT) | Telecommunications, spectrum |
| **ICAO** | 국토교통부 (MOLIT) | Aviation safety, CORSIA |
| **IMO** | 해양수산부 (MOF) | Maritime pollution, ship safety |
| **NATO** | 국방부 (MND) | Defense posture, joint exercises |
| **IAEA** | 원자력안전위원회 (NSSC) / 과기부 (MSIT) | Nuclear safety, non-proliferation |
| **WIPO** | 문화체육관광부 (MCST) / 특허청 (KIPO) | Copyright, patent, trademark |
| **FAO / Codex** | 식품의약품안전처 (MFDS) | Food sanitation, HACCP, imports |
| **UNECE / UN R** | 국토교통부 (MOLIT) | Vehicle regulation (WP.29) |
| **IMDRF** | 식품의약품안전처 (MFDS) | Medical device regulation |
| **FATF** | 금융위원회 (FSC) / 금감원 (FSS) | AML/CFT, virtual asset regulation |

---

## 3. Discovery Pipeline (where to look)

### Tier 1: Global Institution Publications (monthly scan)
- **OECD:** `oecd.org` → Korea country page, published reviews (Tax, Employment, PISA, AI)
- **IMF:** `imf.org/en/Countries/KOR` → Article IV staff reports (annual, ~Nov)
- **BIS:** `bis.org/bcbs` → RCAP assessments, Basel updates
- **WHO:** `who.int` → guideline updates, policy briefs affecting Korea
- **IAEA:** `iaea.org` → IRRS missions, safety standards updates
- **ITU:** `itu.int` → radiocommunication regulations, AI governance
- **UNESCO:** `unesco.org` → WHC inscriptions, SDG4 reports
- **WTO:** `wto.org` → Trade Policy Reviews of Korea
- **NATO:** `nato.int` → partnership frameworks, cyber defense
- **ILO:** `ilo.org` → convention ratification tracker, Korea-specific reports

### Tier 2: Korean Government Gazette & Legislative Trackers (weekly scan)
- **National Assembly:** `assembly.go.kr` → newly submitted bills, standing committee agendas
- **e-Legislation Center:** `elaw.klri.re.kr` → English translations of statutes (滞后 but authoritative)
- **Presidential Decrees:** `www.korea.kr` → executive orders, agency reorganizations
- **Ministry Press Releases:** Each ministry's English press room (usually `eng.[ministry].go.kr`)
- **Korea Herald / Yonhap English:** `koreaherald.com`, `yna.co.kr` → "bill passed", "to take effect"

### Tier 3: Academic & Think-Tank Bridges (quarterly scan)
- **Korea Development Institute (KDI):** `kdi.re.kr` → policy research tied to OECD/IMF recommendations
- **Korea Institute for International Economic Policy (KIEP):** `kiep.go.kr` → trade, WTO, FTA
- **Seoul Institute of Global Affairs (SIGA):** `seoulinstitute.com` → digital regulation, EU-Korea
- **Korea Institute of Nuclear Safety (KINS):** `kins.re.kr` → IAEA alignment reports
- **Korea Copyright Commission:** `copyright.or.kr` → WIPO treaty implementation analysis

### Tier 4: Automatic News Alerts (set up once)
- Google Alert: `"South Korea" + "OECD" + bill`
- Google Alert: `"Republic of Korea" + "IMF Article IV"`
- Google Alert: `"Korea" + "Basel III" + amendment`
- Google Alert: `"Korea" + "ratification" + ILO convention`

---

## 4. Verification Rubric

Every pattern MUST score **≥ 4/5** on this rubric before being added.

| Criterion | Score | How to Verify |
|---|---|---|
| **Global source exists** | 0/1 | Visit the global URL; must return 200 (not 404) |
| **Korean source exists** | 0/1 | Visit the Korean ministry/law URL; must return 200 |
| **Temporal plausibility** | 0/1 | Global standard predates or is concurrent with Korean adoption |
| **Mechanism identified** | 0/1 | Clearly label: standard-setting / regulatory emulation / norm diffusion / epistemic community / coercive harmonization / institutional emulation / policy learning |
| **Bilingual text** | 0/1 | Both English and Korean descriptions are present and accurate |

**Bonus (nice-to-have, not required):**
- Academic paper or think-tank brief explicitly names the global→Korea linkage
- Korean National Assembly committee record cites the global origin during floor debate
- Korean minister explicitly references the global framework in press conference

---

## 5. Drafting Template

Use this exact shape when adding to `lib/patterns.ts`.

```typescript
{
  id: '{origin}-{topic}-{n}',          // e.g., 'oecd-beps-1', 'who-mental-health-1'
  topic: '[Global institution] [Topic] (Korean agency)',
  globalText: 'What the global institution says (1-2 sentences)',
  globalTextKo: '글로벌 기관의 요구사항 (1-2문장)',
  koreanText: '「법률명」 개정(YYYY.MM.DD): 구체적 이행 내용. 관련부처.',
  agendaTags: ['UN', 'OECD'],          // Match the origin institution(s)
  relatedKeywords: [
    'english', 'keywords',              // For search indexing
    '한국어', '키워드',                  // For Korean search
  ],
  searchAliases: ['alias 1', 'alias 2'],
  globalSource: 'https://...',
  koreanSource: 'https://...',
  koreanSourceLabelKo: '부처(과)명',
  date: 'YYYY enactment → YYYY amendment → ongoing',
  similarityHint: 'mechanism — origin topic echo',
  sourceVerified: true,                // Only true after you visited both URLs
},
```

Then mirror in `app/lib/echoPatterns.ts` with the `EchoPattern` shape and add the `ID_MAP` entry in `lib/pattern-enrichment.ts`.

---

## 6. Source URL Check Script

Run before every commit batch:

```bash
node scripts/verify/verify-source-urls.mjs
```

This script checks all URLs in `lib/patterns.ts` and `lib/matrix-korea-proof.ts` for HTTP 200. If a URL returns 404, fix or replace it before committing the pattern.

---

## 7. Agenda Arc (purpose + precursor pathway)

Do not stop at “global instrument → Korean law.” Every **new** draft must answer:

1. **Global purpose** — what capability or control outcome is the *international* agenda for?
2. **Korean purpose** — how do domestic instruments / ministry texts frame the *why* on the Korean side?
3. **Started where** — institution, country, or forum of origin
4. **Started how** — pilot, soft law, funding, industry push, epistemic community, etc.
5. **Ordered stages** — at least one **precursor before the Korean statute/guidance**, typically:
   - `capability` (tech/cost/infrastructure becomes feasible)
   - then `soft_law` / `pilot` / `recommendation`
   - then Korean `legislation` or clinical/policy guidance
6. **Reasoning echo** (optional but preferred) — short note on observed framing overlap or divergence between global and Korean rationales. Discourse observation only — never invent intent or coordination.

Canonical shape (stored on `EchoPattern.agenda_arc`, typed in `lib/agenda-arc.ts`):

```
capability → soft_law | pilot | recommendation → Korean legislation / guidance
```

Stages may carry `side`: `global` | `korean` | `bridge`.

Example: cheap/fast NGS (`capability`) → Generation Study / BabySeq-class programmes (`pilot`) → MOHW newborn genetic-screening clinical guideline (`recommendation`).

**Rules**
- Link a primary source on every stage that makes a factual claim.
- Keep **global purpose** and **korean purpose** as separate fields — do not store Korean law text in `purposeKo` (that slot is the global rationale in Korean when available).
- Distinguish **observed pathway / framing echo** from **coordination**; never invent intent.
- Soft-law / guidance counts as a Korean echo stage when statute is not yet present — label honestly (`recommendation`, not `legislation`).
- Legacy patterns may omit `agenda_arc`; backfill when touching them.

Wire the arc into `echoPatterns` (`agenda_arc`) and mirror purpose keywords on the `patterns.ts` row (`searchAliases` / `relatedKeywords`). Pattern detail renders it via `AgendaArcView` (Global purpose | Korean purpose | Reasoning echo).

**Coverage mode:** resolve order is **curated** (`echoPatterns.agenda_arc`, [`lib/agenda-arcs-curated-batch.ts`](../lib/agenda-arcs-curated-batch.ts), or [`data/agenda-arcs-curated-remainder.json`](../data/agenda-arcs-curated-remainder.json)) → **structured** (`data/agenda-arcs-structured.json` via `npm run backfill-agenda-arcs`) → **derived** (live). Missing `koreanPurpose*` on hand-curated arcs is merge-filled at resolve from pattern texts. Capability stages are added only when the pattern’s own text already states that capability.


---

## 8. Common Pitfalls to Avoid

1. **URL rot:** Always re-verify URLs from older batches before trusting them.
2. **Translation drift:** Don't copy-paste machine-translated Korean law text without cross-checking against the official Korean version on `law.go.kr`.
3. **False causality:** Two events happening close in time ≠ one caused the other. Look for explicit legislative references, committee debate citations, or ministerial press releases acknowledging the global origin.
4. **Overclaiming Western dominance:** Only claim a non-Western origin if there is documented evidence (e.g., China's Cybersecurity Law → Korea PIPA amendments) — avoid speculation.
5. **Missing the recalibration:** Korea rarely copies global standards verbatim. Note what Korea changed, delayed, or added (e.g., D-SIB buffer delayed, stress capital buffer postponed, AI digital textbooks made optional).
6. **Skipping the precursor:** A law without the capability / soft-push stage that made it feel “natural” is an incomplete arc.
