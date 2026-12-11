import type { Metadata } from 'next';
import './globals.css';
import AnalyticsProvider from './components/AnalyticsProvider';
import StickyCta from './components/StickyCta';
import GTM from './components/GTM';
import JsonLd from './components/JsonLd';
import CommandPalette from './components/CommandPalette';
import { SITE_NAME, SITE_URL, ogImageFor } from '../lib/seo';

const defaultOg = ogImageFor('/');

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default:
      'TradeHax | Website Design & Automation — South Jersey & Greater Philadelphia',
    template: '%s | TradeHax'
  },
  description:
    'Founder-led website builds, AI automation, and Care retainers for service businesses in South Jersey, Atlantic County, Egg Harbor Township, and Greater Philadelphia. Growth System $1,500–$5,000. Sites from $499. Care from $250/mo. Written scope in 24h.',
  keywords: [
    'website design South Jersey',
    'website design Philadelphia',
    'website design Egg Harbor Township',
    'website design Atlantic County',
    'website design Atlantic City',
    'web developer South Jersey',
    'small business website Philadelphia',
    'AI automation South Jersey',
    'business automation Philadelphia',
    'Next.js website development',
    'service business website',
    'TradeHax',
    'mail-in phone repair',
    'phone repair Philadelphia',
    'data recovery South Jersey'
  ],
  authors: [{ name: "Michael O'Flaherty", url: SITE_URL }],
  creator: 'TradeHax',
  publisher: 'TradeHax',
  applicationName: SITE_NAME,
  category: 'technology',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1
    }
  },
  alternates: { canonical: SITE_URL },
  openGraph: {
    title:
      'TradeHax | Website Design & Automation — South Jersey & Greater Philadelphia',
    description:
      'Founder-led website builds, AI automation, and Care retainers for service businesses in South Jersey and Greater Philadelphia. Written scope before invoice. 24h reply target.',
    url: SITE_URL,
    siteName: 'TradeHax',
    locale: 'en_US',
    type: 'website',
    images: [
      {
        url: defaultOg,
        width: 1200,
        height: 630,
        alt: 'TradeHax | Website Design & Automation — South Jersey & Greater Philadelphia'
      }
    ]
  },
  twitter: {
    card: 'summary_large_image',
    title:
      'TradeHax | Website Design & Automation — South Jersey & Greater Philadelphia',
    description:
      'Founder-led website builds, AI automation, and Care retainers for service businesses in South Jersey and Greater Philadelphia. Written scope before invoice.',
    images: [defaultOg]
  },
  formatDetection: { email: false, address: false, telephone: false }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-4900992244010733"
          crossOrigin="anonymous"
        />
        <GTM />
        <JsonLd />
      </head>
      <body className="relative min-h-screen antialiased pb-20 md:pb-0">
        <div className="aurora" aria-hidden />
        <div className="noise" aria-hidden />
        <div className="relative z-10">
          <AnalyticsProvider />
          {children}
          <StickyCta />
          <CommandPalette />
        </div>
      </body>
    </html>
  );
}
