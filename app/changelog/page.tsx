import type { Metadata } from 'next';
import ChangelogContent from './ChangelogContent';

export const metadata: Metadata = {
  title: 'Changelog | PolicyEcho',
  description: 'Dated changes to the PolicyEcho corpus and site.',
  alternates: { types: { 'application/rss+xml': 'https://policyecho.russkysong.com/feed.xml' } },
  openGraph: {
    title: 'Changelog | PolicyEcho',
    description: 'Dated changes to the PolicyEcho corpus and site.',
  },
};

export default function ChangelogPage() {
  return <ChangelogContent />;
}
