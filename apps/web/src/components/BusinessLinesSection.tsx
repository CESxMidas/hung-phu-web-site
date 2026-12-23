'use client';

import { Briefcase, Building2, ChevronDown, Compass, UtensilsCrossed } from 'lucide-react';
import { useState } from 'react';
import type { Locale } from '@hungphu/shared';
import {
  BUSINESS_PILLARS,
  type BusinessPillarIconKey,
  OFFICIAL_VSIC_BUSINESS_LINES,
} from '@/src/i18n/business-lines';
import { getDictionary } from '@/src/i18n/dictionaries';

function PillarIcon({ iconKey }: { iconKey: BusinessPillarIconKey }) {
  switch (iconKey) {
    case 'utensils':
      return <UtensilsCrossed className="h-5 w-5" aria-hidden="true" />;
    case 'compass':
      return <Compass className="h-5 w-5" aria-hidden="true" />;
    case 'building':
      return <Building2 className="h-5 w-5" aria-hidden="true" />;
    case 'briefcase':
      return <Briefcase className="h-5 w-5" aria-hidden="true" />;
  }
}

export function BusinessLinesSection({ locale }: { locale: Locale }) {
  const [expanded, setExpanded] = useState(false);
  const dict = getDictionary(locale).about;

  return (
    <section
      aria-labelledby="business-lines-heading"
      className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8"
    >
      <div className="max-w-3xl">
        <div className="mb-3 h-1 w-10 rounded-full bg-brand-accent" aria-hidden="true" />
        <h2
          id="business-lines-heading"
          className="text-2xl font-bold tracking-tight text-brand-primary sm:text-3xl"
        >
          {dict.industriesTitle}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-text-main/80 sm:text-base">
          {dict.industriesSubtitle}
        </p>
      </div>

      {/* Lớp 1: 4 nhóm lĩnh vực trụ cột */}
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:gap-6">
        {BUSINESS_PILLARS.map((pillar) => {
          const title = locale === 'vi' ? pillar.titleVi : pillar.titleEn;
          const summary = locale === 'vi' ? pillar.summaryVi : pillar.summaryEn;
          const badge = locale === 'vi' ? pillar.badgeVi : pillar.badgeEn;

          return (
            <article
              key={pillar.id}
              className="flex flex-col rounded-2xl border border-brand-primary/18 bg-surface p-5 shadow-xs sm:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-primary">
                  <PillarIcon iconKey={pillar.iconKey} />
                </span>
                {badge ? (
                  <span className="inline-flex items-center rounded-full bg-brand-accent px-3 py-1 text-xs font-semibold text-brand-primary">
                    {badge}
                  </span>
                ) : null}
              </div>

              <h3 className="mt-4 text-lg font-bold leading-snug text-brand-primary">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-text-main/85">{summary}</p>
            </article>
          );
        })}
      </div>

      {/* Lớp 2: Bảng tra cứu đủ 22 mã ngành VSIC theo ĐKDN */}
      <div className="mt-8">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          aria-controls="vsic-business-lines-panel"
          className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-brand-primary/25 bg-surface px-5 py-2.5 text-sm font-semibold text-brand-primary shadow-xs transition-colors hover:bg-surface-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
        >
          <span>{dict.allIndustriesToggleLabel}</span>
          <ChevronDown
            className={`h-4 w-4 transition-transform duration-200 motion-reduce:transition-none ${
              expanded ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {expanded ? (
          <div
            id="vsic-business-lines-panel"
            className="mt-5 overflow-hidden rounded-2xl border border-brand-primary/18 bg-surface shadow-xs"
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[320px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-brand-primary/15 bg-surface-soft text-xs font-semibold uppercase tracking-wider text-brand-primary">
                    <th scope="col" className="w-28 px-4 py-3.5 sm:px-5">
                      {dict.industryCodeCol}
                    </th>
                    <th scope="col" className="px-4 py-3.5 sm:px-5">
                      {dict.industryNameCol}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-primary/10">
                  {OFFICIAL_VSIC_BUSINESS_LINES.map((line) => {
                    const name = locale === 'vi' ? line.nameVi : line.nameEn;
                    const note = locale === 'vi' ? line.noteVi : line.noteEn;

                    return (
                      <tr
                        key={line.code}
                        className={line.isPrimary ? 'bg-brand-accent/12' : 'hover:bg-surface-soft/50'}
                      >
                        <td className="px-4 py-3 align-top font-mono font-semibold text-brand-primary sm:px-5">
                          <span className="inline-flex items-center gap-1.5">
                            {line.code}
                            {line.isPrimary ? (
                              <span className="rounded bg-brand-primary px-1.5 py-0.5 font-sans text-[11px] font-semibold text-white">
                                {locale === 'vi' ? 'Chính' : 'Primary'}
                              </span>
                            ) : null}
                          </span>
                        </td>
                        <td className="px-4 py-3 align-top text-text-main sm:px-5">
                          <span className={line.isPrimary ? 'font-semibold text-brand-primary' : ''}>
                            {name}
                          </span>
                          {note && !line.isPrimary ? (
                            <span className="ml-2 inline-block text-xs italic text-text-main/75">
                              ({note})
                            </span>
                          ) : null}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
