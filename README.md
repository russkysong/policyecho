**English** | [한국어](README.ko.md)

# PolicyEcho: Korean Governance Echo Tracker

PolicyEcho traces how global governance agendas show up in Korean law, agencies, and courts.

**Live site: [policyecho.russkysong.com](https://policyecho.russkysong.com/)**

## 1. What PolicyEcho asks

A global body publishes a recommendation, a guideline, or a treaty. Later, similar wording appears in a Korean law or policy. Did the Korean text follow the global one, and what is the evidence?

International norms often travel through "soft law" such as recommendations, guidelines, and coordination frameworks, and appear in domestic policy without formal treaties or direct democratic consent. PolicyEcho puts the two texts side by side, links to both sources, and grades the evidence from A to D. Each pair is called a pattern. A pattern is a hypothesis to verify, not a verdict.

## 2. The agenda it follows

The record holds 572 patterns. The figures on this page are from December 2026.

| Subject | Patterns | Subject | Patterns |
|---|---:|---|---:|
| Finance | 82 | ESG | 30 |
| Health | 80 | Labor | 19 |
| Climate | 67 | Education | 19 |
| Security | 59 | Digital ID | 14 |
| Environment | 57 | Immigration | 7 |
| AI | 51 | Other | 4 |
| Trade | 47 | Tax | 1 |
| Rights | 35 | | |

**The global side.** The global sources come from more than 100 websites. The most common are the European Union (59 patterns), the OECD (39), the World Health Organization (32), the UN human rights office (19), the UN climate convention (16), the Food and Agriculture Organization (15), the International Maritime Organization (14), and the World Trade Organization (13). The Financial Action Task Force, the Bank for International Settlements, the International Labour Organization, and the International Atomic Energy Agency follow with 12 each.

**The Korean side.** Most patterns are about statutes and the rules made under them: 542 of the 572 link to the national law site, [law.go.kr](https://www.law.go.kr/). The agencies named most often include the climate and environment ministry, the Financial Services Commission, the Ministry of Science and ICT, the Ministry of Justice, and the Ministry of Food and Drug Safety. Courts are a small part of the record so far. One pattern is built on a Constitutional Court decision, about immigration detention.

**The framework.** The home page also arranges the evidence by James P. Kelly III's ten governance networks: advocacy, research, policy, standards-setting, interpretive, explanatory, implementation, assessment, enforcement, and funding.

## 3. The method, step by step

### Step 1. Find a candidate

Candidates come from a broad AI search. The search is still going on, so the record is not complete, and a missing subject does not mean there is no echo.

The [research guide](docs/RESEARCH_PLAYBOOK.md) sets out where to look. It starts with what global bodies publish: standards, recommendations, conventions, and country reviews. It then turns to Korean bills, statutes, decrees, and ministry announcements. Purely domestic policy with no global text behind it is left out.

### Step 2. Read the primary sources on both sides

Every pattern links to a global source and a Korean one. The guide asks for both to be opened, for the Korean text to be checked against the official version, and for a clear account of how the idea could have travelled. A pattern can then be marked as having both sources checked. So far, 272 of the 572 carry that mark.

For 198 of the 272, the same mark is in the draft files or the AI re-check, whose instructions were to open both links first. For the other 74, the records do not show who checked. The mark does not mean that a person read both texts.

### Step 3. Compare the wording

The terms that match are listed in pairs on the pattern page, English beside Korean. Three or more matched terms count as strong, and one or two count as moderate. A high recorded match score can also count as strong. AI helped to set these terms and scores, as [section 4](#4-how-ai-is-used) explains.

### Step 4. Compare the timing

The test asks which text came first, by year. If a pattern has only one shared range of years, a range covering more than one year counts as global first. That applies to 46 of the 414 below.

| Which came first | Patterns |
|---|---:|
| Global text | 414 |
| Same period | 104 |
| Unclear | 48 |
| Korean text | 6 |

### Step 5. Look for a documented link

This step asks whether there is a route from one text to the other. The strongest is a Korean source that cites the global text. Short of that, an official Korean source counts as a weaker link if the grading data marks the pattern as verified, and it has at least two matched terms and a recorded match score of 70 or more out of 100. That verified mark is separate from the one in step 2, and the two do not always agree: 32 of the 112 patterns in grade B lack the step 2 mark.

### Step 6. Grade it from A to D

The same rules are applied to every pattern.

| Grade | Name | What it takes | Patterns |
|---|---|---|---:|
| **A** | Verified echo | A recorded documentary link, and the global text came first | 39 |
| **B** | Probable echo | An official Korean source with matching wording, and the global text came first | 112 |
| **C** | Suggestive similarity | Some matching wording, but no documented link with the global text first | 414 |
| **D** | Weak signal | No matching wording on record | 7 |

Wording alone never raises a pattern above C. The rules are in [`lib/confidence-tier.ts`](lib/confidence-tier.ts), and [a test](lib/grading-page.test.ts) checks them against the published explanation, [How we grade](https://policyecho.russkysong.com/methodology).

### Step 7. Check the sources again

Links break and laws are amended, so sources are checked again after a pattern is added.

- An automatic check rejects a Korean source that is only a ministry or law-site homepage.
- Each source should have a saved copy in the Wayback Machine. The 104 patterns with a gap are on [this list](data/source-archive-exceptions.json).
- A separate check opens every link. The last full run on record, in October 2026, covered 1,042 links: 929 opened, 105 refused automated visits, and one was missing. The notes give no result for the other seven. [Source notes](docs/SOURCES.md) record the known problems.

We plan to re-check every source every three months. No regular run is set up yet.

Corrections are noted in the [changelog](https://policyecho.russkysong.com/changelog).

## 4. How AI is used

AI finds and drafts the patterns. Fixed rules then turn the recorded details into a grade. But the rules read terms and scores that AI helped to set, so AI does influence the grades.

**AI that builds the record**

| Method | What goes in | What comes out | Changes the grade? |
|---|---|---|---|
| **Search for candidates** | Subjects and global bodies to look at | Possible pairs of a global and a Korean text | Indirectly: it decides what is in the record |
| **Drafting** | The sources found for a pair | Summaries, dates, links, matched terms, and a match score, kept in [`draft_patterns.json`](stages/01_discovery/output/draft_patterns.json) | **Yes**, through the terms and score |
| **Re-check of weak patterns** | 95 patterns that had no score | A new score, matched terms, and a note on what the sources support, kept in four files such as [`reverify_results_1.json`](stages/01_discovery/output/reverify_results_1.json) | **Yes** |

The written instructions for the drafting and the re-check name the language model DeepSeek V4 Pro, run through Ollama Cloud. The records do not show which model handled each pattern.

**Models and formulas that help you read the record**

| Method | What it does | Technique | Where it appears | Code |
|---|---|---|---|---|
| **Closeness in meaning** | Compares the English and Korean summaries and pairs their closest sentences | The language model [multilingual-e5-small](https://huggingface.co/intfloat/multilingual-e5-small), cosine similarity | Pattern pages | [`compute-embeddings.py`](scripts/data/compute-embeddings.py) |
| **Closest patterns** | Lists the six patterns nearest in meaning | Same model | Pattern pages | [`semantic-neighbors.ts`](lib/semantic-neighbors.ts) |
| **Search by meaning** | Finds patterns that match a search even when the words differ | Same model, running in your browser | Site search | [`semantic-search.ts`](lib/semantic-search.ts) |
| **Suggested pairs** | Proposes matching sentences when a pattern has fewer than three matched terms | Shared letter groups and a short English and Korean word list | Pattern pages | [`concept-suggester.ts`](lib/concept-suggester.ts) |
| **Vocabulary overlap** | Measures how many words two texts share, from 0 to 100 | Word counts, cosine similarity | Pattern list and downloads | [`diffusion-score.ts`](lib/diffusion-score.ts) |
| **Patterns on the same subject** | Links patterns that share tags and keywords | Share of tags in common (Jaccard similarity) | Pattern pages | [`pattern-relationships.ts`](lib/pattern-relationships.ts) |
| **Co-occurrence estimate** | Guesses how likely one pattern is, given another | Fixed weights for subject, tags, keywords, and years | Pattern pages and downloads | [`dyadic-diffusion.ts`](lib/dyadic-diffusion.ts) |
| **Origin proximity** | Estimates how close Korea is to a global body | Fixed weights for treaties, trade, culture, and rules | Calculated, not shown | [`gravity-model.ts`](lib/gravity-model.ts) |
| **Theme groups** | Sorts the patterns into 15 groups by meaning | The same language model, then k-means clustering | Calculated, not shown | [`cluster-themes.py`](scripts/data/cluster-themes.py) |

None of these nine changes a grade. The first three use a language model. The others are formulas, except theme groups, which use both.

**What is not AI**

- **The grading rules** are fixed and give the same result every time.
- **The link check and the homepage check** are ordinary scripts.
- **"Questions about this evidence"** on a pattern page shows fields already in the record. It writes nothing new. An earlier Ask page worked the same way and now leads to the pattern list.

**How far the grades depend on AI**

- **Match scores.** Of the 572 scores, 71 come from the AI re-check. Another 351 match the draft files. The drafting instructions told an AI to set those scores, but no record says who filled in each one. Scripts also raised or lowered some draft scores after looking for the terms in the sources. For the other 150, the records do not show who set the score.
- **Matched terms.** Many were changed after the first draft, and the records do not show who changed them.
- **Effect.** All 526 patterns in grades B and C rely on these terms and scores. Without them, each would be a D. Grade A rests instead on a recorded link to the global text and on which text came first. The records do not show who recorded each link.

**What a person checks.** The process leaves the final review to a person, but the records do not show which patterns a person has read in full. Use the two source links on each pattern page to check one yourself.

## 5. One pattern, start to finish

**[The UN Convention on the Rights of the Child and Korea's Child Welfare Act](https://policyecho.russkysong.com/pattern/un-crc-1)**

1. **Candidate.** The Convention asks countries to use laws and other measures to put children's rights into effect. The question is whether Korean child welfare law follows it.
2. **Sources.** The global source is [the Convention](https://www.ohchr.org/en/instruments-mechanisms/instruments/convention-rights-child), published by the UN human rights office. The Korean source is [the Child Welfare Act (아동복지법)](https://www.law.go.kr/법령/아동복지법) on the national law site.
3. **Wording.** Three terms are matched, so the wording counts as strong:

   | Global | Korean |
   |---|---|
   | rights of the child | 아동의 권리 |
   | protection from abuse | 신체적·정서적 학대 금지 |
   | child abuse punishment | 아동학대범죄 처벌 특례법 |

4. **Timing.** The UN adopted the Convention in 1989. The record uses 1991 for Korea, the year it ratified. The global text came first.
5. **Documented link.** [Article 4(6) of the Act](https://www.law.go.kr/법령/아동복지법/제4조) names the Convention. It tells the state and local governments to carry out policies for "the rights and welfare of children" set out in 「아동의 권리에 관한 협약」, the Convention's Korean title.
6. **Grade: A.** The Korean law cites the global text, and the global text came first.

**What this shows:** the Act takes the Convention as a reference point, in its own words. **What it does not show:** that every child welfare rule in Korea came from the Convention. The record itself notes that a separate 2014 law on child abuse crimes followed a death in Korea in 2013.

## 6. What the grades can and cannot show

A grade records how strong the evidence is that the Korean text follows the global one. It does not show that anyone coordinated it.

- **Wording.** Matching words can come from a shared technical vocabulary, a common source, or translation habits.
- **Timing.** The Korean year is often the year of the version now in force, not of first adoption. Of the 405 patterns with both years, 190 have a Korean year of 2026. So this test is easy to pass, and a long gap does not mean Korea took that long.
- **Links.** An official Korean source shows that the Korean side is official, not that its authors read the global text. Only a citation shows that. In grade A, some patterns rest on a direct citation, like the one above. Others rest on a recorded note of how a Korean law or agency relates to the global text, so read the link itself.
- **Coordination.** Similar wording, timing, and documented links do not establish secret coordination. Soft law travels through observable institutions: standards bodies, agencies, courts, and funders.

Treat grades C and D as leads, not findings. Open both primary sources before citing a pattern, and prefer the official text of a law to any summary, ours included.

## 7. Run it, reuse it, get in touch

```bash
git clone https://github.com/russkysong/policyecho.git
cd policyecho
npm install
npm run dev        # http://localhost:3010, needs Node.js 20 or later
```

- **Privacy:** the site uses no cookies. It counts visits with Cloudflare Web Analytics and feature use with PostHog, and never sends search words. [`lib/usage-counts.ts`](lib/usage-counts.ts) lists every count.
- **License:** [MIT](LICENSE)
- **Contact and corrections:** [admin@russkysong.com](mailto:admin@russkysong.com)
