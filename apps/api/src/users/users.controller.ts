import {
  Body,
  Controller,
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
  ApiOkResponse,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import {
  type AuthUser,
  type CreateUserRequest,
  CreateUserRequestSchema,
  type UpdateUserRequest,
  UpdateUserRequestSchema,
  UserRoleSchema,
  UserStatusFilterSchema,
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
  @ApiQuery({ name: 'search', required: false, description: 'Filter by fullName or email' })
  @ApiQuery({ name: 'role', required: false, enum: ['ADMIN', 'EDITOR'] })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['PENDING_ACTIVATION', 'ACTIVE', 'LOCKED'],
  })
  @ApiOkResponse({ description: 'List filtered admin/editor accounts ordered oldest to newest' })
  findAll(
    @Query('search') search?: string,
    @Query('role') roleRaw?: string,
    @Query('status') statusRaw?: string
  ): Promise<PublicUser[]> {
    const parsedRole = roleRaw ? UserRoleSchema.safeParse(roleRaw) : null;
    const parsedStatus = statusRaw ? UserStatusFilterSchema.safeParse(statusRaw) : null;
    return this.usersService.findAll({
      search,
      role: parsedRole?.success ? parsedRole.data : undefined,
      status: parsedStatus?.success ? parsedStatus.data : undefined,
    });
  }

  @Post()
  @ApiOkResponse({ description: 'Invite a new admin/editor account via activation link' })
  create(
    @Body(new ZodValidationPipe(CreateUserRequestSchema)) body: CreateUserRequest
  ): Promise<{ user: PublicUser; devInviteUrl?: string; mailSent: boolean }> {
    return this.usersService.create(body);
  }

  @Post(':id/resend-invite')
  @ApiOkResponse({ description: 'Regenerate and resend activation link for pending account' })
  resendInvite(
    @Param('id', ParseUUIDPipe) id: string
  ): Promise<{ message: string; devInviteUrl?: string; mailSent: boolean }> {
    return this.usersService.resendInvite(id);
  }

  @Patch(':id')
  @ApiOkResponse({ description: 'Update user name, role, permissions, or active status' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body(new ZodValidationPipe(UpdateUserRequestSchema)) body: UpdateUserRequest,
    @CurrentUser() actor: AuthUser
  ): Promise<PublicUser> {
    return this.usersService.update(id, body, actor.id);
  }
}
