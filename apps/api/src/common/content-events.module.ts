import { Global, Module } from '@nestjs/common';
import { ContentEventsController } from './content-events.controller';
import { ContentEventsService } from './content-events.service';

@Global()
@Module({
  controllers: [ContentEventsController],
  providers: [ContentEventsService],
  exports: [ContentEventsService],
})
export class ContentEventsModule {}
