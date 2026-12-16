import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Be_Vietnam_Pro } from 'next/font/google';
import { Providers } from '@/components/Providers';
import './globals.css';

const beVietnamPro = Be_Vietnam_Pro({
  variable: '--font-sans',
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'Hưng Phú CMS',
    template: '%s | Hưng Phú CMS',
  },
  description: 'Trang quản trị hệ sinh thái Hưng Phú',
  icons: {
    icon: '/images/hung-phu-logo.webp',
  },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="vi" className={`${beVietnamPro.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-surface-soft font-sans text-text-main">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
