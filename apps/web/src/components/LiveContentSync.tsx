'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000').replace(
  /\/+$/,
  ''
);

export function LiveContentSync() {
  const router = useRouter();

  useEffect(() => {
    if (typeof window === 'undefined' || typeof EventSource === 'undefined') {
      return;
    }

    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    let eventSource: EventSource | null = null;

    try {
      eventSource = new EventSource(`${API_BASE_URL}/events/content`);

      eventSource.onmessage = () => {
        if (debounceTimer) {
          clearTimeout(debounceTimer);
        }
        debounceTimer = setTimeout(() => {
          router.refresh();
        }, 250);
      };

      eventSource.onerror = () => {
        // EventSource tự thử kết nối lại; bỏ qua êm khi API tạm tắt để không làm gián đoạn giao diện
      };
    } catch {
      // Bỏ qua êm nếu trình duyệt không mở được kết nối SSE
    }

    return () => {
      if (debounceTimer) {
        clearTimeout(debounceTimer);
      }
      eventSource?.close();
    };
  }, [router]);

  return null;
}
