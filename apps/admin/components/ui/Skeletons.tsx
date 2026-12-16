'use client';

import { motion } from 'motion/react';

function ShimmerBlock({ className }: { className: string }) {
  return (
    <motion.div
      aria-hidden="true"
      animate={{ opacity: [0.55, 0.95, 0.55] }}
      transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
      className={`rounded-lg bg-brand-primary/10 ${className}`}
    />
  );
}

export function TableSkeleton({ rows = 5, columns = 5 }: { rows?: number; columns?: number }) {
  return (
    <div
      role="status"
      aria-label="Đang tải dữ liệu"
      className="overflow-hidden rounded-2xl border border-brand-primary/12 bg-surface shadow-sm"
    >
      <div className="flex items-center justify-between gap-4 border-b border-brand-primary/10 bg-surface-soft/70 px-5 py-4">
        <ShimmerBlock className="h-5 w-44" />
        <ShimmerBlock className="h-9 w-32 rounded-xl" />
      </div>
      <div className="divide-y divide-brand-primary/10">
        {Array.from({ length: rows }).map((_, rowIdx) => (
          <div key={rowIdx} className="grid grid-cols-12 items-center gap-4 px-5 py-4">
            <div className="col-span-4 flex items-center gap-3">
              <ShimmerBlock className="h-12 w-16 shrink-0 rounded-lg" />
              <div className="flex-1 space-y-2">
                <ShimmerBlock className="h-4 w-3/4" />
                <ShimmerBlock className="h-3 w-1/2" />
              </div>
            </div>
            {Array.from({ length: Math.max(1, columns - 1) }).map((_, colIdx) => (
              <div
                key={colIdx}
                className={colIdx === columns - 2 ? 'col-span-2 flex justify-end' : 'col-span-2'}
              >
                <ShimmerBlock className="h-4 w-20" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function CardSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div
      role="status"
      aria-label="Đang tải thẻ tổng quan"
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-2xl border border-brand-primary/12 bg-surface p-5 shadow-sm"
        >
          <div className="flex items-center justify-between gap-3">
            <ShimmerBlock className="h-11 w-11 rounded-xl" />
            <ShimmerBlock className="h-5 w-20 rounded-full" />
          </div>
          <ShimmerBlock className="mt-4 h-5 w-2/3" />
          <ShimmerBlock className="mt-2 h-4 w-full" />
          <ShimmerBlock className="mt-1.5 h-4 w-4/5" />
        </div>
      ))}
    </div>
  );
}

export function FormSkeleton({ fields = 5 }: { fields?: number }) {
  return (
    <div
      role="status"
      aria-label="Đang tải biểu mẫu"
      className="space-y-5 rounded-2xl border border-brand-primary/12 bg-surface p-6 shadow-sm"
    >
      <div className="space-y-2 border-b border-brand-primary/10 pb-4">
        <ShimmerBlock className="h-6 w-52" />
        <ShimmerBlock className="h-4 w-80 max-w-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {Array.from({ length: fields }).map((_, idx) => (
          <div key={idx} className={idx === fields - 1 ? 'space-y-2 sm:col-span-2' : 'space-y-2'}>
            <ShimmerBlock className="h-4 w-32" />
            <ShimmerBlock className="h-11 w-full rounded-xl" />
          </div>
        ))}
      </div>
      <div className="flex justify-end gap-3 pt-2">
        <ShimmerBlock className="h-11 w-28 rounded-xl" />
        <ShimmerBlock className="h-11 w-36 rounded-xl" />
      </div>
    </div>
  );
}

export function PageShellSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4 sm:p-6 lg:p-8">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <ShimmerBlock className="h-7 w-56" />
          <ShimmerBlock className="h-4 w-80 max-w-full" />
        </div>
        <ShimmerBlock className="h-11 w-36 rounded-xl" />
      </div>
      <TableSkeleton rows={4} columns={4} />
    </div>
  );
}
