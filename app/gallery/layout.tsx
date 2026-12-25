import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Moved | PolicyEcho',
  robots: { index: false },
};

export default function GalleryLayout({ children }: { children: React.ReactNode }) {
  return children;
}
