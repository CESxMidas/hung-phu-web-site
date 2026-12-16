'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { AuthUser, Brand } from '@hungphu/shared';
import { AdminShell } from '@/components/AdminShell';
import { ApiError, apiFetch } from '@/lib/api-client';

export default function AdminBrandsPage() {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [brands, setBrands] = useState<Brand[]>([]);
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

        const brandList = await apiFetch<Brand[]>('/admin/brands');
        if (active) {
          setBrands(brandList);
        }
      } catch (error) {
        if (!active) {
          return;
        }
        if (error instanceof ApiError && error.status === 401) {
          router.replace('/login');
          return;
        }
        setErrorMessage(
          error instanceof Error ? error.message : 'Không thể tải danh sách thương hiệu.'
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
  }, [router]);

  if (loading) {
    return (
      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-12">
        <p className="text-sm text-text-main">Đang tải dữ liệu thương hiệu...</p>
      </main>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <AdminShell user={user}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-brand-primary">Quản lý thương hiệu</h1>
          <p className="mt-1 text-sm text-text-main/80">
            Cập nhật thông tin song ngữ Việt / Anh và thứ tự hiển thị của các thương hiệu.
          </p>
        </div>
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {errorMessage}
        </div>
      ) : null}

      <div className="mt-6 grid gap-4">
        {brands.map((brand) => (
          <article
            key={brand.id}
            className="flex flex-col justify-between gap-4 rounded-xl border border-brand-primary/15 bg-surface p-4 shadow-sm sm:flex-row sm:items-center sm:p-5"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold text-text-main">{brand.nameVi}</h2>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    brand.isActive
                      ? 'bg-brand-primary/10 text-brand-primary'
                      : 'bg-text-main/10 text-text-main'
                  }`}
                >
                  {brand.isActive ? 'Đang hiển thị' : 'Đang ẩn'}
                </span>
              </div>
              <p className="text-sm text-brand-secondary">{brand.nameEn}</p>
              <p className="text-xs text-text-main/70">
                Slug: <code className="font-mono">{brand.slug}</code> · Thứ tự: {brand.sortOrder}
              </p>
            </div>

            <Link
              href={`/brands/${brand.id}`}
              className="inline-flex min-h-11 items-center justify-center rounded-lg bg-brand-primary px-5 py-2.5 text-sm font-medium text-surface transition-opacity hover:opacity-90"
            >
              Chỉnh sửa
            </Link>
          </article>
        ))}

        {brands.length === 0 && !errorMessage ? (
          <p className="rounded-xl bg-surface p-6 text-center text-sm text-text-main/80">
            Chưa có thương hiệu nào trong hệ thống.
          </p>
        ) : null}
      </div>
    </AdminShell>
  );
}
