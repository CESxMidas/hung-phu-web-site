'use client';

import { useAdminSession } from '@/components/AdminSessionProvider';
import { PostForm } from '@/components/posts/PostForm';
import { usePageTitle } from '@/lib/use-page-title';

export default function NewPostPage() {
  usePageTitle('Viết bài mới');
  const { user } = useAdminSession();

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

