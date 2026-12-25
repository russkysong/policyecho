import type { Metadata } from 'next';

// page.tsx is a client component, so route metadata lives in this layout.
export const metadata: Metadata = {
  title: 'Dictionary | PolicyEcho',
  description:
    'Terms that recur across global governance documents: the ordinary reading, what each term means in policy use, and where it appears.',
};

export default function LexiconLayout({ children }: { children: React.ReactNode }) {
  return children;
}
