import type { Metadata } from 'next';
import AiBasicActDossier from './AiBasicActDossier';
import { OG_IMAGE } from '@/lib/og-image';

export const metadata: Metadata = {
  title: 'AI Basic Act dossier · 인공지능기본법 | PolicyEcho',
  description:
    'Flagship dossier for Korea’s AI Basic Act (lsId 014820): related echo patterns, evidence tiers A–D, and primary sources — similarity hypotheses, not causation.',
  openGraph: {
    images: [OG_IMAGE],
    title: 'AI Basic Act dossier · 인공지능기본법 | PolicyEcho',
    description:
      'Echo patterns linked to 인공지능기본법 (lsId 014820): high-impact AI, FRIA, local rep, and EU/OECD/UNESCO parallels — with evidence tiers and primary sources.',
  },
};

export default function AiBasicActDossierPage() {
  return <AiBasicActDossier />;
}
