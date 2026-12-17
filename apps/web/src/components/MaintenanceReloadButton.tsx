'use client';

import { RefreshCw } from 'lucide-react';

export function MaintenanceReloadButton() {
  return (
    <button
      type="button"
      onClick={() => window.location.reload()}
      className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-primary px-6 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
    >
      <RefreshCw className="h-4 w-4" aria-hidden="true" />
      <span>Tải lại trang / Reload page</span>
    </button>
  );
}
