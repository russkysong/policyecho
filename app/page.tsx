import type { Metadata } from 'next';
import { HomeContent } from '@/components/HomeContent';
import { enrichedPatterns } from '@/lib/pattern-enrichment';
import { buildHomeData } from '@/lib/home-data';

const HOME_TITLE = 'PolicyEcho: How Global Rules Echo Into Korean Law';
const HOME_DESCRIPTION = `Trace how UN, EU, OECD and BIS agendas become Korean law: ${enrichedPatterns.length} echo patterns linking global instruments to Korean statutes, each with primary sources.`;

export const metadata: Metadata = {
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
  alternates: { canonical: '/' },
  openGraph: { title: HOME_TITLE, description: HOME_DESCRIPTION, type: 'website', images: [{ url: '/og.png', width: 1200, height: 630, alt: 'PolicyEcho' }] },
  twitter: { card: 'summary_large_image', title: HOME_TITLE, description: HOME_DESCRIPTION, images: ['/og.png'] },
};

const FAQ_JSON_LD = "{\"@context\": \"https://schema.org\", \"@type\": \"FAQPage\", \"mainEntity\": [{\"@type\": \"Question\", \"name\": \"What is PolicyEcho?\", \"acceptedAnswer\": {\"@type\": \"Answer\", \"text\": \"PolicyEcho traces how global governance agendas show up in Korean law, agencies and courts. It holds 572 echo patterns that link global instruments, such as UN, OECD, EU and BIS texts, to Korean statutes and policies. It presents these echoes as hypotheses to verify, not verdicts.\"}}, {\"@type\": \"Question\", \"name\": \"Where does PolicyEcho's data come from?\", \"acceptedAnswer\": {\"@type\": \"Answer\", \"text\": \"Patterns are found and drafted with AI, and every pattern links to primary source documents for both the global instrument and the Korean text. Each pattern is scored on heuristic measures such as vocabulary overlap, cross-lingual semantic similarity, origin proximity and co-occurrence, and is given an evidence tier from A to D.\"}}, {\"@type\": \"Question\", \"name\": \"What can I do on PolicyEcho?\", \"acceptedAnswer\": {\"@type\": \"Answer\", \"text\": \"You can search all patterns, filter them by Korean law, and see them on a timeline. Open a pattern to see its matched concepts, evidence scorecard and sources, and to copy a citation. The site also has the echo ledger, a forecast, a dictionary of borrowed terms, and a page on how each evidence tier is graded.\"}}, {\"@type\": \"Question\", \"name\": \"Is PolicyEcho free, and do I need an account?\", \"acceptedAnswer\": {\"@type\": \"Answer\", \"text\": \"PolicyEcho is free to use and needs no account. It is a static site with no per-user storage.\"}}]}";

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: FAQ_JSON_LD }}
      />
      <HomeContent data={buildHomeData()} />
    </>
  );
}
