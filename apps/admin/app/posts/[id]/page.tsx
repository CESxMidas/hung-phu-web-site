'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { AuthUser, PostWithRelations } from '@hungphu/shared';
import { AdminShell } from '@/components/AdminShell';
import { PostForm } from '@/components/posts/PostForm';
import { FormSkeleton, PageShellSkeleton } from '@/components/ui/Skeletons';
import { ApiError, apiFetch } from '@/lib/api-client';
import { usePageTitle } from '@/lib/use-page-title';

export default function EditPostPage() {
  usePageTitle('Chỉnh sửa bài viết');
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [post, setPost] = useState<PostWithRelations | null>(null);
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

        if (me.user.role !== 'ADMIN' && !me.user.permissions.includes('MANAGE_POSTS')) {
          setErrorMessage('Bạn không có quyền chỉnh sửa Bài viết.');
          return;
        }

        const data = await apiFetch<PostWithRelations>(`/admin/posts/${params.id}`);
        if (active) {
          setPost(data);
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
          error instanceof ApiError ? error.message : 'Không thể tải dữ liệu bài viết.'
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
          <h1 className="text-2xl font-bold text-brand-primary">Chỉnh sửa bài viết</h1>
          <p className="mt-1 text-sm text-text-main/75">
            Cập nhật nội dung, ảnh bìa hoặc trạng thái xuất bản của bài viết.
          </p>
        </div>

        {loading ? (
          <FormSkeleton fields={6} />
        ) : errorMessage || !post ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
            <p>{errorMessage ?? 'Không tìm thấy bài viết.'}</p>
            <Link
              href="/posts"
              className="mt-3 inline-flex min-h-11 items-center font-semibold text-brand-primary underline"
            >
              Quay lại danh sách Bài viết
            </Link>
          </div>
        ) : (
          <PostForm mode="edit" actor={user} initialData={post} />
        )}
      </div>
    </AdminShell>
  );
}
