'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { AuthUser } from '@hungphu/shared';
import { AdminShell } from '@/components/AdminShell';
import { PostForm } from '@/components/posts/PostForm';
import { PageShellSkeleton } from '@/components/ui/Skeletons';
import { ApiError, apiFetch } from '@/lib/api-client';
import { usePageTitle } from '@/lib/use-page-title';

export default function NewPostPage() {
  usePageTitle('Viết bài mới');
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
        if (me.user.role !== 'ADMIN' && !me.user.permissions.includes('MANAGE_POSTS')) {
          router.replace('/dashboard');
          return;
        }
        setUser(me.user);
      } catch (error) {
        if (active && error instanceof ApiError && error.status === 401) {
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
          <h1 className="text-2xl font-bold text-brand-primary">Viết bài mới</h1>
          <p className="mt-1 text-sm text-text-main/75">
            Soạn thảo nội dung song ngữ Việt / Anh; đường dẫn tự sinh từ tiêu đề tiếng Việt.
          </p>
        </div>

        <PostForm mode="create" actor={user} />
      </div>
    </AdminShell>
  );
}
