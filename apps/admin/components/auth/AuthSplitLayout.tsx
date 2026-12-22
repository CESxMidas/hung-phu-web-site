'use client';

import Image from 'next/image';
import type { ReactNode } from 'react';
import { motion } from 'motion/react';

interface AuthSplitLayoutProps {
  title: string;
  subtitle?: string;
  shakeKey?: number;
  maxWidthClass?: string;
  headerRight?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}

export function AuthSplitLayout({
  title,
  subtitle,
  shakeKey = 0,
  maxWidthClass = 'max-w-md',
  headerRight,
  footer,
  children,
}: AuthSplitLayoutProps) {
  return (
    <div className="grid h-dvh overflow-hidden bg-surface lg:grid-cols-2">
      {/* Cột trái: Tự cuộn nội bộ nếu cửa sổ quá thấp (< 620px), không tạo scroll dọc trên body */}
      <main className="flex h-full flex-col overflow-y-auto bg-surface px-6 py-5 sm:px-10 lg:px-12 xl:py-8">
        <div className={`mx-auto my-auto w-full ${maxWidthClass}`}>
          <div className="mb-4 flex items-center justify-between gap-3 xl:mb-6">
            <div className="flex min-w-0 items-center gap-3.5">
              <Image
                src="/images/hung-phu-logo.webp"
                alt="Logo Công ty Hưng Phú"
                width={56}
                height={56}
                className="h-12 w-12 shrink-0 object-contain xl:h-14 xl:w-14"
                priority
              />
              <div className="min-w-0">
                <p className="truncate text-lg font-bold leading-tight tracking-tight text-brand-primary xl:text-xl">
                  HƯNG PHÚ
                </p>
                <p className="mt-0.5 truncate text-xs font-medium text-text-main/75 xl:text-sm">
                  Hệ thống quản trị CMS
                </p>
              </div>
            </div>

            {headerRight ? <div className="shrink-0">{headerRight}</div> : null}
          </div>

          <motion.div
            key={shakeKey}
            initial={shakeKey > 0 ? { x: 0 } : { opacity: 0, y: 10 }}
            animate={
              shakeKey > 0
                ? { x: [0, -8, 8, -6, 6, -3, 3, 0], opacity: 1, y: 0 }
                : { opacity: 1, y: 0 }
            }
            transition={{ duration: shakeKey > 0 ? 0.35 : 0.25, ease: [0.16, 1, 0.3, 1] }}
          >
            <h1 className="text-xl font-bold tracking-tight text-brand-primary sm:text-2xl xl:text-[1.65rem]">
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-1.5 text-sm leading-relaxed text-text-main/80">{subtitle}</p>
            ) : null}

            <div className="mt-4 xl:mt-6">{children}</div>

            {footer ? (
              <div className="mt-4 border-t border-text-main/10 pt-3.5 text-xs leading-relaxed text-text-main/75 xl:mt-6 xl:pt-4">
                {footer}
              </div>
            ) : null}
          </motion.div>
        </div>
      </main>

      {/* Cột phải: Toàn cảnh Khu đô thị Hưng Phú cố định */}
      <aside
        aria-label="Giới thiệu Khu đô thị Hưng Phú"
        className="relative hidden h-full overflow-hidden bg-brand-primary lg:block"
      >
        <Image
          src="/images/hung-phu-urban.webp"
          alt="Toàn cảnh Khu đô thị Hưng Phú"
          fill
          priority
          sizes="50vw"
          className="object-cover"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-brand-primary/90 via-brand-primary/45 to-brand-primary/15"
          aria-hidden="true"
        />
        <div className="absolute inset-x-0 bottom-0 p-10 xl:p-12">
          <span className="inline-flex items-center rounded-full bg-brand-accent px-3.5 py-1 text-xs font-semibold text-brand-primary">
            Hệ sinh thái Hưng Phú
          </span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-white">
            Khu đô thị Hưng Phú
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-white/90">
            Công ty TNHH Đầu tư – Dịch vụ – Du lịch Hưng Phú · Cuộc sống thăng hoa
          </p>
        </div>
      </aside>
    </div>
  );
}
