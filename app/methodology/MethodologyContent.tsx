import type { ReactNode } from 'react';
import Link from 'next/link';
import PageHeader from '@/components/PageHeader';
import { Spread } from '@/components/Facing';
import CopyCitation from '@/components/CopyCitation';
import type { ConfidenceTier } from '@/lib/confidence-tier';

export type GradeStats = {
  total: number;
  tiers: Record<ConfidenceTier, number>;
  examples: Record<ConfidenceTier, { id: string; title: string }>;
  timing: { globalFirst: number; samePeriod: number; unclear: number; koreaFirst: number };
  dated: number;
  koreanYear2026: number;
};

const TIER_NAME: Record<ConfidenceTier, string> = {
  A: 'Verified echo',
  B: 'Probable echo',
  C: 'Suggestive similarity',
  D: 'Weak signal',
};

/** In the order lib/confidence-tier.ts applies them; lib/grading-page.test.ts holds the two together. */
const TIER_RULE: Record<ConfidenceTier, ReactNode> = {
  A: 'A documented link, such as a citation of the global text in the Korean source, and the global text came first.',
  B: 'An official Korean source with matching wording, and the global text came first.',
  C: 'Some matching wording, but no documented link with the global text first.',
  D: 'No matching wording on record. The pair may be a coincidence, or a general template rather than one text echoing another.',
};

function Test({ n, name, checks, limit }: { n: number; name: string; checks: ReactNode; limit: ReactNode }) {
  return (
    <Spread
      className="spread-dated pt-8"
      sides="loose"
      left={
        <>
          <h3 className="facing-head">{name}</h3>
          <div className="mt-2 max-w-[34rem] text-readable text-ink-300">{checks}</div>
        </>
      }
      centre={<span className="font-display text-[1.75rem] leading-none text-ink-100 lg:pt-0.5">{n}</span>}
      right={
        <>
          <p className="side-name !block mt-4 text-sm text-ink-500 lg:!hidden">What it does not show</p>
          <div className="max-w-[34rem] text-readable text-ink-400 lg:pt-[2.125rem]">{limit}</div>
        </>
      }
    />
  );
}

export default function MethodologyContent({ stats }: { stats: GradeStats }) {
  const t = stats.timing;
  return (
    <div className="pb-8">
      <PageHeader crumb="How we grade" title="How we grade">
        <p>
          Every pattern pairs a global text with a Korean one. Three tests decide its tier, from A to D. The tests are applied by the same rules to all {stats.total} patterns. A grade records how strong the evidence is that the Korean text follows the global one. It does not show that anyone coordinated it.
        </p>
      </PageHeader>

      <section aria-labelledby="tests" className="leaf-run pb-14 lg:pb-20">
        <Spread
          rule
          sides="loose"
          className="pt-4"
          left={<h2 id="tests" className="section-title">Three tests</h2>}
          right={<p className="text-sm text-ink-500 max-lg:hidden lg:pt-2">What each test does not show</p>}
        />
        <Test
          n={1}
          name="The wording"
          checks="Do the two texts use matching terms? Three or more matched terms, or a high match score, count as strong; one or two count as moderate. The matched terms are listed on every pattern page, paired by letter. Patterns are found and drafted with AI, and AI helped to set these terms and scores."
          limit="Matching words can come from a shared technical vocabulary, a common source, or translation habits. Wording alone never raises a pattern above tier C."
        />
        <Test
          n={2}
          name="The timing"
          checks={`Which text came first, by year? In ${t.globalFirst} patterns the global text is earlier, in ${t.samePeriod} the two fall in the same period, in ${t.koreaFirst} Korea is earlier, and in ${t.unclear} the timing is unclear.`}
          limit={
            <>
              The Korean year is often the year of the version now in force, not of first adoption: {stats.koreanYear2026} of the {stats.dated} patterns with both years have a Korean year of 2026. So passing this test is easy, and a long gap does not mean Korea took that long. See the{' '}
              <Link href="/tracker?view=timeline" className="text-link">timeline</Link>.
            </>
          }
        />
        <Test
          n={3}
          name="The documented link"
          checks="Is there evidence of a route from one text to the other? A citation of the global text in the Korean source is the strongest. Short of that, an official Korean source (the national law site, the central bank or a regulator) with at least two matched terms counts as an agency link."
          limit="An agency link shows that the Korean side is official, not that its authors read the global text. Only a citation shows that."
        />
      </section>

      <section aria-labelledby="tiers" className="leaf-run pb-14 lg:pb-20">
        <Spread
          rule
          sides="loose"
          className="pt-4"
          left={<h2 id="tiers" className="section-title">From tests to tiers</h2>}
          right={<p className="text-sm text-ink-500 max-lg:hidden lg:pt-2">In the record, with one example</p>}
        />
        {(['A', 'B', 'C', 'D'] as ConfidenceTier[]).map((tier) => (
          <Spread
            key={tier}
            className="spread-dated pt-8"
            sides="loose"
            left={
              <>
                <h3 className="facing-head">{TIER_NAME[tier]}</h3>
                <p className="mt-2 max-w-[34rem] text-readable text-ink-300">{TIER_RULE[tier]}</p>
              </>
            }
            centre={<span className="font-display text-[2.25rem] font-semibold leading-none text-ink-100">{tier}</span>}
            right={
              <div className="max-lg:mt-3 lg:pt-[2.125rem]">
                <p className="text-ink-100">
                  <span className="font-mono-num">{stats.tiers[tier]}</span> of {stats.total} patterns
                </p>
                <p className="mt-1 text-sm text-ink-500">
                  For example,{' '}
                  <Link href={`/pattern/${stats.examples[tier].id}`} className="text-link">{stats.examples[tier].title}</Link>
                </p>
                {tier === 'A' && (
                  <p className="mt-2 text-sm text-ink-500">
                    <Link href="/ledger" className="text-link">All {stats.tiers.A} on Strongest evidence</Link>
                  </p>
                )}
              </div>
            }
          />
        ))}
      </section>

      <section aria-labelledby="limits" className="page pb-6">
        <div className="doc-section grid gap-x-12 gap-y-10 lg:grid-cols-2">
          <div>
            <h2 id="limits" className="section-title">What a grade does not show</h2>
            <p className="mt-3 text-readable text-ink-300">
              Similar wording, timing and documented links do not establish secret coordination. Soft law travels through observable institutions: standards bodies, agencies, courts and funders. The framework is James P. Kelly III’s ten governance networks, listed on the{' '}
              <Link href="/#matrix" className="text-link">home page</Link>.
            </p>
            <h3 className="mt-8 facing-head">Using the record</h3>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-readable text-ink-300 marker:text-ink-600">
              <li>Open both primary sources before citing a pattern.</li>
              <li>Treat tiers C and D as leads, not findings.</li>
              <li>Prefer the official text of a law to any summary, ours included. Pattern pages say which text is a quotation and which is our summary.</li>
            </ul>
          </div>
          <div>
            <h2 className="section-title">What we leave out</h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-readable text-ink-300 marker:text-ink-600">
              <li>A claim about a statute whose Korean source is dead, mismatched or only a homepage.</li>
              <li>Matched terms that do not appear in the cited texts.</li>
              <li>Wording that asserts causation or conspiracy.</li>
              <li>Purely domestic policy with no global text behind it.</li>
            </ul>
            <h3 className="mt-8 facing-head">Corrections</h3>
            <p className="mt-2 text-readable text-ink-300">
              Wrong links, overstated claims and mislabelled statutes are corrected in the repository and noted in the{' '}
              <Link href="/changelog" className="text-link">changelog</Link>. A weakly supported pattern stays at tier D.
            </p>
            <h3 id="cite" className="mt-8 scroll-mt-24 facing-head">Citing PolicyEcho</h3>
            <p className="mt-2 text-readable text-ink-300">
              Cite the site for the record as a whole. For one pair of texts, use “Copy a citation” on its pattern page, and cite the primary sources it links to.
            </p>
            <div className="mt-1">
              <CopyCitation open />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
