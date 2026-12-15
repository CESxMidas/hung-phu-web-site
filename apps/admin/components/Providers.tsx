'use client';

import type { ReactNode } from 'react';
import { MotionConfig } from 'motion/react';
import { Toaster } from 'sonner';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      {children}
      <Toaster richColors position="top-right" closeButton />
    </MotionConfig>
  );
}
