'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { Banner } from '@hungphu/shared';
import { BannerForm } from '@/components/banners/BannerForm';
import { FormSkeleton } from '@/components/ui/Skeletons';
import { ApiError, apiFetch } from '@/lib/api-client';
import { usePageTitle } from '@/lib/use-page-title';

export default function EditBannerPage() {
  usePageTitle('Chỉnh sửa Banner');
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [item, setItem] = useState<Banner | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function loadData(): Promise<void> {
      try {
        const list = await apiFetch<Banner[]>('/admin/banners');
        if (!active) {
          return;
        }
        const found = list.find((entry) => entry.id === params.id);
        if (!found) {
          setErrorMessage('Không tìm thấy Banner cần chỉnh sửa.');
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
          error instanceof ApiError ? error.message : 'Không thể tải dữ liệu Banner.'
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-primary">Chỉnh sửa Banner Trang chủ</h1>
        <p className="mt-1 text-sm text-text-main/75">
          Cập nhật hình ảnh, nội dung song ngữ, liên kết nút bấm hoặc lịch hiển thị Banner.
        </p>
      </div>

      {loading ? (
        <FormSkeleton fields={6} />
      ) : errorMessage || !item ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          <p>{errorMessage ?? 'Không tìm thấy Banner.'}</p>
          <Link
            href="/banners"
            className="mt-3 inline-flex min-h-11 items-center font-semibold text-brand-primary underline"
          >
            Quay lại danh sách Banner
          </Link>
        </div>
      ) : (
        <BannerForm mode="edit" initialData={item} />
      )}
    </div>
  );
}
