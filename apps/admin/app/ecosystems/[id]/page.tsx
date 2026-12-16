'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { AuthUser, Brand } from '@hungphu/shared';
import { AdminShell } from '@/components/AdminShell';
import { EcosystemForm } from '@/components/ecosystems/EcosystemForm';
import { FormSkeleton, PageShellSkeleton } from '@/components/ui/Skeletons';
import { ApiError, apiFetch } from '@/lib/api-client';
import { usePageTitle } from '@/lib/use-page-title';

export default function EditEcosystemPage() {
  usePageTitle('Chỉnh sửa Hệ sinh thái');
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [item, setItem] = useState<Brand | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadData(): Promise<void> {
      try {
        const me = await apiFetch<{ user: AuthUser }>('/auth/me');
        if (!active) {
          return;
        }
        setUser(me.user);

        if (me.user.role !== 'ADMIN' && !me.user.permissions.includes('MANAGE_BRANDS')) {
          setErrorMessage('Bạn không có quyền chỉnh sửa Hệ sinh thái.');
          return;
        }

        const brands = await apiFetch<Brand[]>('/admin/brands');
        if (!active) {
          return;
        }
        const found = brands.find((entry) => entry.id === params.id);
        if (!found) {
          setErrorMessage('Không tìm thấy Hệ sinh thái cần chỉnh sửa.');
          return;
        }
        setItem(found);
      } catch (error) {
        if (!active) {
          return;
        }
        if (error instanceof ApiError && error.status === 401) {
          router.replace('/login');
          return;
        }
        setErrorMessage(
          error instanceof ApiError ? error.message : 'Không thể tải dữ liệu Hệ sinh thái.'
        );
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadData();
    return () => {
      active = false;
    };
  }, [params.id, router]);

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
          <h1 className="text-2xl font-bold text-brand-primary">Chỉnh sửa Hệ sinh thái</h1>
          <p className="mt-1 text-sm text-text-main/75">
            Cập nhật thông tin song ngữ, ảnh đại diện 4:3 hoặc trạng thái hiển thị.
          </p>
        </div>

        {loading ? (
          <FormSkeleton fields={6} />
        ) : errorMessage || !item ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
            <p>{errorMessage ?? 'Không tìm thấy dữ liệu.'}</p>
            <Link
              href="/ecosystems"
              className="mt-3 inline-flex min-h-11 items-center font-semibold text-brand-primary underline"
            >
              Quay lại danh sách Hệ sinh thái
            </Link>
          </div>
        ) : (
          <EcosystemForm mode="edit" initialData={item} />
        )}
      </div>
    </AdminShell>
  );
}
