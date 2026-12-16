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
  type ReviewPostRequest,
  ReviewPostRequestSchema,
  type UpdatePostRequest,
  UpdatePostRequestSchema,
} from '@hungphu/shared';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { AuthGuard } from '../auth/guards/auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ACCESS_TOKEN_COOKIE_NAME } from '../common/cookies';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { PostsService } from './posts.service';

@ApiTags('Posts (Public)')
@Controller('posts')
export class PublicPostsController {
  constructor(private readonly postsService: PostsService) {}

  @Get()
  @ApiOperation({ summary: 'List published posts currently visible to public visitors' })
  findAll(
    @Query('brandSlug') brandSlug?: string,
    @Query('q') q?: string,
    @Query('limit') limitRaw?: string
  ) {
    const parsedLimit = limitRaw ? Number.parseInt(limitRaw, 10) : undefined;
    return this.postsService.findPublicAll({
      brandSlug,
      q,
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
@UseGuards(AuthGuard, RolesGuard, PermissionsGuard)
@Roles('ADMIN', 'EDITOR')
@RequirePermissions('MANAGE_POSTS')
@Controller('admin/posts')
export class AdminPostsController {
  constructor(private readonly postsService: PostsService) {}

  @Get()
  @ApiOperation({ summary: 'List all posts for CMS management' })
  findAll(@Query('status') statusRaw?: string, @Query('q') q?: string) {
    const parsedStatus = statusRaw ? PostStatusSchema.safeParse(statusRaw) : null;
    const status: PostStatus | undefined = parsedStatus?.success ? parsedStatus.data : undefined;
    return this.postsService.findAllAdmin({ status, q });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get post detail by ID for editing' })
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
  @ApiOperation({ summary: 'Update an existing post' })
  update(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body(new ZodValidationPipe(UpdatePostRequestSchema)) body: UpdatePostRequest,
    @CurrentUser() actor: AuthUser
  ) {
    return this.postsService.updateById(id, body, actor);
  }

  @Post(':id/review')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Review a post (ADMIN only: PUBLISH_NOW, SCHEDULE, RETURN_TO_DRAFT)' })
  review(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body(new ZodValidationPipe(ReviewPostRequestSchema)) body: ReviewPostRequest
  ) {
    return this.postsService.reviewById(id, body);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a post (ADMIN: any; EDITOR: own DRAFT only)' })
  remove(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @CurrentUser() actor: AuthUser
  ) {
    return this.postsService.removeById(id, actor);
  }
}
