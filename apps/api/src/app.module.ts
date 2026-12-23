import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AboutModule } from './about/about.module';
import { AuthModule } from './auth/auth.module';
import { BannersModule } from './banners/banners.module';
import { BrandsModule } from './brands/brands.module';
import { CareersModule } from './careers/careers.module';
import { ContentEventsModule } from './common/content-events.module';
import { OriginCheckGuard } from './common/guards/origin-check.guard';
import { ContactsModule } from './contacts/contacts.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { HealthModule } from './health/health.module';
import { MediaModule } from './media/media.module';
import { PostsModule } from './posts/posts.module';
import { PrismaModule } from './prisma/prisma.module';
import { SettingsModule } from './settings/settings.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    PrismaModule,
    ContentEventsModule,
    AuthModule,
    UsersModule,
    AboutModule,
    BannersModule,
    BrandsModule,
    PostsModule,
    CareersModule,
    ContactsModule,
    SettingsModule,
    DashboardModule,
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
