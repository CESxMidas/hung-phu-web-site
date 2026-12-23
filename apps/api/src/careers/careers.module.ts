import { Module } from '@nestjs/common';
import { ContactsModule } from '../contacts/contacts.module';
import { AdminCareersController, PublicCareersController } from './careers.controller';
import { CareersService } from './careers.service';

@Module({
  imports: [ContactsModule],
  controllers: [PublicCareersController, AdminCareersController],
  providers: [CareersService],
})
export class CareersModule {}
