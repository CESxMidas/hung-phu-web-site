'use client';

import { Clock } from 'lucide-react';
import { useEffect, useState } from 'react';

const DATE_FORMATTER = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  weekday: 'short',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

const TIME_FORMATTER = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

export function RealtimeClock() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const tick = () => setNow(new Date());
    const initialTimer = window.setTimeout(tick, 0);
    const intervalId = window.setInterval(tick, 1000);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
    };
  }, []);

  if (!now) {
    return (
      <div
        aria-hidden="true"
        className="inline-flex items-center gap-1.5 text-xs text-text-main/50 tabular-nums"
      >
        <Clock className="h-3.5 w-3.5 shrink-0" />
        <span>--:--:--</span>
      </div>
    );
  }

  return (
    <div
      aria-label="Thời gian hiện tại tại Việt Nam"
      className="inline-flex items-center gap-1.5 text-xs text-text-main/75 tabular-nums"
    >
      <Clock className="h-3.5 w-3.5 shrink-0 text-brand-primary" aria-hidden="true" />
      <span className="hidden sm:inline">{DATE_FORMATTER.format(now)}</span>
      <span className="hidden sm:inline text-text-main/40">•</span>
      <span className="font-semibold text-text-main">{TIME_FORMATTER.format(now)}</span>
    </div>
  );
}
