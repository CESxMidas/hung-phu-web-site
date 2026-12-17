import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { CookieBanner } from '@/src/components/CookieBanner';
import { LiveContentSync } from '@/src/components/LiveContentSync';
import { MotionProvider } from '@/src/components/MotionProvider';
import { SiteFooter } from '@/src/components/SiteFooter';
import { SiteHeader } from '@/src/components/SiteHeader';
import { isSupportedLocale } from '@/src/i18n/routes';

interface LocaleLayoutProps {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}

export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const { locale } = await params;
  if (!isSupportedLocale(locale)) {
    notFound();
  }

  return (
    <MotionProvider>
      <LiveContentSync />
      <div className="flex min-h-screen min-w-0 flex-col">
        <SiteHeader locale={locale} />
        <div className="min-w-0 flex-1">{children}</div>
        <SiteFooter locale={locale} />
        <CookieBanner locale={locale} />
      </div>
    </MotionProvider>
  );
}
