'use client';

import {
  ArrowRight,
  Briefcase,
  Calendar,
  CheckCircle2,
  ChevronDown,
  MapPin,
  Users,
} from 'lucide-react';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import type { JobEmploymentType, JobPosting, Locale } from '@hungphu/shared';
import { JobApplyModal } from '@/src/components/JobApplyModal';
import { PalmCornerAccent, PalmSectionDivider } from '@/src/components/PalmMotif';
import { SafeBrandImage } from '@/src/components/SafeBrandImage';
import { getDictionary } from '@/src/i18n/dictionaries';
import { getContactPath } from '@/src/i18n/routes';

interface CareersPageViewProps {
  locale: Locale;
  jobs: JobPosting[];
  unavailable: boolean;
}

type EmploymentFilter = 'ALL' | JobEmploymentType;

function formatEmploymentType(
  type: JobEmploymentType,
  dict: ReturnType<typeof getDictionary>['careers']
): string {
  switch (type) {
    case 'FULL_TIME':
      return dict.fullTime;
    case 'PART_TIME':
      return dict.partTime;
    case 'INTERNSHIP':
      return dict.internship;
  }
}

function formatDeadline(deadline: Date | string | null | undefined, locale: Locale): string | null {
  if (!deadline) {
    return null;
  }
  const date = new Date(deadline);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return new Intl.DateTimeFormat(locale === 'vi' ? 'vi-VN' : 'en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(date);
}

export function CareersPageView({ locale, jobs, unavailable }: CareersPageViewProps) {
  const dict = getDictionary(locale).careers;

  const [selectedDepartment, setSelectedDepartment] = useState('ALL');
  const [selectedType, setSelectedType] = useState<EmploymentFilter>('ALL');
  const [expandedJobIds, setExpandedJobIds] = useState<Record<string, boolean>>({});
  const [applyTarget, setApplyTarget] = useState<JobPosting | null>(null);

  const departments = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const job of jobs) {
      const dept = locale === 'vi' ? job.departmentVi : job.departmentEn;
      if (dept && !seen.has(dept)) {
        seen.add(dept);
        list.push(dept);
      }
    }
    return list;
  }, [jobs, locale]);

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      const dept = locale === 'vi' ? job.departmentVi : job.departmentEn;
      const matchesDept = selectedDepartment === 'ALL' || dept === selectedDepartment;
      const matchesType = selectedType === 'ALL' || job.employmentType === selectedType;
      return matchesDept && matchesType;
    });
  }, [jobs, locale, selectedDepartment, selectedType]);

  function toggleJobDetails(jobId: string): void {
    setExpandedJobIds((prev) => ({ ...prev, [jobId]: !prev[jobId] }));
  }

  return (
    <main className="bg-surface text-text-main">
      {/* Phần 1: Giới thiệu tuyển dụng (Editorial Split Header nền sáng Ivory) */}
      <section className="relative overflow-hidden border-b border-brand-primary/12 bg-gradient-to-br from-surface-soft via-brand-sand to-brand-jade/45 py-10 sm:py-14 lg:py-16">
        <PalmCornerAccent position="top-right" tone="emerald" size="lg" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
            <div className="min-w-0 lg:col-span-7">
              <div className="flex items-center gap-3">
                <span className="h-1 w-12 rounded-full bg-gradient-to-r from-brand-accent to-brand-leaf" aria-hidden="true" />
                <span className="rounded-full bg-brand-jade px-3 py-0.5 text-xs font-semibold text-brand-primary">
                  {dict.heroTagline}
                </span>
              </div>

              <h1 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-brand-primary sm:text-4xl lg:text-5xl">
                {dict.heroTitle}
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-text-main/85 sm:text-base">
                {dict.heroSubtitle}
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <a
                  href="#vi-tri-dang-tuyen"
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-brand-primary to-brand-leaf px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-all hover:opacity-95 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
                >
                  <span>{dict.heroCta}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>

                <Link
                  href={getContactPath(locale)}
                  className="inline-flex min-h-11 items-center rounded-xl border border-brand-primary/25 bg-surface px-5 py-2.5 text-sm font-semibold text-brand-primary transition-colors hover:bg-surface-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
                >
                  {dict.heroSecondaryCta}
                </Link>
              </div>
            </div>

            <div className="min-w-0 lg:col-span-5">
              <div className="group overflow-hidden rounded-2xl border border-brand-primary/15 bg-surface p-2 shadow-md">
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl bg-surface-soft">
                  <SafeBrandImage
                    src="/images/careers-hero.jpg"
                    alt={dict.heroImageAlt}
                    priority
                    sizes="(max-width: 1024px) 100vw, 42vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Phần 2: Các vị trí đang tuyển */}
      <section
        id="vi-tri-dang-tuyen"
        className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <div className="mb-3 h-1 w-10 rounded-full bg-brand-accent" aria-hidden="true" />
            <h2 className="text-2xl font-bold tracking-tight text-brand-primary sm:text-3xl">
              {dict.jobsTitle}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-text-main/80 sm:text-base">
              {dict.jobsSubtitle}
            </p>
          </div>
        </div>

        {unavailable ? (
          <div className="mt-8 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm text-amber-900">
            {dict.unavailableNotice}
          </div>
        ) : (
          <>
            {/* Bộ lọc theo bộ phận và hình thức */}
            <div className="mt-7 flex flex-col gap-4 rounded-2xl border border-brand-primary/15 bg-surface-soft/55 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { key: 'ALL', label: dict.allTypes },
                    { key: 'FULL_TIME', label: dict.fullTime },
                    { key: 'PART_TIME', label: dict.partTime },
                    { key: 'INTERNSHIP', label: dict.internship },
                  ] as const
                ).map((option) => {
                  const active = selectedType === option.key;
                  return (
                    <button
                      key={option.key}
                      type="button"
                      onClick={() => setSelectedType(option.key)}
                      aria-pressed={active}
                      className={`inline-flex min-h-11 cursor-pointer items-center rounded-xl px-4 text-xs font-semibold transition-colors sm:text-sm ${
                        active
                          ? 'bg-brand-primary text-white shadow-xs'
                          : 'border border-brand-primary/20 bg-surface text-text-main hover:bg-surface-soft'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2.5">
                <label
                  htmlFor="careers-dept-filter"
                  className="shrink-0 text-xs font-semibold text-brand-primary sm:text-sm"
                >
                  {dict.departmentFilterLabel}:
                </label>
                <select
                  id="careers-dept-filter"
                  value={selectedDepartment}
                  onChange={(event) => setSelectedDepartment(event.target.value)}
                  className="min-h-11 min-w-[180px] cursor-pointer rounded-xl border border-brand-primary/20 bg-surface px-3 text-sm text-text-main focus:border-brand-primary focus:outline-2 focus:outline-brand-primary/40"
                >
                  <option value="ALL">{dict.allDepartments}</option>
                  {departments.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {filteredJobs.length === 0 ? (
              <div className="mt-8 rounded-2xl border border-brand-primary/15 bg-surface-soft/50 p-8 text-center">
                <Briefcase
                  className="mx-auto h-10 w-10 text-brand-primary/60"
                  aria-hidden="true"
                />
                <h3 className="mt-3 text-lg font-bold text-brand-primary">{dict.emptyTitle}</h3>
                <p className="mx-auto mt-1.5 max-w-lg text-sm text-text-main/80">
                  {dict.emptySubtitle}
                </p>
                <Link
                  href={getContactPath(locale)}
                  className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-brand-primary/90"
                >
                  <span>{dict.emptyCta}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            ) : (
              <div className="mt-7 space-y-5">
                {filteredJobs.map((job) => {
                  const title = locale === 'vi' ? job.titleVi : job.titleEn;
                  const department = locale === 'vi' ? job.departmentVi : job.departmentEn;
                  const location = locale === 'vi' ? job.locationVi : job.locationEn;
                  const salary =
                    (locale === 'vi' ? job.salaryRangeVi : job.salaryRangeEn)?.trim() ||
                    dict.salaryNegotiable;
                  const summary = locale === 'vi' ? job.summaryVi : job.summaryEn;
                  const description = locale === 'vi' ? job.descriptionVi : job.descriptionEn;
                  const requirements = locale === 'vi' ? job.requirementsVi : job.requirementsEn;
                  const benefits = locale === 'vi' ? job.benefitsVi : job.benefitsEn;
                  const deadlineText = formatDeadline(job.deadline, locale);
                  const isExpanded = Boolean(expandedJobIds[job.id]);

                  return (
                    <article
                      key={job.id}
                      className="hp-card-lift rounded-2xl border border-brand-primary/18 bg-surface p-5 shadow-xs hover:border-brand-leaf/40 hover:shadow-md sm:p-6"
                    >
                      <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
                        {job.thumbnailUrl ? (
                          <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl border border-brand-primary/12 bg-surface-soft sm:w-52">
                            <SafeBrandImage
                              src={job.thumbnailUrl}
                              alt={title}
                              sizes="(max-width: 640px) 100vw, 208px"
                              className="object-cover"
                            />
                          </div>
                        ) : null}

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center rounded-full bg-brand-accent px-3 py-0.5 text-xs font-semibold text-brand-primary">
                              {department}
                            </span>
                            <span className="inline-flex items-center rounded-full bg-brand-primary/10 px-3 py-0.5 text-xs font-semibold text-brand-primary">
                              {formatEmploymentType(job.employmentType, dict)}
                            </span>
                            <span className="inline-flex items-center rounded-full border border-brand-primary/18 bg-surface-soft px-3 py-0.5 text-xs font-semibold text-brand-primary">
                              {salary}
                            </span>
                          </div>

                          <h3 className="mt-3 text-xl font-bold text-brand-primary">{title}</h3>
                          <p className="mt-2 text-sm leading-relaxed text-text-main/85">{summary}</p>

                          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-text-main/80 sm:text-sm">
                            <span className="inline-flex items-center gap-1.5">
                              <MapPin className="h-4 w-4 shrink-0 text-brand-primary" aria-hidden="true" />
                              <span>{location}</span>
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <Users className="h-4 w-4 shrink-0 text-brand-primary" aria-hidden="true" />
                              <span>
                                {dict.quantityPrefix} {job.quantity} {dict.quantitySuffix}
                              </span>
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <Calendar className="h-4 w-4 shrink-0 text-brand-primary" aria-hidden="true" />
                              <span>
                                {deadlineText
                                  ? `${dict.deadlineLabel}: ${deadlineText}`
                                  : dict.noDeadlineLabel}
                              </span>
                            </span>
                          </div>

                          <div className="mt-5 flex flex-wrap items-center gap-3">
                            <button
                              type="button"
                              onClick={() => setApplyTarget(job)}
                              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-brand-primary px-5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-brand-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
                            >
                              <span>{dict.applyNow}</span>
                              <ArrowRight className="h-4 w-4" aria-hidden="true" />
                            </button>

                            <button
                              type="button"
                              onClick={() => toggleJobDetails(job.id)}
                              aria-expanded={isExpanded}
                              aria-controls={`job-details-${job.id}`}
                              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-brand-primary/20 bg-surface-soft/60 px-4 text-sm font-semibold text-brand-primary transition-colors hover:bg-surface-soft"
                            >
                              <span>{isExpanded ? dict.hideDetails : dict.viewDetails}</span>
                              <ChevronDown
                                className={`h-4 w-4 transition-transform duration-200 motion-reduce:transition-none ${
                                  isExpanded ? 'rotate-180' : ''
                                }`}
                                aria-hidden="true"
                              />
                            </button>
                          </div>

                          {isExpanded ? (
                            <div
                              id={`job-details-${job.id}`}
                              className="mt-5 grid gap-5 border-t border-brand-primary/12 pt-5 md:grid-cols-3"
                            >
                              <div>
                                <h4 className="text-sm font-bold text-brand-primary">
                                  {dict.descriptionHeading}
                                </h4>
                                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-text-main/85">
                                  {description}
                                </p>
                              </div>
                              <div>
                                <h4 className="text-sm font-bold text-brand-primary">
                                  {dict.requirementsHeading}
                                </h4>
                                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-text-main/85">
                                  {requirements}
                                </p>
                              </div>
                              <div>
                                <h4 className="text-sm font-bold text-brand-primary">
                                  {dict.benefitsHeading}
                                </h4>
                                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-text-main/85">
                                  {benefits}
                                </p>
                              </div>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </section>

      {/* Phần 3: Quy trình ứng tuyển (4 bước tuần tự) */}
      <section className="relative overflow-hidden border-y border-brand-primary/12 bg-gradient-to-br from-surface-soft via-brand-sand to-brand-jade/30 py-14 sm:py-16">
        <PalmCornerAccent position="bottom-right" tone="gold" size="md" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <div className="mb-3 h-1 w-10 rounded-full bg-brand-accent" aria-hidden="true" />
            <h2 className="text-2xl font-bold tracking-tight text-brand-primary sm:text-3xl">
              {dict.processTitle}
            </h2>
            <p className="mt-2 text-sm text-text-main/80 sm:text-base">{dict.processSubtitle}</p>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {dict.processSteps.map((step) => (
              <div
                key={step.number}
                className="hp-card-lift flex flex-col rounded-2xl border border-brand-primary/15 bg-surface p-5 shadow-2xs hover:border-brand-accent"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-primary to-brand-leaf text-sm font-bold text-white shadow-xs">
                  {step.number}
                </span>
                <h3 className="mt-4 text-base font-bold text-brand-primary">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-text-main/85">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Phần 4: Đồng hành cùng Công ty (Môi trường & Phúc lợi) */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
          <div className="min-w-0 lg:col-span-6">
            <div className="mb-3 h-1 w-10 rounded-full bg-brand-accent" aria-hidden="true" />
            <h2 className="text-2xl font-bold tracking-tight text-brand-primary sm:text-3xl">
              {dict.accompanyTitle}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-text-main/80 sm:text-base">
              {dict.accompanySubtitle}
            </p>

            <ul className="mt-6 space-y-3.5 text-sm leading-relaxed text-text-main sm:text-base">
              {dict.accompanyPoints.map((point, index) => (
                <li key={index} className="flex items-start gap-3">
                  <CheckCircle2
                    className="mt-1 h-5 w-5 shrink-0 text-brand-leaf"
                    aria-hidden="true"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="min-w-0 lg:col-span-6">
            <div className="group overflow-hidden rounded-2xl border border-brand-primary/15 bg-surface-soft p-2 shadow-md">
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl">
                <SafeBrandImage
                  src="/images/careers-culture.jpg"
                  alt={dict.accompanyImageAlt}
                  sizes="(max-width: 1024px) 100vw, 48vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <PalmSectionDivider className="py-1" />

      {/* Phần 5: Phát triển cùng Công ty (Cơ hội nghề nghiệp & Thăng tiến) */}
      <section className="relative overflow-hidden bg-gradient-to-br from-surface-soft/55 via-brand-sand to-brand-jade/30 py-14 sm:py-16">
        <PalmCornerAccent position="bottom-left" tone="emerald" size="md" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
            <div className="order-2 min-w-0 lg:order-1 lg:col-span-6">
              <div className="group overflow-hidden rounded-2xl border border-brand-primary/15 bg-surface p-2 shadow-md">
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl">
                  <SafeBrandImage
                    src="/images/careers-growth.jpg"
                    alt={dict.growImageAlt}
                    sizes="(max-width: 1024px) 100vw, 48vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
                  />
                </div>
              </div>
            </div>

            <div className="order-1 min-w-0 lg:order-2 lg:col-span-6">
              <div className="mb-3 h-1 w-10 rounded-full bg-brand-accent" aria-hidden="true" />
              <h2 className="text-2xl font-bold tracking-tight text-brand-primary sm:text-3xl">
                {dict.growTitle}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-text-main/80 sm:text-base">
                {dict.growSubtitle}
              </p>

              <ul className="mt-6 space-y-3.5 text-sm leading-relaxed text-text-main sm:text-base">
                {dict.growPoints.map((point, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <CheckCircle2
                      className="mt-1 h-5 w-5 shrink-0 text-brand-secondary"
                      aria-hidden="true"
                    />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-7">
                <a
                  href="#vi-tri-dang-tuyen"
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-primary px-6 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-brand-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
                >
                  <span>{dict.heroCta}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {applyTarget ? (
        <JobApplyModal
          key={applyTarget.id}
          job={applyTarget}
          locale={locale}
          onClose={() => setApplyTarget(null)}
        />
      ) : null}
    </main>
  );
}
