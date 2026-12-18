import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AdminBannersController, BannersController } from './banners.controller';
import { BannersService } from './banners.service';

@Module({
  imports: [AuthModule],
  controllers: [BannersController, AdminBannersController],
  providers: [BannersService],
  exports: [BannersService],
})
export class BannersModule {}
