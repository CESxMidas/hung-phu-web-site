import { Injectable, type MessageEvent, OnModuleDestroy } from '@nestjs/common';
import { type Observable, Subject, interval, map, merge } from 'rxjs';

export type ContentResource = 'brands' | 'posts' | 'settings' | 'banners' | 'about' | 'careers';

export interface ContentChangeEvent {
  resource: ContentResource;
  updatedAt: string;
}

@Injectable()
export class ContentEventsService implements OnModuleDestroy {
  private readonly subject = new Subject<ContentChangeEvent>();

  notify(resource: ContentResource): void {
    this.subject.next({
      resource,
      updatedAt: new Date().toISOString(),
    });
  }

  // Phát event mặc định (onmessage) khi dữ liệu đổi; heartbeat dùng type 'ping' để giữ kết nối proxy mà không kích hoạt onmessage
  stream(heartbeatMs = 30_000): Observable<MessageEvent> {
    const events$ = this.subject.asObservable().pipe(
      map((payload): MessageEvent => ({
        data: payload,
      }))
    );

    const heartbeat$ = interval(heartbeatMs).pipe(
      map((): MessageEvent => ({
        type: 'ping',
        data: { ping: true },
      }))
    );

    return merge(events$, heartbeat$);
  }

  onModuleDestroy(): void {
    this.subject.complete();
  }
}
