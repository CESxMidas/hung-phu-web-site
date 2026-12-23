import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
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
  type CreateBrandRequest,
  CreateBrandRequestSchema,
  type ReorderBrandsRequest,
  ReorderBrandsRequestSchema,
  type ReviewContentRequest,
  ReviewContentRequestSchema,
  type SubmitContentReviewRequest,
  SubmitContentReviewRequestSchema,
  type ToggleContentVisibilityRequest,
  ToggleContentVisibilityRequestSchema,
  type UnpublishContentRequest,
  UnpublishContentRequestSchema,
  type UpdateBrandRequest,
  UpdateBrandRequestSchema,
} from '@hungphu/shared';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ACCESS_TOKEN_COOKIE_NAME } from '../common/cookies';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import type { Brand as PrismaBrand } from '../generated/prisma/client';
import { BrandsService } from './brands.service';

@ApiTags('brands')
@Controller('brands')
export class BrandsController {
  constructor(private readonly brandsService: BrandsService) {}

  @Get()
  @ApiOkResponse({ description: 'List active ecosystem brands ordered by sortOrder' })
  findPublicAll(): Promise<PrismaBrand[]> {
    return this.brandsService.findPublicAll();
  }

  @Get(':slug')
  @ApiOkResponse({ description: 'Get active ecosystem brand detail by slug' })
  @ApiNotFoundResponse({ description: 'Brand not found or inactive' })
  findPublicBySlug(@Param('slug') slug: string): Promise<PrismaBrand> {
    return this.brandsService.findPublicBySlug(slug);
  }
}

@ApiTags('admin/brands')
@ApiCookieAuth(ACCESS_TOKEN_COOKIE_NAME)
@ApiUnauthorizedResponse({ description: 'Authentication cookie is missing or invalid' })
@ApiForbiddenResponse({ description: 'Requires ADMIN or EDITOR role' })
@Controller('admin/brands')
@UseGuards(AuthGuard, RolesGuard)
@Roles('ADMIN', 'EDITOR')
export class AdminBrandsController {
  constructor(private readonly brandsService: BrandsService) {}

  @Get()
  @ApiOkResponse({
    description: 'List all active/inactive non-deleted ecosystem brands',
  })
  findAllAdmin() {
    return this.brandsService.findAllAdmin();
  }

  @Post()
  @ApiOkResponse({ description: 'Create a new ecosystem brand' })
  create(
    @Body(new ZodValidationPipe(CreateBrandRequestSchema)) body: CreateBrandRequest,
    @CurrentUser() actor: AuthUser
  ) {
    return this.brandsService.create(body, actor);
  }

  @Patch('reorder')
  @Roles('ADMIN')
  @ApiOkResponse({ description: 'Update sortOrder for multiple ecosystem brands (ADMIN only)' })
  reorder(
    @Body(new ZodValidationPipe(ReorderBrandsRequestSchema)) body: ReorderBrandsRequest
  ) {
    return this.brandsService.reorder(body);
  }

  @Patch(':id')
  @ApiOkResponse({ description: 'Update ecosystem brand details (slug cannot be changed)' })
  @ApiNotFoundResponse({ description: 'Brand not found' })
  updateById(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(UpdateBrandRequestSchema)) body: UpdateBrandRequest,
    @CurrentUser() actor: AuthUser
  ) {
    return this.brandsService.updateById(id, body, actor);
  }

  @Post(':id/submit-review')
  @ApiOkResponse({ description: 'Submit draft/rejected ecosystem brand for ADMIN review' })
  submitReview(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(SubmitContentReviewRequestSchema))
    body: SubmitContentReviewRequest,
    @CurrentUser() actor: AuthUser
  ) {
    return this.brandsService.submitReview(id, body ?? {}, actor);
  }

  @Post(':id/review')
  @Roles('ADMIN')
  @ApiOkResponse({
    description: 'Review ecosystem brand (ADMIN only: PUBLISH_NOW, SCHEDULE, REJECT, RETURN_TO_DRAFT)',
  })
  reviewById(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(ReviewContentRequestSchema)) body: ReviewContentRequest,
    @CurrentUser() actor: AuthUser
  ) {
    return this.brandsService.reviewById(id, body, actor);
  }

  @Post(':id/unpublish')
  @ApiOkResponse({
    description:
      'Unpublish ecosystem brand to DRAFT (ADMIN) or withdraw own PENDING_REVIEW item (EDITOR)',
  })
  unpublishById(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(UnpublishContentRequestSchema)) body: UnpublishContentRequest,
    @CurrentUser() actor: AuthUser
  ) {
    return this.brandsService.unpublishById(id, body ?? {}, actor);
  }

  @Patch(':id/visibility')
  @Roles('ADMIN')
  @ApiOkResponse({ description: 'Hide or show ecosystem brand (ADMIN only)' })
  toggleVisibilityById(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(ToggleContentVisibilityRequestSchema))
    body: ToggleContentVisibilityRequest,
    @CurrentUser() actor: AuthUser
  ) {
    return this.brandsService.toggleVisibilityById(id, body, actor);
  }

  @Delete(':id')
  @ApiOkResponse({ description: 'Soft-delete an ecosystem brand' })
  @ApiNotFoundResponse({ description: 'Brand not found' })
  removeById(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() actor: AuthUser
  ): Promise<{ message: string }> {
    return this.brandsService.removeById(id, actor);
  }
}
