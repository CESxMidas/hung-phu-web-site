import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthModule } from './auth/auth.module';
import { BrandsModule } from './brands/brands.module';
import { OriginCheckGuard } from './common/guards/origin-check.guard';
import { HealthModule } from './health/health.module';
import { MediaModule } from './media/media.module';
import { PostsModule } from './posts/posts.module';
import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    PrismaModule,
    AuthModule,
    UsersModule,
    BrandsModule,
    PostsModule,
    MediaModule,
    HealthModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: OriginCheckGuard,
    },
  ],
})
export class AppModule {}
