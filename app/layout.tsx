import type { Metadata } from 'next';
import Script from 'next/script';
import { Noto_Serif_KR, STIX_Two_Text } from 'next/font/google';
import { Toaster } from 'sonner';
import { Providers } from '@/components/Providers';
import { AppShell } from '@/components/AppShell';
import { HtmlLang } from '@/components/HtmlLang';
import './globals.css';

const stix = STIX_Two_Text({
  subsets: ['latin'],
  style: ['normal', 'italic'],
  display: 'swap',
  variable: '--font-stix',
});

// Hangul arrives in ~120 unicode-range slices; preloading them would cost megabytes.
const notoSerifKr = Noto_Serif_KR({
  weight: ['400', '600'],
  preload: false,
  display: 'swap',
  variable: '--font-noto-serif-kr',
});

export const metadata: Metadata = {
  title: 'PolicyEcho',
  description: 'PolicyEcho traces how global governance agendas from bodies such as the UN, OECD, EU and BIS show up in Korean law, agencies and courts, through 572 curated echo patterns, each linked to primary sources.',
  metadataBase: new URL('https://policyecho.russkysong.com'),
  icons: { icon: '/favicon.svg', apple: '/apple-touch-icon.png' },
  manifest: '/manifest.json',
  openGraph: {
    title: 'PolicyEcho',
    description: 'How global governance agendas show up in Korean law: 572 curated echo patterns, each linked to primary sources.',
    type: 'website',
    images: [{ url: '/og.png', width: 1200, height: 630, alt: 'PolicyEcho' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'PolicyEcho',
    description: 'How global governance agendas show up in Korean law: 572 curated echo patterns, each linked to primary sources.',
    images: ['/og.png'],
  },
  verification: {
    google: 'sLnJFJWsGQRFR6Nopx1Qdkc7K1fflX_CfF9jTATCfhA',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr" className={`${stix.variable} ${notoSerifKr.variable}`}>
      <head>
        {/* Cloudflare Web Analytics */}
        <Script
          src="https://static.cloudflareinsights.com/beacon.min.js"
          strategy="afterInteractive"
          data-cf-beacon='{"token": "db652f7725e740359614f79cea5634ab"}'
        />
      </head>
      <body className="min-h-[100dvh] bg-vault-base text-ink-100 antialiased font-sans">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-ink-100 focus:text-ink-950 focus:font-semibold focus:text-sm"
        >
          Skip to content
        </a>
        <Providers>
          <HtmlLang />
          <AppShell>
            <main id="main-content">{children}</main>
          </AppShell>
        </Providers>
        <Toaster position="bottom-right" theme="light" />
      </body>
    </html>
  );
}
