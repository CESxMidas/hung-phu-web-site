'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAdminSession } from '@/components/AdminSessionProvider';
import { PostForm } from '@/components/posts/PostForm';
import { usePageTitle } from '@/lib/use-page-title';

export default function NewPostPage() {
  usePageTitle('Viết bài mới');
  const router = useRouter();
  const { user } = useAdminSession();

  const canManage = user.role === 'ADMIN' || user.permissions.includes('MANAGE_POSTS');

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
        <h1 className="text-2xl font-bold text-brand-primary">Viết bài mới</h1>
        <p className="mt-1 text-sm text-text-main/75">
          Soạn thảo nội dung song ngữ Việt / Anh; đường dẫn tự sinh từ tiêu đề tiếng Việt.
        </p>
      </div>

      <PostForm mode="create" actor={user} />
    </div>
  );
}

