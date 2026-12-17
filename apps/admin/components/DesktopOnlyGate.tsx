'use client';

import { ArrowLeft, Laptop, ShieldCheck } from 'lucide-react';
import Image from 'next/image';
import { type ReactNode, useSyncExternalStore } from 'react';

type GateState = 'checking' | 'blocked' | 'allowed';

const WEB_BASE_URL = (process.env.NEXT_PUBLIC_WEB_URL ?? 'http://localhost:3000').replace(
  /\/+$/,
  ''
);

function isBlockedDevice(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  if (window.innerWidth < 1024) {
    return true;
  }

  const ua = navigator.userAgent || '';
  const isMobileOrTabletUa =
    /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|Tablet/i.test(ua);
  // iPadOS bật "Request Desktop Website" báo MacIntel nhưng có cảm ứng đa điểm
  const isIpadDesktopMode =
    navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  const hasCoarsePointer = window.matchMedia('(pointer: coarse)').matches;

  return isMobileOrTabletUa || isIpadDesktopMode || hasCoarsePointer;
}

function subscribeDeviceState(onStoreChange: () => void): () => void {
  const mq = window.matchMedia('(pointer: coarse)');
  window.addEventListener('resize', onStoreChange);
  window.addEventListener('orientationchange', onStoreChange);
  mq.addEventListener('change', onStoreChange);

  return () => {
    window.removeEventListener('resize', onStoreChange);
    window.removeEventListener('orientationchange', onStoreChange);
    mq.removeEventListener('change', onStoreChange);
  };
}

function getDeviceSnapshot(): GateState {
  return isBlockedDevice() ? 'blocked' : 'allowed';
}

function DesktopBlockedScreen({ cssOnlyFallback }: { cssOnlyFallback?: boolean }) {
  return (
    <div
      className={`${
        cssOnlyFallback ? 'flex lg:hidden' : 'flex'
      } min-h-screen w-full flex-col items-center justify-center bg-surface-soft px-4 py-10 text-text-main`}
    >
      <div className="w-full max-w-lg rounded-2xl border border-brand-primary/15 bg-surface p-6 text-center shadow-sm sm:p-10">
        <div className="mx-auto flex items-center justify-center gap-3">
          <div className="rounded-xl border border-brand-primary/12 bg-surface-soft p-2">
            <Image
              src="/images/hung-phu-logo.webp"
              alt="Hưng Phú CMS"
              width={48}
              height={48}
              priority
              className="h-12 w-12 object-contain"
            />
          </div>
          <div className="text-left">
            <p className="text-base font-bold tracking-wide text-brand-primary">HƯNG PHÚ</p>
            <p className="text-xs font-medium text-brand-secondary">Hệ thống quản trị CMS</p>
          </div>
        </div>

        <div className="mx-auto mt-7 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-primary/10 text-brand-primary">
          <Laptop className="h-7 w-7" aria-hidden="true" />
        </div>

        <h1 className="mt-5 text-xl font-bold leading-snug tracking-tight text-brand-primary sm:text-2xl">
          Hệ thống quản trị chỉ hỗ trợ trên Máy tính / Laptop
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-text-main/80">
          Để đảm bảo an toàn phiên làm việc, xem đối chiếu nội dung song ngữ và thao tác chính xác
          trên bảng dữ liệu, vui lòng truy cập CMS bằng máy tính có màn hình từ{' '}
          <strong className="font-semibold text-brand-primary">1024px</strong> trở lên.
        </p>

        <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-brand-primary/12 bg-surface-soft/75 p-3.5 text-left text-xs leading-relaxed text-text-main/80">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary" aria-hidden="true" />
          <span>
            Thiết bị di động, máy tính bảng và chế độ giả lập màn hình nhỏ không được phép đăng
            nhập vào trang quản trị.
          </span>
        </div>

        <div className="mt-7">
          <a
            href={WEB_BASE_URL}
            className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-brand-primary px-6 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary sm:w-auto"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Về Website Hưng Phú</span>
          </a>
        </div>
      </div>
    </div>
  );
}

export function DesktopOnlyGate({ children }: { children: ReactNode }) {
  const gateState = useSyncExternalStore<GateState>(
    subscribeDeviceState,
    getDeviceSnapshot,
    () => 'checking'
  );

  if (gateState === 'checking') {
    return (
      <>
        <DesktopBlockedScreen cssOnlyFallback />
        <div
          aria-busy="true"
          className="hidden min-h-screen w-full items-center justify-center bg-surface-soft lg:flex"
        >
          <div className="flex flex-col items-center gap-3 text-brand-primary">
            <Image
              src="/images/hung-phu-logo.webp"
              alt="Hưng Phú CMS"
              width={48}
              height={48}
              priority
              className="h-12 w-12 object-contain"
            />
            <span className="text-xs font-medium text-text-main/70">Đang kiểm tra thiết bị...</span>
          </div>
        </div>
      </>
    );
  }

  if (gateState === 'blocked') {
    return <DesktopBlockedScreen />;
  }

  return <>{children}</>;
}
