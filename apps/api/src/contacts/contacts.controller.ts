import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type ContactRequest,
  ContactRequestSchema,
  type ContactStatus,
  ContactStatusSchema,
  type UpdateContactStatusRequest,
  UpdateContactStatusRequestSchema,
} from '@hungphu/shared';
import type { Request } from 'express';
import { RequirePermissions } from '../auth/decorators/permissions.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { AuthGuard } from '../auth/guards/auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ACCESS_TOKEN_COOKIE_NAME } from '../common/cookies';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { ContactsService } from './contacts.service';

function extractClientIp(request: Request): string {
  return request.ip || request.socket.remoteAddress || 'unknown';
}

@ApiTags('Contacts (Public)')
@Controller('contacts')
export class PublicContactsController {
  constructor(private readonly contactsService: ContactsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Submit public contact form (Turnstile + IP rate limit)' })
  create(
    @Body(new ZodValidationPipe(ContactRequestSchema)) body: ContactRequest,
    @Req() request: Request
  ) {
    return this.contactsService.submitPublic(body, extractClientIp(request));
  }
}

@ApiTags('Contacts (Admin)')
@ApiCookieAuth(ACCESS_TOKEN_COOKIE_NAME)
@UseGuards(AuthGuard, RolesGuard, PermissionsGuard)
@Roles('ADMIN', 'EDITOR')
@RequirePermissions('MANAGE_CONTACTS')
@Controller('admin/contacts')
export class AdminContactsController {
  constructor(private readonly contactsService: ContactsService) {}

  @Get()
  @ApiOperation({ summary: 'List paginated contact submissions for CMS management' })
  findAll(
    @Query('status') statusRaw?: string,
    @Query('q') q?: string,
    @Query('page') pageRaw?: string,
    @Query('pageSize') pageSizeRaw?: string
  ) {
    const parsedStatus = statusRaw ? ContactStatusSchema.safeParse(statusRaw) : null;
    const status: ContactStatus | undefined = parsedStatus?.success ? parsedStatus.data : undefined;
    const parsedPage = pageRaw ? Number.parseInt(pageRaw, 10) : undefined;
    const parsedPageSize = pageSizeRaw ? Number.parseInt(pageSizeRaw, 10) : undefined;

    return this.contactsService.findAllAdmin({
      status,
      q,
      page: Number.isNaN(parsedPage ?? NaN) ? undefined : parsedPage,
      pageSize: Number.isNaN(parsedPageSize ?? NaN) ? undefined : parsedPageSize,
    });
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Update contact status (NEW or PROCESSED)' })
  updateStatus(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body(new ZodValidationPipe(UpdateContactStatusRequestSchema)) body: UpdateContactStatusRequest
  ) {
    return this.contactsService.updateStatus(id, body);
  }

  @Post(':id/retry-email')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Retry sending notification email for EMAIL_FAILED contact' })
  retryEmail(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) {
    return this.contactsService.retryEmail(id);
  }

  @Delete(':id')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Permanently delete a contact submission (ADMIN only)' })
  removeById(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) {
    return this.contactsService.removeById(id);
  }
}
