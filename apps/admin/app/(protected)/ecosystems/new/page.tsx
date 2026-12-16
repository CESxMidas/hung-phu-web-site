'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAdminSession } from '@/components/AdminSessionProvider';
import { EcosystemForm } from '@/components/ecosystems/EcosystemForm';
import { usePageTitle } from '@/lib/use-page-title';

export default function NewEcosystemPage() {
  usePageTitle('Thêm Hệ sinh thái');
  const router = useRouter();
  const { user } = useAdminSession();

  const canManage = user.role === 'ADMIN' || user.permissions.includes('MANAGE_BRANDS');

  useEffect(() => {
    if (!canManage) {
      router.replace('/dashboard');
    }
  }, [canManage, router]);

  if (!canManage) {
    return null;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand-primary">Thêm Hệ sinh thái mới</h1>
        <p className="mt-1 text-sm text-text-main/75">
          Đường dẫn (slug) sẽ tự sinh không dấu theo Tên tiếng Việt và bị khóa theo quy tắc chuẩn.
        </p>
      </div>

      <EcosystemForm mode="create" />
    </div>
  );
}

