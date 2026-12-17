'use client';

import type { ReactNode } from 'react';
import { MotionConfig } from 'motion/react';
import { Toaster } from 'sonner';
import { DesktopOnlyGate } from '@/components/DesktopOnlyGate';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <DesktopOnlyGate>{children}</DesktopOnlyGate>
      <Toaster richColors position="top-right" closeButton />
    </MotionConfig>
  );
}
