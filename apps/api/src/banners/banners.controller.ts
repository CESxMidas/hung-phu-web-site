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
  type BannerPlacement,
  BannerPlacementSchema,
  type CreateBannerRequest,
  CreateBannerRequestSchema,
  type ReorderBannersRequest,
  ReorderBannersRequestSchema,
  type UpdateBannerRequest,
  UpdateBannerRequestSchema,
} from '@hungphu/shared';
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
  findAllAdmin(): Promise<PrismaBanner[]> {
    return this.bannersService.findAllAdmin();
  }

  @Post()
  @ApiOkResponse({ description: 'Create a new banner and push it to the top (sortOrder = 1)' })
  create(
    @Body(new ZodValidationPipe(CreateBannerRequestSchema)) body: CreateBannerRequest
  ): Promise<PrismaBanner> {
    return this.bannersService.create(body);
  }

  @Patch('reorder')
  @ApiOkResponse({ description: 'Update sortOrder for multiple banners' })
  reorder(
    @Body(new ZodValidationPipe(ReorderBannersRequestSchema)) body: ReorderBannersRequest
  ): Promise<PrismaBanner[]> {
    return this.bannersService.reorder(body);
  }

  @Patch(':id')
  @ApiOkResponse({ description: 'Update banner details' })
  @ApiNotFoundResponse({ description: 'Banner not found' })
  updateById(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(UpdateBannerRequestSchema)) body: UpdateBannerRequest
  ): Promise<PrismaBanner> {
    return this.bannersService.updateById(id, body);
  }

  @Delete(':id')
  @ApiOkResponse({ description: 'Soft-delete a banner' })
  @ApiNotFoundResponse({ description: 'Banner not found' })
  removeById(@Param('id', ParseUUIDPipe) id: string): Promise<{ message: string }> {
    return this.bannersService.removeById(id);
  }
}
