import Link from 'next/link';
import { getDictionary } from '@/src/i18n/dictionaries';

export default function LocaleNotFoundPage() {
  const dict = getDictionary('vi').errors;

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-20 text-center">
      <p className="text-5xl font-bold tracking-tight text-brand-primary">404</p>
      <h1 className="mt-3 text-2xl font-bold text-text-main">{dict.notFoundTitle}</h1>
      <p className="mt-2 text-sm leading-relaxed text-text-main/75">{dict.notFoundDescription}</p>
      <Link
        href="/vi"
        className="mt-6 inline-flex min-h-11 items-center justify-center rounded-lg bg-brand-primary px-6 py-2.5 text-sm font-semibold text-surface transition-opacity hover:opacity-90"
      >
        {dict.backHome}
      </Link>
    </main>
  );
}
