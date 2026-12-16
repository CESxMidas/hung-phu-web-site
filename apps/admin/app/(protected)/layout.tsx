'use client';

import type { ReactNode } from 'react';
import { AdminSessionProvider, useAdminSessionState } from '@/components/AdminSessionProvider';
import { AdminShell } from '@/components/AdminShell';
import { PageShellSkeleton } from '@/components/ui/Skeletons';

function ProtectedShell({ children }: { children: ReactNode }) {
  const { user, loading } = useAdminSessionState();

  if (loading) {
    return <PageShellSkeleton />;
  }

  if (!user) {
    return null;
  }

  return <AdminShell user={user}>{children}</AdminShell>;
}

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return (
    <AdminSessionProvider>
      <ProtectedShell>{children}</ProtectedShell>
    </AdminSessionProvider>
  );
}
