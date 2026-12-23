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
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type AuthUser,
  type CreatePostRequest,
  CreatePostRequestSchema,
  type PostStatus,
  PostStatusSchema,
  type RestorePostRevisionRequest,
  RestorePostRevisionRequestSchema,
  type ReviewPostRequest,
  ReviewPostRequestSchema,
  type SubmitPostReviewRequest,
  SubmitPostReviewRequestSchema,
  type ToggleContentVisibilityRequest,
  ToggleContentVisibilityRequestSchema,
  type UnpublishPostRequest,
  UnpublishPostRequestSchema,
  type UpdatePostRequest,
  UpdatePostRequestSchema,
} from '@hungphu/shared';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ACCESS_TOKEN_COOKIE_NAME } from '../common/cookies';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { PostsService } from './posts.service';

@ApiTags('Posts (Public)')
@Controller('posts')
export class PublicPostsController {
  constructor(private readonly postsService: PostsService) {}

  @Get()
  @ApiOperation({ summary: 'List paginated published posts currently visible to public visitors' })
  findAll(
    @Query('brandSlug') brandSlug?: string,
    @Query('q') q?: string,
    @Query('page') pageRaw?: string,
    @Query('pageSize') pageSizeRaw?: string,
    @Query('limit') limitRaw?: string
  ) {
    const parsedPage = pageRaw ? Number.parseInt(pageRaw, 10) : undefined;
    const parsedPageSize = pageSizeRaw ? Number.parseInt(pageSizeRaw, 10) : undefined;
    const parsedLimit = limitRaw ? Number.parseInt(limitRaw, 10) : undefined;
    return this.postsService.findPublicAll({
      brandSlug,
      q,
      page: Number.isNaN(parsedPage ?? NaN) ? undefined : parsedPage,
      pageSize: Number.isNaN(parsedPageSize ?? NaN) ? undefined : parsedPageSize,
      limit: Number.isNaN(parsedLimit ?? NaN) ? undefined : parsedLimit,
    });
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Get a published post detail by slug' })
  findBySlug(@Param('slug') slug: string) {
    return this.postsService.findPublicBySlug(slug);
  }
}

@ApiTags('Posts (Admin)')
@ApiCookieAuth(ACCESS_TOKEN_COOKIE_NAME)
@UseGuards(AuthGuard, RolesGuard)
@Roles('ADMIN', 'EDITOR')
@Controller('admin/posts')
export class AdminPostsController {
  constructor(private readonly postsService: PostsService) {}

  @Get()
  @ApiOperation({ summary: 'List all non-deleted posts for CMS management' })
  findAll(@Query('status') statusRaw?: string, @Query('q') q?: string) {
    const parsedStatus = statusRaw ? PostStatusSchema.safeParse(statusRaw) : null;
    const status: PostStatus | undefined = parsedStatus?.success ? parsedStatus.data : undefined;
    return this.postsService.findAllAdmin({ status, q });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get post detail by ID for editing (including parallel draft)' })
  findById(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) {
    return this.postsService.findByIdAdmin(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create a new post (EDITOR: DRAFT/PENDING_REVIEW; ADMIN: any status)' })
  create(
    @Body(new ZodValidationPipe(CreatePostRequestSchema)) body: CreatePostRequest,
    @CurrentUser() actor: AuthUser
  ) {
    return this.postsService.create(body, actor);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Update post content using compare-and-set version locking (EDITOR edits on PUBLISHED save to post_drafts)',
  })
  update(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body(new ZodValidationPipe(UpdatePostRequestSchema)) body: UpdatePostRequest,
    @CurrentUser() actor: AuthUser
  ) {
    return this.postsService.updateById(id, body, actor);
  }

  @Post(':id/submit-review')
  @ApiOperation({ summary: 'Submit post or parallel draft for ADMIN review' })
  submitReview(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body(new ZodValidationPipe(SubmitPostReviewRequestSchema)) body: SubmitPostReviewRequest,
    @CurrentUser() actor: AuthUser
  ) {
    return this.postsService.submitReview(id, body ?? {}, actor);
  }

  @Post(':id/review')
  @Roles('ADMIN')
  @ApiOperation({
    summary: 'Review post or parallel draft (ADMIN only: PUBLISH_NOW, SCHEDULE, APPROVE_DRAFT, REJECT, RETURN_TO_DRAFT)',
  })
  review(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body(new ZodValidationPipe(ReviewPostRequestSchema)) body: ReviewPostRequest,
    @CurrentUser() actor: AuthUser
  ) {
    return this.postsService.reviewById(id, body, actor);
  }

  @Post(':id/unpublish')
  @Roles('ADMIN', 'EDITOR')
  @ApiOperation({
    summary:
      'Unpublish post back to DRAFT (ADMIN: any post) or withdraw own PENDING_REVIEW item to DRAFT (EDITOR)',
  })
  unpublish(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body(new ZodValidationPipe(UnpublishPostRequestSchema)) body: UnpublishPostRequest,
    @CurrentUser() actor: AuthUser
  ) {
    return this.postsService.unpublishById(id, body ?? {}, actor);
  }

  @Patch(':id/visibility')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Hide or show a post on public web (ADMIN only)' })
  toggleVisibility(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body(new ZodValidationPipe(ToggleContentVisibilityRequestSchema))
    body: ToggleContentVisibilityRequest,
    @CurrentUser() actor: AuthUser
  ) {
    return this.postsService.toggleVisibilityById(id, body, actor);
  }

  @Get(':id/revisions')
  @ApiOperation({ summary: 'List immutable post revision history' })
  findRevisions(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) {
    return this.postsService.findRevisions(id);
  }

  @Post(':id/revisions/:revisionId/restore')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Restore post content from an immutable revision snapshot (ADMIN only)' })
  restoreRevision(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Param('revisionId', new ParseUUIDPipe({ version: '4' })) revisionId: string,
    @Body(new ZodValidationPipe(RestorePostRevisionRequestSchema))
    body: RestorePostRevisionRequest,
    @CurrentUser() actor: AuthUser
  ) {
    return this.postsService.restoreRevisionById(id, revisionId, body ?? {}, actor);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Soft-delete a post (ADMIN: any; EDITOR: own posts only)' })
  remove(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @CurrentUser() actor: AuthUser
  ) {
    return this.postsService.removeById(id, actor);
  }
}
