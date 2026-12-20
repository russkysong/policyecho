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

export default function HomePage() {
  return <HomeContent data={buildHomeData()} />;
}
