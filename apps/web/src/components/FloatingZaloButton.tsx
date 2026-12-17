'use client';

import Link from 'next/link';
import { extractDigits, isRealContactNumber, type Locale } from '@hungphu/shared';
import { getContactPath } from '@/src/i18n/routes';

interface FloatingZaloButtonProps {
  locale: Locale;
  zalo: string;
}

function ZaloBubbleIcon() {
  return (
    <svg
      viewBox="0 0 48 48"
      className="h-7 w-7 fill-white"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M24 5C12.95 5 4 12.82 4 22.46c0 5.47 2.88 10.35 7.42 13.56-.25 2.47-1.15 5.2-2.61 7.05-.34.43.07 1.04.6.9 3.43-.91 7.12-2.67 9.63-4.24 1.6.35 3.27.54 4.96.54 11.05 0 20-7.82 20-17.46C44 12.82 35.05 5 24 5zm-8.95 22.55h-6.1c-.8 0-1.3-.85-.92-1.56l4.6-7.79h-3.95c-.62 0-1.12-.5-1.12-1.12s.5-1.12 1.12-1.12h5.82c.81 0 1.31.86.91 1.56l-4.59 7.78h4.23c.62 0 1.12.5 1.12 1.12s-.5 1.13-1.12 1.13zm8.6-1.12c0 .62-.5 1.12-1.12 1.12-.45 0-.84-.27-1.01-.65a3.7 3.7 0 0 1-2.55.97c-2.2 0-3.99-1.91-3.99-4.27 0-2.36 1.79-4.27 3.99-4.27 1 0 1.91.39 2.6 1.04.19-.34.55-.57.96-.57.62 0 1.12.5 1.12 1.12v5.51zm3.47 0c0 .62-.5 1.12-1.12 1.12s-1.12-.5-1.12-1.12V16.08c0-.62.5-1.12 1.12-1.12s1.12.5 1.12 1.12v10.35zm5.79 1.44c-2.33 0-4.22-1.91-4.22-4.27 0-2.36 1.89-4.27 4.22-4.27 2.33 0 4.22 1.91 4.22 4.27 0 2.36-1.89 4.27-4.22 4.27zm-13.94-6.3c-1.04 0-1.88.91-1.88 2.03 0 1.12.84 2.03 1.88 2.03s1.88-.91 1.88-2.03c0-1.12-.84-2.03-1.88-2.03zm13.94 0c-1.1 0-1.99.91-1.99 2.03 0 1.12.89 2.03 1.99 2.03 1.1 0 1.99-.91 1.99-2.03 0-1.12-.89-2.03-1.99-2.03z" />
    </svg>
  );
}

export function FloatingZaloButton({ locale, zalo }: FloatingZaloButtonProps) {
  const isReal = isRealContactNumber(zalo);
  const label = locale === 'vi' ? 'Chat Zalo Hưng Phú' : 'Chat via Zalo';
  const ariaLabel =
    locale === 'vi' ? 'Nhắn tin qua Zalo Hưng Phú' : 'Chat with Hung Phu via Zalo';

  const buttonClasses =
    'group relative flex h-14 w-14 cursor-pointer items-center justify-center rounded-full bg-[#0068FF] text-white shadow-lg shadow-[#0068FF]/30 transition-transform duration-200 hover:scale-105 hover:bg-[#0057D9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0068FF] focus-visible:ring-offset-2 motion-reduce:transition-none';

  const tooltip = (
    <span
      role="tooltip"
      className="pointer-events-none absolute right-16 hidden whitespace-nowrap rounded-lg bg-brand-primary px-3 py-1.5 text-xs font-medium text-white opacity-0 shadow-md transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none sm:inline-block"
    >
      {label}
    </span>
  );

  const ripple = (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 rounded-full bg-[#0068FF]/35 animate-ping motion-reduce:animate-none"
    />
  );

  return (
    <div className="fixed bottom-5 right-5 z-40">
      {isReal ? (
        <a
          href={`https://zalo.me/${extractDigits(zalo)}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={ariaLabel}
          className={buttonClasses}
        >
          {ripple}
          <span className="relative z-10 flex items-center justify-center">
            <ZaloBubbleIcon />
          </span>
          {tooltip}
        </a>
      ) : (
        <Link href={getContactPath(locale)} aria-label={ariaLabel} className={buttonClasses}>
          {ripple}
          <span className="relative z-10 flex items-center justify-center">
            <ZaloBubbleIcon />
          </span>
          {tooltip}
        </Link>
      )}
    </div>
  );
}
