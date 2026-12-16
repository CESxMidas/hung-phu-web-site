'use client';

import Link from 'next/link';
import { Button } from '@hungphu/ui';
import { getDictionary } from '@/src/i18n/dictionaries';

interface LocaleErrorPageProps {
  reset: () => void;
}

export default function LocaleErrorPage({ reset }: LocaleErrorPageProps) {
  const dict = getDictionary('vi').errors;

  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-4 py-20 text-center">
      <p className="text-5xl font-bold tracking-tight text-brand-secondary">500</p>
      <h1 className="mt-3 text-2xl font-bold text-text-main">{dict.serverErrorTitle}</h1>
      <p className="mt-2 text-sm leading-relaxed text-text-main/75">
        {dict.serverErrorDescription}
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Button onClick={reset}>{dict.tryAgain}</Button>
        <Link
          href="/vi"
          className="inline-flex min-h-11 items-center justify-center rounded-lg border border-brand-primary px-5 py-2.5 text-sm font-medium text-brand-primary hover:bg-surface"
        >
          {dict.backHome}
        </Link>
      </div>
    </main>
  );
}
