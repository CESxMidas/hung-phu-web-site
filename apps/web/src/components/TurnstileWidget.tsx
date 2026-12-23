'use client';

import { useEffect, useRef, useState } from 'react';

const TURNSTILE_SCRIPT_SRC =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const CLOUDFLARE_DEV_SITE_KEY = '1x00000000000000000000AA';

declare global {
  interface Window {
    turnstile?: {
      render: (
        container: HTMLElement,
        options: {
          sitekey: string;
          theme?: 'light' | 'dark' | 'auto';
          language?: string;
          callback?: (token: string) => void;
          'expired-callback'?: () => void;
          'error-callback'?: () => void;
        }
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

interface TurnstileWidgetProps {
  locale: 'vi' | 'en';
  resetNonce: number;
  onTokenChange: (token: string) => void;
}

export function TurnstileWidget({ locale, resetNonce, onTokenChange }: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const onTokenChangeRef = useRef(onTokenChange);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    onTokenChangeRef.current = onTokenChange;
  }, [onTokenChange]);

  // Chỉ tải script Turnstile khi khung xác thực vào gần viewport hoặc người dùng tương tác form
  useEffect(() => {
    if (shouldLoad) {
      return;
    }

    const node = containerRef.current;
    const parentForm = node?.closest('form');
    const triggerLoad = () => setShouldLoad(true);

    let observer: IntersectionObserver | null = null;
    if (node && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((entry) => entry.isIntersecting)) {
            triggerLoad();
            observer?.disconnect();
          }
        },
        { rootMargin: '250px' }
      );
      observer.observe(node);
    } else {
      const timer = window.setTimeout(triggerLoad, 0);
      return () => window.clearTimeout(timer);
    }

    parentForm?.addEventListener('focusin', triggerLoad, { once: true });
    parentForm?.addEventListener('pointerdown', triggerLoad, { once: true });

    return () => {
      observer?.disconnect();
      parentForm?.removeEventListener('focusin', triggerLoad);
      parentForm?.removeEventListener('pointerdown', triggerLoad);
    };
  }, [shouldLoad]);

  useEffect(() => {
    if (!shouldLoad) {
      return;
    }

    let active = true;
    const siteKey =
      process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || CLOUDFLARE_DEV_SITE_KEY;

    function mountWidget(): void {
      if (!active || !containerRef.current || !window.turnstile || widgetIdRef.current) {
        return;
      }
      widgetIdRef.current = window.turnstile.render(containerRef.current, {
        sitekey: siteKey,
        theme: 'light',
        language: locale,
        callback: (token: string) => onTokenChangeRef.current(token),
        'expired-callback': () => onTokenChangeRef.current(''),
        'error-callback': () => onTokenChangeRef.current(''),
      });
    }

    if (window.turnstile) {
      mountWidget();
    } else {
      let script = document.querySelector<HTMLScriptElement>(
        `script[src="${TURNSTILE_SCRIPT_SRC}"]`
      );
      if (!script) {
        script = document.createElement('script');
        script.src = TURNSTILE_SCRIPT_SRC;
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }
      script.addEventListener('load', mountWidget);
      return () => {
        active = false;
        script?.removeEventListener('load', mountWidget);
        if (widgetIdRef.current && window.turnstile) {
          window.turnstile.remove(widgetIdRef.current);
          widgetIdRef.current = null;
        }
      };
    }

    return () => {
      active = false;
      if (widgetIdRef.current && window.turnstile) {
        window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, [locale, shouldLoad]);

  useEffect(() => {
    if (resetNonce > 0 && widgetIdRef.current && window.turnstile) {
      window.turnstile.reset(widgetIdRef.current);
      onTokenChangeRef.current('');
    }
  }, [resetNonce]);

  return (
    <div className="w-full max-w-full overflow-x-auto">
      <div ref={containerRef} className="min-h-[65px] w-fit max-w-full" />
    </div>
  );
}
