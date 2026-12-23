import { Global, Module } from '@nestjs/common';
import { ContentEventsController } from './content-events.controller';
import { ContentEventsService } from './content-events.service';
import { ReviewExpirationService } from './review-expiration.service';

@Global()
@Module({
  controllers: [ContentEventsController],
  providers: [ContentEventsService, ReviewExpirationService],
  exports: [ContentEventsService, ReviewExpirationService],
})
export class ContentEventsModule {}
