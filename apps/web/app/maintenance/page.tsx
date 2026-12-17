import type { Metadata } from 'next';
import Image from 'next/image';
import { Wrench } from 'lucide-react';
import { SITE_PLACEHOLDER_CONFIG } from '@hungphu/shared';
import { MaintenanceReloadButton } from '@/src/components/MaintenanceReloadButton';

export const metadata: Metadata = {
  title: `Bảo trì hệ thống | ${SITE_PLACEHOLDER_CONFIG.companyNameVi}`,
  description:
    'Hệ thống website Hưng Phú đang bảo trì nâng cấp định kỳ. Vui lòng quay lại sau ít phút.',
  robots: {
    index: false,
    follow: false,
  },
};

export default function MaintenancePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-surface-soft px-4 py-12">
      <section className="w-full max-w-xl overflow-hidden rounded-3xl border border-brand-accent/35 bg-surface shadow-lg">
        <div className="h-1.5 w-full bg-gradient-to-r from-brand-primary via-brand-accent to-brand-primary" />

        <div className="p-6 text-center sm:p-10">
          <div className="mx-auto inline-flex items-center gap-3 rounded-2xl border border-brand-primary/12 bg-surface px-4 py-2.5 shadow-sm">
            <Image
              src="/images/hung-phu-logo.webp"
              alt={SITE_PLACEHOLDER_CONFIG.companyNameVi}
              width={48}
              height={48}
              priority
              className="h-12 w-12 shrink-0 object-contain"
            />
            <div className="text-left">
              <p className="text-base font-bold tracking-wide text-brand-primary">HƯNG PHÚ</p>
              <p className="text-xs font-medium text-text-main/70">
                {SITE_PLACEHOLDER_CONFIG.sloganVi}
              </p>
            </div>
          </div>

          <div className="mx-auto mt-7 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-primary/10 text-brand-primary">
            <Wrench className="h-7 w-7" aria-hidden="true" />
          </div>

          <h1 className="mt-5 text-2xl font-bold tracking-tight text-brand-primary sm:text-3xl">
            Hệ thống đang bảo trì nâng cấp
          </h1>
          <p className="mt-1.5 text-sm font-semibold text-brand-secondary">
            Scheduled System Maintenance
          </p>

          <p className="mt-4 text-sm leading-relaxed text-text-main/85 sm:text-base">
            Website hệ sinh thái Hưng Phú đang được nâng cấp để phục vụ cư dân và quý khách tốt hơn.
            Vui lòng quay lại sau ít phút.
          </p>
          <p className="mt-2 text-xs leading-relaxed text-text-main/65 sm:text-sm">
            We are performing scheduled updates to improve your experience. Please check back
            shortly.
          </p>

          <div className="mt-7 flex justify-center">
            <MaintenanceReloadButton />
          </div>
        </div>
      </section>
    </main>
  );
}
