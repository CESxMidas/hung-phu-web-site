import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type AboutPage,
  type AuthUser,
  type UpdateAboutPageRequest,
  UpdateAboutPageRequestSchema,
} from '@hungphu/shared';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ACCESS_TOKEN_COOKIE_NAME } from '../common/cookies';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { AboutService } from './about.service';

@ApiTags('About (Public)')
@Controller('about')
export class PublicAboutController {
  constructor(private readonly aboutService: AboutService) {}

  @Get()
  @ApiOperation({ summary: 'Get public About page bilingual content' })
  getPublic(): Promise<AboutPage> {
    return this.aboutService.getPublic();
  }
}

@ApiTags('About (Admin)')
@ApiCookieAuth(ACCESS_TOKEN_COOKIE_NAME)
@UseGuards(AuthGuard, RolesGuard)
@Roles('ADMIN', 'EDITOR')
@Controller('admin/about')
export class AdminAboutController {
  constructor(private readonly aboutService: AboutService) {}

  @Patch()
  @ApiOperation({ summary: 'Update singleton About page content (ADMIN & EDITOR)' })
  update(
    @Body(new ZodValidationPipe(UpdateAboutPageRequestSchema)) body: UpdateAboutPageRequest,
    @CurrentUser() actor: AuthUser
  ): Promise<AboutPage> {
    return this.aboutService.update(body, actor);
  }
}
