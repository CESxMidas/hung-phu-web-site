'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import type { AuthUser } from '@hungphu/shared';
import { apiFetch } from '@/lib/api-client';

export default function AdminHomePage() {
  const router = useRouter();

  useEffect(() => {
    let active = true;

    async function redirectBySession(): Promise<void> {
      try {
        await apiFetch<{ user: AuthUser }>('/auth/me');
        if (active) {
          router.replace('/dashboard');
        }
      } catch {
        if (active) {
          router.replace('/login');
        }
      }
    }

    void redirectBySession();
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 items-center justify-center px-4 py-12">
      <p className="text-sm text-text-main">Đang kiểm tra phiên đăng nhập...</p>
    </main>
  );
}
