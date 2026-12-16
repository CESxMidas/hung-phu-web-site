'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { AuthUser } from '@hungphu/shared';
import { AdminShell } from '@/components/AdminShell';
import { EcosystemForm } from '@/components/ecosystems/EcosystemForm';
import { FormSkeleton, PageShellSkeleton } from '@/components/ui/Skeletons';
import { ApiError, apiFetch } from '@/lib/api-client';
import { usePageTitle } from '@/lib/use-page-title';

export default function NewEcosystemPage() {
  usePageTitle('Thêm Hệ sinh thái');
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadUser(): Promise<void> {
      try {
        const me = await apiFetch<{ user: AuthUser }>('/auth/me');
        if (!active) {
          return;
        }
        if (me.user.role !== 'ADMIN' && !me.user.permissions.includes('MANAGE_BRANDS')) {
          router.replace('/dashboard');
          return;
        }
        setUser(me.user);
      } catch (error) {
        if (!active) {
          return;
        }
        if (error instanceof ApiError && error.status === 401) {
          router.replace('/login');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadUser();
    return () => {
      active = false;
    };
  }, [router]);

  if (loading && !user) {
    return <PageShellSkeleton />;
  }

  if (!user) {
    return null;
  }

  return (
    <AdminShell user={user}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-brand-primary">Thêm Hệ sinh thái mới</h1>
          <p className="mt-1 text-sm text-text-main/75">
            Đường dẫn (slug) sẽ tự sinh không dấu theo Tên tiếng Việt, bạn có thể chỉnh tay nếu muốn.
          </p>
        </div>

        {loading ? <FormSkeleton fields={6} /> : <EcosystemForm mode="create" />}
      </div>
    </AdminShell>
  );
}
