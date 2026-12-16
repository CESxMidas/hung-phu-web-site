'use client';

import type { ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { AuthUser } from '@hungphu/shared';
import { Button } from '@hungphu/ui';
import { Building2, LayoutDashboard, LogOut, UserCog, Users } from 'lucide-react';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api-client';

interface AdminShellProps {
  user: AuthUser;
  children: ReactNode;
}

export function AdminShell({ user, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  const needsOnboarding = user.role === 'EDITOR' && !user.profileCompleted;

  useEffect(() => {
    if (needsOnboarding && pathname !== '/onboarding') {
      router.replace('/onboarding');
    }
  }, [needsOnboarding, pathname, router]);

  if (needsOnboarding && pathname !== '/onboarding') {
    return (
      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-4 py-12">
        <p className="text-sm text-text-main">Đang chuyển đến bước hoàn thiện hồ sơ...</p>
      </main>
    );
  }

  const navItems = [
    { href: '/dashboard', label: 'Tổng quan', icon: LayoutDashboard, visible: true },
    {
      href: '/brands',
      label: 'Thương hiệu',
      icon: Building2,
      visible: user.role === 'ADMIN' || user.permissions.includes('MANAGE_BRANDS'),
    },
    { href: '/users', label: 'Quản lý nhân viên', icon: Users, visible: user.role === 'ADMIN' },
    { href: '/account', label: 'Tài khoản & Đổi mật khẩu', icon: UserCog, visible: true },
  ].filter((item) => item.visible);

  async function handleLogout(): Promise<void> {
    setLoggingOut(true);
    try {
      await apiFetch<{ message: string }>('/auth/logout', { method: 'POST' });
      toast.success('Đã đăng xuất.');
    } catch {
      // Vẫn điều hướng về /login nếu phiên đã hết hạn
    } finally {
      router.replace('/login');
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-surface-soft text-text-main">
      <header className="border-b border-brand-primary/15 bg-surface">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex flex-wrap items-center gap-2 sm:gap-4">
            <Link
              href="/dashboard"
              className="inline-flex min-h-11 items-center gap-3 text-base font-bold text-brand-primary"
            >
              <Image
                src="/images/hung-phu-logo.webp"
                alt="Logo Hưng Phú"
                width={48}
                height={48}
                className="h-11 w-11 shrink-0 object-contain"
              />
              <span>Hưng Phú Admin</span>
            </Link>
            <nav aria-label="Điều hướng quản trị" className="flex flex-wrap items-center gap-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-brand-primary/10 text-brand-primary'
                        : 'text-text-main hover:bg-surface-soft'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2.5">
              {user.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={user.avatarUrl}
                  alt={user.fullName}
                  className="h-9 w-9 rounded-full object-cover ring-1 ring-brand-primary/20"
                />
              ) : (
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-primary/10 text-xs font-bold text-brand-primary">
                  {user.fullName.slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="text-right text-xs sm:text-sm">
                <p className="font-semibold text-text-main">{user.fullName}</p>
                <p className="text-brand-secondary">{user.role}</p>
              </div>
            </div>
            <Button variant="outline" onClick={handleLogout} disabled={loggingOut}>
              <LogOut className="mr-1.5 h-4 w-4" aria-hidden="true" />
              {loggingOut ? 'Đang thoát...' : 'Đăng xuất'}
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">{children}</main>
    </div>
  );
}
