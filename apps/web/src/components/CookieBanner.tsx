'use client';

import { Cookie } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import Link from 'next/link';
import { useSyncExternalStore } from 'react';
import type { Locale } from '@hungphu/shared';
import { getDictionary } from '@/src/i18n/dictionaries';
import { getPrivacyPath } from '@/src/i18n/routes';

const COOKIE_STORAGE_KEY = 'hp_cookie_consent';
const COOKIE_CHANGE_EVENT = 'hp-cookie-consent-change';

function subscribeCookieConsent(onStoreChange: () => void): () => void {
  const handleChange = () => onStoreChange();
  window.addEventListener('storage', handleChange);
  window.addEventListener(COOKIE_CHANGE_EVENT, handleChange);
  return () => {
    window.removeEventListener('storage', handleChange);
    window.removeEventListener(COOKIE_CHANGE_EVENT, handleChange);
  };
}

function getCookieSnapshot(): string | null {
  try {
    return window.localStorage.getItem(COOKIE_STORAGE_KEY);
  } catch {
    return 'essential';
  }
}

export function CookieBanner({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale).cookieBanner;
  const consentValue = useSyncExternalStore(
    subscribeCookieConsent,
    getCookieSnapshot,
    () => 'ssr_hidden'
  );

  function saveConsent(choice: 'accepted' | 'essential'): void {
    try {
      window.localStorage.setItem(COOKIE_STORAGE_KEY, choice);
      window.dispatchEvent(new Event(COOKIE_CHANGE_EVENT));
    } catch {
      // Bỏ qua nếu trình duyệt chặn localStorage
    }
  }

  return (
    <AnimatePresence>
      {consentValue === null ? (
        <motion.aside
          aria-label={dict.ariaLabel}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 16 }}
          transition={{ duration: 0.2 }}
          className="fixed bottom-22 left-3 right-3 z-40 mx-auto max-w-md rounded-2xl border border-brand-primary/20 bg-surface p-3.5 shadow-xl sm:bottom-5 sm:left-auto sm:right-24 sm:p-5"
        >
          <div className="flex items-start gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-primary">
              <Cookie className="h-5 w-5" aria-hidden="true" />
            </span>

            <div className="min-w-0 flex-1 space-y-3">
              <p className="text-xs leading-relaxed text-text-main sm:text-sm">
                {dict.message}{' '}
                <Link
                  href={getPrivacyPath(locale)}
                  className="font-semibold text-brand-secondary underline underline-offset-2 hover:text-brand-primary"
                >
                  {dict.policyLinkLabel}
                </Link>
                .
              </p>

              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                <button
                  type="button"
                  onClick={() => saveConsent('accepted')}
                  className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl bg-brand-primary px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary sm:w-auto"
                >
                  {dict.acceptAll}
                </button>
                <button
                  type="button"
                  onClick={() => saveConsent('essential')}
                  className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-xl border border-brand-primary/20 bg-surface-soft px-4 text-xs font-semibold text-brand-primary transition-colors hover:bg-brand-primary/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary sm:w-auto"
                >
                  {dict.essentialOnly}
                </button>
              </div>
            </div>
          </div>
        </motion.aside>
      ) : null}
    </AnimatePresence>
  );
}
