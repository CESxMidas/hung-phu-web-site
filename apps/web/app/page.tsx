import { SITE_PLACEHOLDER_CONFIG } from '@hungphu/shared';
import { Button } from '@hungphu/ui';

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-6 px-4 py-12">
      <div className="rounded-2xl bg-surface p-8 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-wide text-brand-primary">
          {SITE_PLACEHOLDER_CONFIG.sloganVi}
        </p>
        <h1 className="mt-2 text-2xl font-bold text-text-main sm:text-3xl">
          {SITE_PLACEHOLDER_CONFIG.companyNameVi}
        </h1>
        <p className="mt-3 text-base text-text-main/80">
          Hệ sinh thái Hưng Phú: Cà phê Lomora, Siêu thị EcoMax Hưng Phú, Gà rán Five Star, Tiệc
          cưới.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button variant="primary">Khám phá hệ sinh thái</Button>
          <Button variant="outline">Liên hệ</Button>
        </div>
      </div>
    </main>
  );
}
