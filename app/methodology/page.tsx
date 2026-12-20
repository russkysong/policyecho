import type { Metadata } from 'next';
import MethodologyContent from './MethodologyContent';
import { gradeStats } from '@/lib/grade-stats';

export const metadata: Metadata = {
  title: 'How we grade | PolicyEcho',
  description: 'The three tests behind PolicyEcho’s tiers A to D, what each test does not show, and how corrections are made.',
  openGraph: {
    title: 'How we grade | PolicyEcho',
    description: 'The three tests behind PolicyEcho’s tiers A to D, and what each does not show.',
  },
};

export default function MethodologyPage() {
  return <MethodologyContent stats={gradeStats()} />;
}
