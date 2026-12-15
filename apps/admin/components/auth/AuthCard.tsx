'use client';

import type { ReactNode } from 'react';
import { motion } from 'motion/react';

interface AuthCardProps {
  title: string;
  subtitle?: string;
  shakeKey?: number;
  children: ReactNode;
}

export function AuthCard({ title, subtitle, shakeKey = 0, children }: AuthCardProps) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
      <motion.div
        key={shakeKey}
        initial={shakeKey > 0 ? { x: 0 } : { opacity: 0, y: 12 }}
        animate={
          shakeKey > 0
            ? { x: [0, -8, 8, -6, 6, -3, 3, 0], opacity: 1, y: 0 }
            : { opacity: 1, y: 0 }
        }
        transition={{ duration: shakeKey > 0 ? 0.35 : 0.25, ease: 'easeOut' }}
        className="rounded-2xl border border-brand-primary/15 bg-surface p-6 shadow-sm sm:p-8"
      >
        <p className="text-xs font-semibold uppercase tracking-wide text-brand-secondary">
          Hưng Phú CMS
        </p>
        <h1 className="mt-1 text-2xl font-bold text-brand-primary">{title}</h1>
        {subtitle ? <p className="mt-1.5 text-sm text-text-main/80">{subtitle}</p> : null}

        <div className="mt-6">{children}</div>
      </motion.div>
    </main>
  );
}
