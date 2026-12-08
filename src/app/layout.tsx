import type { Metadata, Viewport } from "next";
import localFont from 'next/font/local';
import PwaClient from '@/components/PwaClient';
import MobileWallet from '@/components/MobileWallet';
import { ThemeSync } from '@/components/ThemeSync';
import { THEME_BOOT } from '@/lib/theme';
import "./globals.css";
import "./theme.css";
import { SITE_URL } from './site';
const inter = localFont({ src: './fonts/Inter-latin.woff2', variable: '--font-inter', weight: '300 900', display: 'swap', fallback: ['Arial', 'sans-serif'] });
const description = 'A clear snapshot of your Solana perpetual positions and the incremental effect of a shared market move.';
export const metadata: Metadata = {
  // Absolute URLs for social cards and canonical links.
  metadataBase: new URL(SITE_URL),
  title: 'Buffer — understand your perp exposure',
  description,
  icons: {
    icon: [
      { url: '/favicon.ico?v=tile4', type: 'image/x-icon', sizes: '192x192' },
      { url: '/icons/icon.svg?v=tile4', type: 'image/svg+xml', sizes: 'any' },
    ],
    shortcut: '/favicon.ico?v=tile4',
    apple: '/icons/apple-touch-icon.png',
  },
  appleWebApp: { capable: true, statusBarStyle: 'default', title: 'Buffer' },
  applicationName: 'Buffer',
  openGraph: {
    title: 'Buffer — understand your perp exposure',
    description,
    url: SITE_URL,
    siteName: 'Buffer',
    type: 'website',
    images: [{ url: '/brand/preview.png', width: 1000, height: 440, alt: 'Buffer mark on a pale field' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Buffer — understand your perp exposure',
    description,
    images: ['/brand/preview.png'],
  },
};
export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f7f8f5' },
    { media: '(prefers-color-scheme: dark)', color: '#07090d' },
  ],
  viewportFit: 'cover',
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
      </head>
      <body>{children}<ThemeSync /><PwaClient /><MobileWallet /></body>
    </html>
  );
}
