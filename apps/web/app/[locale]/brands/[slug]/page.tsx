import { redirect } from 'next/navigation';
import { getEcosystemDetailPath, isSupportedLocale } from '@/src/i18n/routes';

export default async function LegacyEnBrandRedirectPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const resolvedLocale = isSupportedLocale(locale) ? locale : 'en';
  redirect(getEcosystemDetailPath(resolvedLocale, slug));
}
