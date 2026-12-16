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
  type BrandOption,
  type CreateBrandRequest,
  CreateBrandRequestSchema,
  type ReorderBrandsRequest,
  ReorderBrandsRequestSchema,
  type UpdateBrandRequest,
  UpdateBrandRequestSchema,
} from '@hungphu/shared';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import {
  RequireAnyPermissions,
  RequirePermissions,
} from '../auth/decorators/permissions.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { AuthGuard } from '../auth/guards/auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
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
@ApiForbiddenResponse({ description: 'ADMIN or EDITOR with required permission' })
@Controller('admin/brands')
@UseGuards(AuthGuard, RolesGuard, PermissionsGuard)
@Roles('ADMIN', 'EDITOR')
export class AdminBrandsController {
  constructor(private readonly brandsService: BrandsService) {}

  @Get()
  @RequireAnyPermissions('MANAGE_BRANDS', 'MANAGE_POSTS')
  @ApiOkResponse({
    description: 'List active/inactive ecosystem brands (compact BrandOption if EDITOR only has MANAGE_POSTS)',
  })
  findAllAdmin(@CurrentUser() actor: AuthUser): Promise<PrismaBrand[] | BrandOption[]> {
    if (actor.role === 'ADMIN' || actor.permissions.includes('MANAGE_BRANDS')) {
      return this.brandsService.findAllAdmin();
    }
    return this.brandsService.findAllAdminOptions();
  }

  @Post()
  @RequirePermissions('MANAGE_BRANDS')
  @ApiOkResponse({ description: 'Create a new ecosystem brand' })
  create(
    @Body(new ZodValidationPipe(CreateBrandRequestSchema)) body: CreateBrandRequest
  ): Promise<PrismaBrand> {
    return this.brandsService.create(body);
  }

  @Patch('reorder')
  @RequirePermissions('MANAGE_BRANDS')
  @ApiOkResponse({ description: 'Update sortOrder for multiple ecosystem brands' })
  reorder(
    @Body(new ZodValidationPipe(ReorderBrandsRequestSchema)) body: ReorderBrandsRequest
  ): Promise<PrismaBrand[]> {
    return this.brandsService.reorder(body);
  }

  @Patch(':id')
  @RequirePermissions('MANAGE_BRANDS')
  @ApiOkResponse({ description: 'Update ecosystem brand details (slug cannot be changed)' })
  @ApiNotFoundResponse({ description: 'Brand not found' })
  updateById(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(UpdateBrandRequestSchema)) body: UpdateBrandRequest
  ): Promise<PrismaBrand> {
    return this.brandsService.updateById(id, body);
  }

  @Delete(':id')
  @RequirePermissions('MANAGE_BRANDS')
  @ApiOkResponse({ description: 'Soft-delete an ecosystem brand' })
  @ApiNotFoundResponse({ description: 'Brand not found' })
  removeById(@Param('id', ParseUUIDPipe) id: string): Promise<{ message: string }> {
    return this.brandsService.removeById(id);
  }
}
