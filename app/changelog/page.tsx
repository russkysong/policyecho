import type { Metadata } from 'next';
import ChangelogContent from './ChangelogContent';
import { OG_IMAGE } from '@/lib/og-image';

export const metadata: Metadata = {
  title: 'Changelog | PolicyEcho',
  description: 'Dated changes to the PolicyEcho corpus and site.',
  alternates: { types: { 'application/rss+xml': 'https://policyecho.russkysong.com/feed.xml' } },
  openGraph: {
    images: [OG_IMAGE],
    title: 'Changelog | PolicyEcho',
    description: 'Dated changes to the PolicyEcho corpus and site.',
  },
};

export default function ChangelogPage() {
  return <ChangelogContent />;
}
