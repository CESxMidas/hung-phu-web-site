import { Module } from '@nestjs/common';
import { ContactRateLimitService } from './contact-rate-limit.service';
import { AdminContactsController, PublicContactsController } from './contacts.controller';
import { ContactsService } from './contacts.service';
import { TurnstileService } from './turnstile.service';

@Module({
  controllers: [PublicContactsController, AdminContactsController],
  providers: [ContactsService, TurnstileService, ContactRateLimitService],
  exports: [TurnstileService, ContactRateLimitService],
})
export class ContactsModule {}
