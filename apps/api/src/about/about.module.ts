import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AdminAboutController, PublicAboutController } from './about.controller';
import { AboutService } from './about.service';

@Module({
  imports: [AuthModule],
  controllers: [PublicAboutController, AdminAboutController],
  providers: [AboutService],
  exports: [AboutService],
})
export class AboutModule {}
