import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'All patterns | PolicyEcho',
  description:
    'Browse and search all tracked echo patterns — global governance agendas that resurface in Korean law, each linked to its primary sources and evidence tier.',
};

export default function TrackerLayout({ children }: { children: React.ReactNode }) {
  return children;
}
