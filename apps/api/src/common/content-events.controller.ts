import { Controller, type MessageEvent, Sse } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Observable } from 'rxjs';
import { ContentEventsService } from './content-events.service';

@ApiTags('Events (Public)')
@Controller('events')
export class ContentEventsController {
  constructor(private readonly contentEvents: ContentEventsService) {}

  @Sse('content')
  @ApiOperation({ summary: 'Stream realtime content change notifications for public web' })
  streamContentEvents(): Observable<MessageEvent> {
    return this.contentEvents.stream();
  }
}
