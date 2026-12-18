'use client';

import { BannerForm } from '@/components/banners/BannerForm';
import { usePageTitle } from '@/lib/use-page-title';

export default function NewBannerPage() {
  usePageTitle('Thêm Banner mới');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-primary">Thêm Banner Trang chủ mới</h1>
        <p className="mt-1 text-sm text-text-main/75">
          Chọn ảnh nền sạch có chữ song ngữ hoặc ảnh thiết kế đã có sẵn chữ, kèm hẹn giờ tự động.
        </p>
      </div>

      <BannerForm mode="create" />
    </div>
  );
}
