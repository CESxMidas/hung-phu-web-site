import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, UseGuards } from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { type UpdateBrandRequest, UpdateBrandRequestSchema } from '@hungphu/shared';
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
  @ApiOkResponse({ description: 'List active brands ordered by sortOrder' })
  findPublicAll(): Promise<PrismaBrand[]> {
    return this.brandsService.findPublicAll();
  }

  @Get(':slug')
  @ApiOkResponse({ description: 'Get active brand detail by slug' })
  @ApiNotFoundResponse({ description: 'Brand not found or inactive' })
  findPublicBySlug(@Param('slug') slug: string): Promise<PrismaBrand> {
    return this.brandsService.findPublicBySlug(slug);
  }
}

@ApiTags('admin/brands')
@ApiCookieAuth(ACCESS_TOKEN_COOKIE_NAME)
@ApiUnauthorizedResponse({ description: 'Authentication cookie is missing or invalid' })
@ApiForbiddenResponse({ description: 'ADMIN or EDITOR role required' })
@Controller('admin/brands')
@UseGuards(AuthGuard, RolesGuard)
@Roles('ADMIN', 'EDITOR')
export class AdminBrandsController {
  constructor(private readonly brandsService: BrandsService) {}

  @Get()
  @ApiOkResponse({ description: 'List all brands including inactive ones' })
  findAllAdmin(): Promise<PrismaBrand[]> {
    return this.brandsService.findAllAdmin();
  }

  @Patch(':id')
  @ApiOkResponse({ description: 'Update brand details' })
  @ApiNotFoundResponse({ description: 'Brand not found' })
  updateById(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(UpdateBrandRequestSchema)) body: UpdateBrandRequest
  ): Promise<PrismaBrand> {
    return this.brandsService.updateById(id, body);
  }
}
