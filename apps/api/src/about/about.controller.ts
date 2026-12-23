import { Body, Controller, Get, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type AboutPage,
  type AuthUser,
  type ReviewAboutRequest,
  ReviewAboutRequestSchema,
  type SubmitAboutReviewRequest,
  SubmitAboutReviewRequestSchema,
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

  @Get()
  @ApiOperation({ summary: 'Get About page live content and pending parallel draft (ADMIN & EDITOR)' })
  getAdmin(): Promise<AboutPage> {
    return this.aboutService.getAdmin();
  }

  @Patch()
  @ApiOperation({
    summary:
      'Update About page content (ADMIN updates live immediately; EDITOR saves into pendingDraft)',
  })
  update(
    @Body(new ZodValidationPipe(UpdateAboutPageRequestSchema)) body: UpdateAboutPageRequest,
    @CurrentUser() actor: AuthUser
  ): Promise<AboutPage> {
    return this.aboutService.update(body, actor);
  }

  @Post('submit-review')
  @ApiOperation({ summary: 'Submit About page draft for ADMIN review' })
  submitReview(
    @Body(new ZodValidationPipe(SubmitAboutReviewRequestSchema)) body: SubmitAboutReviewRequest,
    @CurrentUser() actor: AuthUser
  ): Promise<AboutPage> {
    return this.aboutService.submitReview(body ?? {}, actor);
  }

  @Post('review')
  @Roles('ADMIN')
  @ApiOperation({
    summary: 'Review About page draft (ADMIN only: PUBLISH_NOW, SCHEDULE, REJECT, RETURN_TO_DRAFT)',
  })
  review(
    @Body(new ZodValidationPipe(ReviewAboutRequestSchema)) body: ReviewAboutRequest,
    @CurrentUser() actor: AuthUser
  ): Promise<AboutPage> {
    return this.aboutService.review(body, actor);
  }

  @Post('unpublish')
  @ApiOperation({
    summary: 'Withdraw pending About draft or cancel scheduled apply back to DRAFT',
  })
  unpublish(@CurrentUser() actor: AuthUser): Promise<AboutPage> {
    return this.aboutService.unpublishDraft(actor);
  }
}
