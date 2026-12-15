import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Be_Vietnam_Pro } from 'next/font/google';
import { SITE_PLACEHOLDER_CONFIG } from '@hungphu/shared';
import { SiteHeader } from '@/src/components/SiteHeader';
import './globals.css';

const beVietnamPro = Be_Vietnam_Pro({
  variable: '--font-sans',
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: SITE_PLACEHOLDER_CONFIG.companyNameVi,
  description: SITE_PLACEHOLDER_CONFIG.sloganVi,
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="vi" className={`${beVietnamPro.variable} h-full antialiased`}>
      <body className="min-h-full bg-surface-soft font-sans text-text-main flex flex-col">
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
