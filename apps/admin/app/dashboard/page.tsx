'use client';

import { ArrowRight, Building2, FileText, UserCog, Users } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { AuthUser } from '@hungphu/shared';
import { AdminShell } from '@/components/AdminShell';
import { CardSkeleton } from '@/components/ui/Skeletons';
import { ApiError, apiFetch } from '@/lib/api-client';
import { usePageTitle } from '@/lib/use-page-title';

export default function AdminDashboardPage() {
  usePageTitle('Tổng quan');
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadSession(): Promise<void> {
      try {
        const res = await apiFetch<{ user: AuthUser }>('/auth/me');
        if (active) {
          setUser(res.user);
        }
      } catch (error) {
        if (active && error instanceof ApiError && error.status === 401) {
          router.replace('/login');
          return;
        }
        if (active) {
          router.replace('/login');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void loadSession();
    return () => {
      active = false;
    };
  }, [router]);

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
        <CardSkeleton count={3} />
      </main>
    );
  }

  if (!user) {
    return null;
  }

  const canManageBrands = user.role === 'ADMIN' || user.permissions.includes('MANAGE_BRANDS');
  const canManagePosts = user.role === 'ADMIN' || user.permissions.includes('MANAGE_POSTS');
  const isAdmin = user.role === 'ADMIN';

  const quickActions = [
    {
      href: '/ecosystems',
      title: 'Quản lý Hệ sinh thái',
      description: 'Cập nhật mô tả song ngữ Việt / Anh, ảnh đại diện 4:3, thứ tự và trạng thái hiển thị.',
      icon: Building2,
      visible: canManageBrands,
    },
    {
      href: '/posts',
      title: 'Quản lý Bài viết',
      description: 'Soạn thảo tin tức song ngữ, gửi chờ duyệt và lên lịch xuất bản lên trang công khai.',
      icon: FileText,
      visible: canManagePosts,
    },
    {
      href: '/users',
      title: 'Quản lý nhân viên',
      description: 'Mời nhân viên mới, gán phân quyền chi tiết và quản lý trạng thái tài khoản.',
      icon: Users,
      visible: isAdmin,
    },
    {
      href: '/profile',
      title: 'Hồ sơ cá nhân',
      description: 'Cập nhật họ tên, ảnh đại diện, số điện thoại và thông tin cá nhân.',
      icon: UserCog,
      visible: true,
    },
  ].filter((item) => item.visible);

  return (
    <AdminShell user={user}>
      <div className="space-y-6">
        <header>
          <h1 className="text-2xl font-bold tracking-tight text-brand-primary">
            Tổng quan hệ thống
          </h1>
          <p className="mt-1 text-sm text-text-main/75">
            Chọn nhanh phân hệ quản trị phù hợp với quyền hạn của bạn.
          </p>
        </header>

        <section aria-label="Lối tắt quản trị" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.href}
                href={action.href}
                className="group flex flex-col justify-between rounded-2xl border border-brand-primary/12 bg-surface p-5 transition-colors hover:border-brand-primary/35 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
              >
                <div>
                  <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-primary">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h2 className="mt-4 text-base font-semibold text-text-main group-hover:text-brand-primary">
                    {action.title}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-text-main/75">
                    {action.description}
                  </p>
                </div>

                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-brand-secondary">
                  <span>Mở mục này</span>
                  <ArrowRight
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </Link>
            );
          })}
        </section>
      </div>
    </AdminShell>
  );
}
