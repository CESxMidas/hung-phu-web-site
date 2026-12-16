import Link from 'next/link';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import type { Locale } from '@hungphu/shared';
import { getDictionary } from '@/src/i18n/dictionaries';
import { getHomePath } from '@/src/i18n/routes';

interface PrivacyPolicyViewProps {
  locale: Locale;
}

export function PrivacyPolicyView({ locale }: PrivacyPolicyViewProps) {
  const dict = getDictionary(locale).privacy;

  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <Link
        href={getHomePath(locale)}
        className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-brand-secondary hover:text-brand-primary"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>{dict.backHome}</span>
      </Link>

      <article className="mt-6 rounded-2xl border border-brand-primary/12 bg-surface p-6 sm:p-10">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-primary">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-brand-primary sm:text-3xl">
              {dict.title}
            </h1>
          </div>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-text-main/80 sm:text-base">
          {dict.subtitle}
        </p>

        <div className="mt-8 space-y-6 border-t border-brand-primary/10 pt-8">
          {dict.sections.map((section) => (
            <section key={section.heading} className="space-y-2">
              <h2 className="text-lg font-semibold text-brand-primary">{section.heading}</h2>
              <p className="text-sm leading-relaxed text-text-main/85 sm:text-base">
                {section.body}
              </p>
            </section>
          ))}
        </div>
      </article>
    </main>
  );
}
