import { redirect } from 'next/navigation';
import { getEcosystemDetailPath, isSupportedLocale } from '@/src/i18n/routes';

export default async function LegacyViBrandRedirectPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const resolvedLocale = isSupportedLocale(locale) ? locale : 'vi';
  redirect(getEcosystemDetailPath(resolvedLocale, slug));
}
