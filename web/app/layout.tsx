import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import { MotionProvider } from '@/components/motion-provider';
import { siteUrl } from '@/lib/site';
import './globals.css';

// The Latin part of three open fonts (SIL OFL). Loading them through next/font/google would also preload every other script.
const display = localFont({ src: './fonts/dela-gothic-one.woff2', weight: '400', variable: '--font-dela', display: 'swap' });
const sans = localFont({ src: [{ path: './fonts/m-plus-rounded-500.woff2', weight: '500' }, { path: './fonts/m-plus-rounded-800.woff2', weight: '800' }], variable: '--font-rounded', display: 'swap' });
const mono = localFont({ src: './fonts/m-plus-1-code.woff2', weight: '400 600', variable: '--font-code', display: 'swap', preload: false });

const title = 'HEXANOVA: close the lid, your agent keeps working';
const description = 'HEXANOVA keeps your laptop awake while an AI coding agent works, even with the lid closed. When the task ends, your own sleep settings come back.';

export const metadata: Metadata = {
  title,
  description,
  // Next adds the base path to image URLs itself, so give it only the origin.
  metadataBase: siteUrl ? new URL(new URL(siteUrl).origin) : undefined,
  alternates: siteUrl ? { canonical: siteUrl } : undefined,
  openGraph: { title, description, type: 'website', locale: 'en_US' },
  twitter: { card: 'summary_large_image', title, description },
};
export const viewport: Viewport = { themeColor: '#1c1233', colorScheme: 'light' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body><MotionProvider>{children}</MotionProvider></body>
    </html>
  );
}
