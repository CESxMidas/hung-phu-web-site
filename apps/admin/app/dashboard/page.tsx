'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { AuthUser } from '@hungphu/shared';
import { AdminShell } from '@/components/AdminShell';
import { ApiError, apiFetch } from '@/lib/api-client';

export default function AdminDashboardPage() {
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
      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-12">
        <p className="text-sm text-text-main">Đang tải trang tổng quan...</p>
      </main>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <AdminShell user={user}>
      <section className="rounded-2xl border border-brand-primary/15 bg-surface p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-brand-primary">Xin chào, {user.fullName}</h1>
        <p className="mt-1.5 text-sm text-text-main/80">
          Bạn đang đăng nhập với quyền <strong className="text-brand-secondary">{user.role}</strong>.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/account"
            className="inline-flex min-h-11 items-center rounded-lg bg-brand-primary px-5 py-2.5 text-sm font-medium text-surface hover:opacity-90"
          >
            Tài khoản & Đổi mật khẩu
          </Link>
        </div>
      </section>
    </AdminShell>
  );
}
