import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import {
  type AuthUser,
  type BannerPlacement,
  BannerPlacementSchema,
  type CreateBannerRequest,
  CreateBannerRequestSchema,
  type ReorderBannersRequest,
  ReorderBannersRequestSchema,
  type ReviewContentRequest,
  ReviewContentRequestSchema,
  type SubmitContentReviewRequest,
  SubmitContentReviewRequestSchema,
  type ToggleContentVisibilityRequest,
  ToggleContentVisibilityRequestSchema,
  type UnpublishContentRequest,
  UnpublishContentRequestSchema,
  type UpdateBannerRequest,
  UpdateBannerRequestSchema,
} from '@hungphu/shared';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ACCESS_TOKEN_COOKIE_NAME } from '../common/cookies';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import type { Banner as PrismaBanner } from '../generated/prisma/client';
import { BannersService } from './banners.service';

@ApiTags('banners')
@Controller('banners')
export class BannersController {
  constructor(private readonly bannersService: BannersService) {}

  @Get()
  @ApiOkResponse({ description: 'List currently active public banners by placement' })
  findPublicAll(@Query('placement') placementRaw?: string): Promise<PrismaBanner[]> {
    const parsed = placementRaw ? BannerPlacementSchema.safeParse(placementRaw) : null;
    const placement: BannerPlacement = parsed?.success ? parsed.data : 'HOME_HERO';
    return this.bannersService.findPublicAll(placement);
  }
}

@ApiTags('admin/banners')
@ApiCookieAuth(ACCESS_TOKEN_COOKIE_NAME)
@ApiUnauthorizedResponse({ description: 'Authentication cookie is missing or invalid' })
@ApiForbiddenResponse({ description: 'Requires ADMIN or EDITOR role' })
@Controller('admin/banners')
@UseGuards(AuthGuard, RolesGuard)
@Roles('ADMIN', 'EDITOR')
export class AdminBannersController {
  constructor(private readonly bannersService: BannersService) {}

  @Get()
  @ApiOkResponse({ description: 'List all non-deleted banners ordered by sortOrder' })
  findAllAdmin() {
    return this.bannersService.findAllAdmin();
  }

  @Post()
  @ApiOkResponse({ description: 'Create a new banner and push it to the top (sortOrder = 1)' })
  create(
    @Body(new ZodValidationPipe(CreateBannerRequestSchema)) body: CreateBannerRequest,
    @CurrentUser() actor: AuthUser
  ) {
    return this.bannersService.create(body, actor);
  }

  @Patch('reorder')
  @Roles('ADMIN')
  @ApiOkResponse({ description: 'Update sortOrder for multiple banners (ADMIN only)' })
  reorder(
    @Body(new ZodValidationPipe(ReorderBannersRequestSchema)) body: ReorderBannersRequest
  ) {
    return this.bannersService.reorder(body);
  }

  @Patch(':id')
  @ApiOkResponse({ description: 'Update banner details' })
  @ApiNotFoundResponse({ description: 'Banner not found' })
  updateById(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(UpdateBannerRequestSchema)) body: UpdateBannerRequest,
    @CurrentUser() actor: AuthUser
  ) {
    return this.bannersService.updateById(id, body, actor);
  }

  @Post(':id/submit-review')
  @ApiOkResponse({ description: 'Submit draft/rejected banner for ADMIN review' })
  submitReview(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(SubmitContentReviewRequestSchema))
    body: SubmitContentReviewRequest,
    @CurrentUser() actor: AuthUser
  ) {
    return this.bannersService.submitReview(id, body ?? {}, actor);
  }

  @Post(':id/review')
  @Roles('ADMIN')
  @ApiOkResponse({
    description: 'Review banner (ADMIN only: PUBLISH_NOW, SCHEDULE, REJECT, RETURN_TO_DRAFT)',
  })
  reviewById(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(ReviewContentRequestSchema)) body: ReviewContentRequest,
    @CurrentUser() actor: AuthUser
  ) {
    return this.bannersService.reviewById(id, body, actor);
  }

  @Post(':id/unpublish')
  @ApiOkResponse({
    description: 'Unpublish banner to DRAFT (ADMIN) or withdraw own PENDING_REVIEW item (EDITOR)',
  })
  unpublishById(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(UnpublishContentRequestSchema)) body: UnpublishContentRequest,
    @CurrentUser() actor: AuthUser
  ) {
    return this.bannersService.unpublishById(id, body ?? {}, actor);
  }

  @Patch(':id/visibility')
  @Roles('ADMIN')
  @ApiOkResponse({ description: 'Hide or show banner (ADMIN only)' })
  toggleVisibilityById(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(ToggleContentVisibilityRequestSchema))
    body: ToggleContentVisibilityRequest,
    @CurrentUser() actor: AuthUser
  ) {
    return this.bannersService.toggleVisibilityById(id, body, actor);
  }

  @Delete(':id')
  @ApiOkResponse({ description: 'Soft-delete a banner' })
  @ApiNotFoundResponse({ description: 'Banner not found' })
  removeById(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() actor: AuthUser
  ): Promise<{ message: string }> {
    return this.bannersService.removeById(id, actor);
  }
}
