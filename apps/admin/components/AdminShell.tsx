'use client';

import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import * as Tooltip from '@radix-ui/react-tooltip';
import {
  Briefcase,
  Building2,
  ChevronDown,
  FileText,
  GalleryHorizontal,
  KeyRound,
  Landmark,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  UserCircle,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { type ReactNode, useEffect, useState, useSyncExternalStore } from 'react';
import { toast } from 'sonner';
import type { AuthUser } from '@hungphu/shared';
import { RealtimeClock } from '@/components/admin/RealtimeClock';
import { apiFetch } from '@/lib/api-client';

interface AdminShellProps {
  user: AuthUser;
  children: ReactNode;
}

interface NavItemConfig {
  href: string;
  label: string;
  icon: LucideIcon;
  visible: boolean;
}

interface NavGroupConfig {
  title: string;
  items: NavItemConfig[];
}

const SIDEBAR_STORAGE_KEY = 'hp_admin_sidebar_collapsed';
const SIDEBAR_CHANGE_EVENT = 'hp-sidebar-change';

function subscribeSidebarState(onStoreChange: () => void): () => void {
  const handleChange = () => onStoreChange();
  window.addEventListener('storage', handleChange);
  window.addEventListener(SIDEBAR_CHANGE_EVENT, handleChange);
  return () => {
    window.removeEventListener('storage', handleChange);
    window.removeEventListener(SIDEBAR_CHANGE_EVENT, handleChange);
  };
}

function getSidebarSnapshot(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function setSidebarCollapsedStorage(next: boolean): void {
  try {
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
    window.dispatchEvent(new Event(SIDEBAR_CHANGE_EVENT));
  } catch {
    // Bỏ qua nếu trình duyệt chặn localStorage
  }
}

function getRoleDisplay(role: AuthUser['role']): string {
  return role === 'ADMIN' ? 'Quản lý' : 'Nhân viên';
}

export function AdminShell({ user, children }: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const collapsed = useSyncExternalStore(
    subscribeSidebarState,
    getSidebarSnapshot,
    () => false
  );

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

  const navGroups: NavGroupConfig[] = [
    {
      title: 'Tổng quan',
      items: [{ href: '/dashboard', label: 'Tổng quan', icon: LayoutDashboard, visible: true }],
    },
    {
      title: 'Nội dung',
      items: [
        {
          href: '/about',
          label: 'Trang Giới thiệu',
          icon: Landmark,
          visible: true,
        },
        {
          href: '/banners',
          label: 'Banner',
          icon: GalleryHorizontal,
          visible: true,
        },
        {
          href: '/ecosystems',
          label: 'Hệ sinh thái',
          icon: Building2,
          visible: true,
        },
        {
          href: '/posts',
          label: 'Bài viết',
          icon: FileText,
          visible: true,
        },
        {
          href: '/careers',
          label: 'Tuyển dụng',
          icon: Briefcase,
          visible: true,
        },
        {
          href: '/contacts',
          label: 'Liên hệ',
          icon: Mail,
          visible: true,
        },
      ],
    },
    {
      title: 'Hệ thống',
      items: [
        {
          href: '/users',
          label: 'Quản lý nhân viên',
          icon: Users,
          visible: user.role === 'ADMIN',
        },
        {
          href: '/settings',
          label: 'Cài đặt thông tin',
          icon: Settings,
          visible: user.role === 'ADMIN',
        },
        { href: '/profile', label: 'Hồ sơ cá nhân', icon: UserCircle, visible: true },
        { href: '/change-password', label: 'Đổi mật khẩu', icon: KeyRound, visible: true },
      ],
    },
  ]
    .map((group) => ({
      ...group,
      items: group.items.filter((item) => item.visible),
    }))
    .filter((group) => group.items.length > 0);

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

  function isRouteActive(href: string): boolean {
    if (href === '/dashboard') {
      return pathname === '/dashboard';
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  function renderNavItems(isCompact: boolean, closeDrawerOnClick: boolean) {
    return (
      <nav aria-label="Điều hướng quản trị" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {navGroups.map((group) => (
          <div key={group.title} className="space-y-1">
            {!isCompact ? (
              <p className="px-3 pb-1 text-xs font-medium text-text-main/55">{group.title}</p>
            ) : (
              <div className="mx-auto my-2 h-px w-6 bg-brand-primary/10" aria-hidden="true" />
            )}

            <ul className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isRouteActive(item.href);

                const linkElement = (
                  <Link
                    href={item.href}
                    onClick={closeDrawerOnClick ? () => setMobileMenuOpen(false) : undefined}
                    aria-current={active ? 'page' : undefined}
                    className={`relative flex min-h-11 items-center rounded-xl text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary ${
                      isCompact ? 'justify-center px-0' : 'gap-3 px-3.5'
                    } ${
                      active
                        ? 'bg-brand-primary/10 text-brand-primary'
                        : 'text-text-main/85 hover:bg-surface-soft hover:text-brand-primary'
                    }`}
                  >
                    {active ? (
                      <motion.span
                        layoutId={
                          closeDrawerOnClick
                            ? 'mobile-sidebar-active-indicator'
                            : 'sidebar-active-indicator'
                        }
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-brand-primary"
                        aria-hidden="true"
                      />
                    ) : null}

                    <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />

                    <AnimatePresence initial={false}>
                      {!isCompact ? (
                        <motion.span
                          key="label"
                          initial={{ opacity: 0, width: 0 }}
                          animate={{ opacity: 1, width: 'auto' }}
                          exit={{ opacity: 0, width: 0 }}
                          transition={{ duration: 0.16 }}
                          className="truncate whitespace-nowrap"
                        >
                          {item.label}
                        </motion.span>
                      ) : null}
                    </AnimatePresence>
                  </Link>
                );

                return (
                  <li key={item.href}>
                    {isCompact ? (
                      <Tooltip.Root>
                        <Tooltip.Trigger asChild>{linkElement}</Tooltip.Trigger>
                        <Tooltip.Portal>
                          <Tooltip.Content
                            side="right"
                            sideOffset={10}
                            className="z-50 rounded-lg bg-brand-primary px-3 py-1.5 text-xs font-medium text-white shadow-md"
                          >
                            {item.label}
                            <Tooltip.Arrow className="fill-brand-primary" />
                          </Tooltip.Content>
                        </Tooltip.Portal>
                      </Tooltip.Root>
                    ) : (
                      linkElement
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    );
  }

  return (
    <Tooltip.Provider delayDuration={180}>
      <div className="flex min-h-screen bg-surface-soft text-text-main">
        {/* Desktop Sidebar cố định bên trái */}
        <motion.aside
          initial={false}
          animate={{ width: collapsed ? 76 : 260 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="sticky top-0 hidden h-screen shrink-0 flex-col border-r border-brand-primary/12 bg-surface lg:flex"
        >
          <div
            className={`flex h-16 items-center border-b border-brand-primary/10 px-3 ${
              collapsed ? 'justify-center' : 'justify-between'
            }`}
          >
            {!collapsed ? (
              <Link
                href="/dashboard"
                className="flex min-h-11 items-center gap-2.5 overflow-hidden pr-2"
              >
                <Image
                  src="/images/hung-phu-logo.webp"
                  alt="Logo Hưng Phú"
                  width={44}
                  height={44}
                  className="h-10 w-10 shrink-0 object-contain"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold leading-tight text-brand-primary">
                    Hưng Phú CMS
                  </p>
                  <p className="truncate text-xs text-text-main/60">Quản trị hệ sinh thái</p>
                </div>
              </Link>
            ) : null}

            <Tooltip.Root>
              <Tooltip.Trigger asChild>
                <button
                  type="button"
                  onClick={() => setSidebarCollapsedStorage(!collapsed)}
                  aria-label={collapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-text-main/75 transition-colors hover:bg-surface-soft hover:text-brand-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
                >
                  {collapsed ? (
                    <PanelLeftOpen className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <PanelLeftClose className="h-5 w-5" aria-hidden="true" />
                  )}
                </button>
              </Tooltip.Trigger>
              <Tooltip.Portal>
                <Tooltip.Content
                  side="right"
                  sideOffset={8}
                  className="z-50 rounded-lg bg-brand-primary px-3 py-1.5 text-xs font-medium text-white shadow-md"
                >
                  {collapsed ? 'Mở rộng menu' : 'Thu gọn menu'}
                  <Tooltip.Arrow className="fill-brand-primary" />
                </Tooltip.Content>
              </Tooltip.Portal>
            </Tooltip.Root>
          </div>

          {renderNavItems(collapsed, false)}
        </motion.aside>

        {/* Mobile Drawer Sidebar */}
        <AnimatePresence>
          {mobileMenuOpen ? (
            <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                onClick={() => setMobileMenuOpen(false)}
                className="fixed inset-0 bg-black/45"
                aria-hidden="true"
              />

              <motion.aside
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col bg-surface shadow-xl"
              >
                <div className="flex h-16 items-center justify-between border-b border-brand-primary/10 px-4">
                  <Link
                    href="/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2.5"
                  >
                    <Image
                      src="/images/hung-phu-logo.webp"
                      alt="Logo Hưng Phú"
                      width={44}
                      height={44}
                      className="h-10 w-10 shrink-0 object-contain"
                    />
                    <div>
                      <p className="text-sm font-bold leading-tight text-brand-primary">
                        Hưng Phú CMS
                      </p>
                      <p className="text-xs text-text-main/60">Quản trị hệ sinh thái</p>
                    </div>
                  </Link>

                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    aria-label="Đóng menu"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-text-main/75 hover:bg-surface-soft hover:text-brand-primary"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>

                {renderNavItems(false, true)}
              </motion.aside>
            </div>
          ) : null}
        </AnimatePresence>

        {/* Cột phải: Topbar + Vùng nội dung cuộn độc lập */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 border-b border-brand-primary/12 bg-surface/90 backdrop-blur-md">
            <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
              {/* Bên trái Topbar: nút menu mobile + lời chào + đồng hồ realtime */}
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Mở menu điều hướng"
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-text-main hover:bg-surface-soft hover:text-brand-primary lg:hidden"
                >
                  <Menu className="h-5 w-5" aria-hidden="true" />
                </button>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-semibold text-text-main sm:text-base">
                      Xin chào, <span className="text-brand-primary">{user.fullName}</span>
                    </p>
                    <span className="hidden rounded-full bg-brand-accent/25 px-2.5 py-0.5 text-xs font-semibold text-brand-primary sm:inline-flex">
                      {getRoleDisplay(user.role)}
                    </span>
                  </div>
                  <RealtimeClock />
                </div>
              </div>

              {/* Bên phải Topbar: Account Dropdown (Radix) */}
              <DropdownMenu.Root>
                <DropdownMenu.Trigger asChild>
                  <button
                    type="button"
                    aria-label="Mở menu tài khoản"
                    className="inline-flex min-h-11 items-center gap-2.5 rounded-xl border border-brand-primary/12 bg-surface px-2.5 py-1.5 text-left transition-colors hover:bg-surface-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary"
                  >
                    {user.avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={user.avatarUrl}
                        alt={user.fullName}
                        className="h-8 w-8 shrink-0 rounded-full object-cover ring-1 ring-brand-primary/20"
                      />
                    ) : (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-primary text-xs font-bold text-white">
                        {user.fullName.slice(0, 1).toUpperCase()}
                      </div>
                    )}

                    <div className="hidden text-left sm:block">
                      <p className="max-w-36 truncate text-xs font-semibold leading-tight text-text-main">
                        {user.fullName}
                      </p>
                      <p className="text-[11px] font-medium text-brand-secondary">
                        {getRoleDisplay(user.role)}
                      </p>
                    </div>

                    <ChevronDown className="h-4 w-4 shrink-0 text-text-main/60" aria-hidden="true" />
                  </button>
                </DropdownMenu.Trigger>

                <DropdownMenu.Portal>
                  <DropdownMenu.Content
                    align="end"
                    sideOffset={8}
                    className="z-50 w-64 rounded-xl border border-brand-primary/15 bg-surface p-1.5 shadow-lg focus:outline-none"
                  >
                    <div className="px-3 py-2.5">
                      <p className="truncate text-sm font-semibold text-text-main">
                        {user.fullName}
                      </p>
                      <p className="truncate text-xs text-text-main/75">{user.email}</p>
                      <p className="mt-1 font-mono text-[11px] text-brand-secondary">
                        @{user.slug}
                      </p>
                    </div>

                    <DropdownMenu.Separator className="my-1 h-px bg-brand-primary/10" />

                    <DropdownMenu.Item asChild>
                      <Link
                        href="/profile"
                        className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-text-main outline-none hover:bg-surface-soft focus:bg-surface-soft"
                      >
                        <UserCircle className="h-4 w-4 text-brand-primary" aria-hidden="true" />
                        <span>Hồ sơ cá nhân</span>
                      </Link>
                    </DropdownMenu.Item>

                    <DropdownMenu.Item asChild>
                      <Link
                        href="/change-password"
                        className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-text-main outline-none hover:bg-surface-soft focus:bg-surface-soft"
                      >
                        <KeyRound className="h-4 w-4 text-brand-primary" aria-hidden="true" />
                        <span>Đổi mật khẩu</span>
                      </Link>
                    </DropdownMenu.Item>

                    <DropdownMenu.Separator className="my-1 h-px bg-brand-primary/10" />

                    <DropdownMenu.Item
                      disabled={loggingOut}
                      onSelect={() => {
                        void handleLogout();
                      }}
                      className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-red-700 outline-none hover:bg-red-50 focus:bg-red-50 disabled:opacity-50"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      <span>{loggingOut ? 'Đang đăng xuất...' : 'Đăng xuất'}</span>
                    </DropdownMenu.Item>
                  </DropdownMenu.Content>
                </DropdownMenu.Portal>
              </DropdownMenu.Root>
            </div>
          </header>

          <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
      </div>
    </Tooltip.Provider>
  );
}
