import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type AuthUser,
  type SiteSettings,
  type UpdateSiteSettingsRequest,
  UpdateSiteSettingsRequestSchema,
} from '@hungphu/shared';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ACCESS_TOKEN_COOKIE_NAME } from '../common/cookies';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { SettingsService } from './settings.service';

@ApiTags('Settings (Public)')
@Controller('settings')
export class PublicSettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  @ApiOperation({ summary: 'Get public website settings (contact channels, address, Google Maps)' })
  getPublic(): Promise<SiteSettings> {
    return this.settingsService.getPublic();
  }
}

@ApiTags('Settings (Admin)')
@ApiCookieAuth(ACCESS_TOKEN_COOKIE_NAME)
@UseGuards(AuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin/settings')
export class AdminSettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Patch()
  @ApiOperation({ summary: 'Update site settings (ADMIN only)' })
  update(
    @Body(new ZodValidationPipe(UpdateSiteSettingsRequestSchema)) body: UpdateSiteSettingsRequest,
    @CurrentUser() actor: AuthUser
  ): Promise<SiteSettings> {
    return this.settingsService.update(body, actor);
  }
}
