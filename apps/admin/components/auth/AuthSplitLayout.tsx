'use client';

import Image from 'next/image';
import type { ReactNode } from 'react';
import { motion } from 'motion/react';

interface AuthSplitLayoutProps {
  title: string;
  subtitle?: string;
  shakeKey?: number;
  footer?: ReactNode;
  children: ReactNode;
}

export function AuthSplitLayout({
  title,
  subtitle,
  shakeKey = 0,
  footer,
  children,
}: AuthSplitLayoutProps) {
  return (
    <div className="grid min-h-screen bg-surface lg:grid-cols-2">
      {/* Cột trái: Form đăng nhập / khôi phục mật khẩu */}
      <main className="flex flex-col justify-center bg-surface px-6 py-10 sm:px-10 lg:px-14">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-surface-soft p-1.5 ring-1 ring-brand-primary/10">
              <Image
                src="/images/hung-phu-logo.webp"
                alt="Logo Công ty Hưng Phú"
                width={40}
                height={40}
                className="h-10 w-10 object-contain"
                priority
              />
            </div>
            <div>
              <p className="text-lg font-bold leading-tight tracking-tight text-brand-primary">
                HƯNG PHÚ
              </p>
              <p className="text-xs font-medium text-text-main/75">Hệ thống quản trị CMS</p>
            </div>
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
            <h1 className="text-2xl font-bold tracking-tight text-brand-primary sm:text-[1.75rem]">
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-2 text-sm leading-relaxed text-text-main/80">{subtitle}</p>
            ) : null}

            <div className="mt-7">{children}</div>

            {footer ? (
              <div className="mt-7 border-t border-text-main/10 pt-5 text-xs leading-relaxed text-text-main/75">
                {footer}
              </div>
            ) : null}
          </motion.div>
        </div>
      </main>

      {/* Cột phải: Toàn cảnh Khu đô thị Hưng Phú */}
      <aside
        aria-label="Giới thiệu Khu đô thị Hưng Phú"
        className="relative hidden overflow-hidden bg-brand-primary lg:block"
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
          className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent"
          aria-hidden="true"
        />
        <div className="absolute inset-x-0 bottom-0 p-10 xl:p-12">
          <span className="inline-flex items-center rounded-full bg-brand-accent px-3.5 py-1 text-xs font-semibold text-brand-primary">
            Hệ sinh thái Hưng Phú
          </span>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-white">
            Khu đô thị Hưng Phú
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-white/85">
            Công ty TNHH Đầu tư – Dịch vụ – Du lịch Hưng Phú · Cuộc sống thăng hoa
          </p>
        </div>
      </aside>
    </div>
  );
}
