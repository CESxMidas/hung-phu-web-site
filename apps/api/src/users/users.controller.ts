import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiCookieAuth, ApiForbiddenResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import {
  type AuthUser,
  type CreateUserRequest,
  CreateUserRequestSchema,
  type UpdateUserRequest,
  UpdateUserRequestSchema,
} from '@hungphu/shared';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ACCESS_TOKEN_COOKIE_NAME } from '../common/cookies';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { type PublicUser, UsersService } from './users.service';

@ApiTags('users')
@ApiCookieAuth(ACCESS_TOKEN_COOKIE_NAME)
@ApiForbiddenResponse({ description: 'Admin role required' })
@Controller('users')
@UseGuards(AuthGuard, RolesGuard)
@Roles('ADMIN')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @ApiOkResponse({ description: 'List all admin/editor accounts' })
  findAll(): Promise<PublicUser[]> {
    return this.usersService.findAll();
  }

  @Post()
  @ApiOkResponse({ description: 'Create a new admin/editor account' })
  create(
    @Body(new ZodValidationPipe(CreateUserRequestSchema)) body: CreateUserRequest
  ): Promise<PublicUser> {
    return this.usersService.create(body);
  }

  @Patch(':id')
  @ApiOkResponse({ description: 'Update user role, status, name, or password' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(UpdateUserRequestSchema)) body: UpdateUserRequest,
    @CurrentUser() actor: AuthUser
  ): Promise<PublicUser> {
    return this.usersService.update(id, body, actor.id);
  }
}
