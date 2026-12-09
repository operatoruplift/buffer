import type { Metadata, Viewport } from "next";
import localFont from 'next/font/local';
import PwaClient from '@/components/PwaClient';
import MobileWallet from '@/components/MobileWallet';
import { SmoothScroll } from '@/components/SmoothScroll';
import "./globals.css";
import { SITE_URL } from './site';
const inter = localFont({ src: './fonts/Inter-latin.woff2', variable: '--font-inter', weight: '300 900', display: 'swap', fallback: ['Arial', 'sans-serif'] });
export const metadata: Metadata = {
  // Absolute URLs for social cards and canonical links.
  metadataBase: new URL(SITE_URL),
  title: "Buffer — understand your perp exposure",
  description:
    "A clear snapshot of your Solana perpetual positions and the incremental effect of a shared market move.",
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
};
export const viewport: Viewport = { themeColor: '#315fe8', viewportFit: 'cover' };
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        {/* Set the theme before the first paint so dark mode never flashes white. */}
        <script dangerouslySetInnerHTML={{ __html: "try{var t=localStorage.getItem('buffer-theme');if(t)document.documentElement.setAttribute('data-theme',t)}catch(e){}" }} />
      </head>
      <body>{children}<PwaClient /><MobileWallet /><SmoothScroll /></body>
    </html>
  );
}
