'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { type FormEvent, useEffect, useState } from 'react';
import { type AuthUser, type Brand, UpdateBrandRequestSchema } from '@hungphu/shared';
import { Button } from '@hungphu/ui';
import { AdminShell } from '@/components/AdminShell';
import { ApiError, apiFetch } from '@/lib/api-client';

export default function AdminBrandEditPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const brandId = params.id;

  const [user, setUser] = useState<AuthUser | null>(null);
  const [brandSlug, setBrandSlug] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [notFoundError, setNotFoundError] = useState<string | null>(null);

  const [nameVi, setNameVi] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [descriptionVi, setDescriptionVi] = useState('');
  const [descriptionEn, setDescriptionEn] = useState('');
  const [externalUrl, setExternalUrl] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [sortOrder, setSortOrder] = useState(0);

  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadBrand(): Promise<void> {
      try {
        const me = await apiFetch<{ user: AuthUser }>('/auth/me');
        if (!active) {
          return;
        }
        setUser(me.user);

        const brands = await apiFetch<Brand[]>('/admin/brands');
        if (!active) {
          return;
        }

        const target = brands.find((item) => item.id === brandId);
        if (!target) {
          setNotFoundError('Không tìm thấy thương hiệu theo mã được yêu cầu.');
          return;
        }

        setBrandSlug(target.slug);
        setNameVi(target.nameVi);
        setNameEn(target.nameEn);
        setDescriptionVi(target.descriptionVi);
        setDescriptionEn(target.descriptionEn);
        setExternalUrl(target.externalUrl ?? '');
        setLogoUrl(target.logoUrl ?? '');
        setIsActive(target.isActive);
        setSortOrder(target.sortOrder);
      } catch (error) {
        if (!active) {
          return;
        }
        if (error instanceof ApiError && error.status === 401) {
          router.replace('/login');
          return;
        }
        setErrorMessage(error instanceof Error ? error.message : 'Không thể tải dữ liệu thương hiệu.');
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadBrand();
    return () => {
      active = false;
    };
  }, [brandId, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const payload = {
      nameVi,
      nameEn,
      descriptionVi,
      descriptionEn,
      externalUrl: externalUrl.trim() === '' ? null : externalUrl.trim(),
      logoUrl: logoUrl.trim() === '' ? null : logoUrl.trim(),
      isActive,
      sortOrder: Number(sortOrder),
    };

    const parsed = UpdateBrandRequestSchema.safeParse(payload);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0];
      setErrorMessage(firstIssue?.message ?? 'Dữ liệu nhập chưa hợp lệ.');
      return;
    }

    setSaving(true);
    try {
      const updated = await apiFetch<Brand>(`/admin/brands/${brandId}`, {
        method: 'PATCH',
        body: JSON.stringify(parsed.data),
      });
      setNameVi(updated.nameVi);
      setNameEn(updated.nameEn);
      setDescriptionVi(updated.descriptionVi);
      setDescriptionEn(updated.descriptionEn);
      setExternalUrl(updated.externalUrl ?? '');
      setLogoUrl(updated.logoUrl ?? '');
      setIsActive(updated.isActive);
      setSortOrder(updated.sortOrder);
      setSuccessMessage('Đã lưu thay đổi thương hiệu.');
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        router.replace('/login');
        return;
      }
      setErrorMessage(error instanceof Error ? error.message : 'Lưu thất bại.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-12">
        <p className="text-sm text-text-main">Đang tải thông tin thương hiệu...</p>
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
          <h1 className="text-2xl font-bold text-brand-primary">Chỉnh sửa thương hiệu</h1>
          {brandSlug ? (
            <p className="mt-1 text-sm text-brand-secondary">
              Slug: <code className="font-mono">{brandSlug}</code>
            </p>
          ) : null}
        </div>
        <Link
          href="/brands"
          className="inline-flex min-h-11 items-center rounded-lg border border-brand-primary px-4 py-2 text-sm font-medium text-brand-primary hover:bg-surface"
        >
          Quay lại danh sách
        </Link>
      </div>

      {notFoundError ? (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-red-300 bg-red-50 p-5 text-sm text-red-800"
        >
          {notFoundError}
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="mt-6 space-y-5 rounded-2xl border border-brand-primary/15 bg-surface p-5 shadow-sm sm:p-6"
          noValidate
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="nameVi" className="block text-sm font-medium text-text-main">
                Tên tiếng Việt
              </label>
              <input
                id="nameVi"
                type="text"
                required
                value={nameVi}
                onChange={(event) => setNameVi(event.target.value)}
                className="mt-1.5 min-h-11 w-full rounded-lg border border-text-main/25 bg-surface px-3.5 py-2 text-sm text-text-main focus:border-brand-primary focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="nameEn" className="block text-sm font-medium text-text-main">
                Tên tiếng Anh
              </label>
              <input
                id="nameEn"
                type="text"
                required
                value={nameEn}
                onChange={(event) => setNameEn(event.target.value)}
                className="mt-1.5 min-h-11 w-full rounded-lg border border-text-main/25 bg-surface px-3.5 py-2 text-sm text-text-main focus:border-brand-primary focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="descriptionVi" className="block text-sm font-medium text-text-main">
                Mô tả tiếng Việt
              </label>
              <textarea
                id="descriptionVi"
                rows={4}
                value={descriptionVi}
                onChange={(event) => setDescriptionVi(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-text-main/25 bg-surface px-3.5 py-2.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="descriptionEn" className="block text-sm font-medium text-text-main">
                Mô tả tiếng Anh
              </label>
              <textarea
                id="descriptionEn"
                rows={4}
                value={descriptionEn}
                onChange={(event) => setDescriptionEn(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-text-main/25 bg-surface px-3.5 py-2.5 text-sm text-text-main focus:border-brand-primary focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="externalUrl" className="block text-sm font-medium text-text-main">
                Liên kết ngoài (tùy chọn)
              </label>
              <input
                id="externalUrl"
                type="url"
                value={externalUrl}
                onChange={(event) => setExternalUrl(event.target.value)}
                placeholder="https://..."
                className="mt-1.5 min-h-11 w-full rounded-lg border border-text-main/25 bg-surface px-3.5 py-2 text-sm text-text-main focus:border-brand-primary focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="logoUrl" className="block text-sm font-medium text-text-main">
                URL Logo (tùy chọn)
              </label>
              <input
                id="logoUrl"
                type="url"
                value={logoUrl}
                onChange={(event) => setLogoUrl(event.target.value)}
                placeholder="https://..."
                className="mt-1.5 min-h-11 w-full rounded-lg border border-text-main/25 bg-surface px-3.5 py-2 text-sm text-text-main focus:border-brand-primary focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
            <div>
              <label htmlFor="sortOrder" className="block text-sm font-medium text-text-main">
                Thứ tự hiển thị
              </label>
              <input
                id="sortOrder"
                type="number"
                min={0}
                value={sortOrder}
                onChange={(event) => setSortOrder(Number(event.target.value))}
                className="mt-1.5 min-h-11 w-full rounded-lg border border-text-main/25 bg-surface px-3.5 py-2 text-sm text-text-main focus:border-brand-primary focus:outline-none"
              />
            </div>

            <label className="inline-flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-text-main/15 px-3.5 py-2">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(event) => setIsActive(event.target.checked)}
                className="h-5 w-5 accent-brand-primary"
              />
              <span className="text-sm font-medium text-text-main">
                Hiển thị thương hiệu trên website công khai
              </span>
            </label>
          </div>

          {errorMessage ? (
            <div
              role="alert"
              className="rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
            >
              {errorMessage}
            </div>
          ) : null}

          {successMessage ? (
            <div
              role="status"
              className="rounded-lg border border-brand-primary/30 bg-brand-primary/10 px-3.5 py-2.5 text-sm font-medium text-brand-primary"
            >
              {successMessage}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Button type="submit" disabled={saving}>
              {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
            </Button>
            <Link
              href="/brands"
              className="inline-flex min-h-11 items-center rounded-lg px-4 py-2 text-sm font-medium text-text-main hover:bg-surface-soft"
            >
              Hủy
            </Link>
          </div>
        </form>
      )}
    </AdminShell>
  );
}
