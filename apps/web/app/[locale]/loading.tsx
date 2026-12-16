export default function LocaleLoading() {
  return (
    <div
      role="status"
      aria-label="Đang tải trang"
      className="mx-auto w-full max-w-7xl animate-pulse space-y-10 px-4 py-10 sm:px-6 lg:px-8"
    >
      <div className="h-72 w-full rounded-3xl bg-brand-primary/10 sm:h-96" />

      <div className="space-y-3">
        <div className="h-8 w-64 rounded-xl bg-brand-primary/12" />
        <div className="h-4 w-96 max-w-full rounded-lg bg-brand-primary/8" />
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="overflow-hidden rounded-2xl border border-brand-primary/10 bg-surface"
          >
            <div className="aspect-[4/3] w-full bg-brand-primary/10" />
            <div className="space-y-3 p-5">
              <div className="h-5 w-3/4 rounded-lg bg-brand-primary/12" />
              <div className="h-4 w-full rounded-lg bg-brand-primary/8" />
              <div className="h-4 w-2/3 rounded-lg bg-brand-primary/8" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
