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
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  type AuthUser,
  type CreateJobApplicationRequest,
  CreateJobApplicationRequestSchema,
  type CreateJobPostingRequest,
  CreateJobPostingRequestSchema,
  type JobApplicationStatus,
  JobApplicationStatusSchema,
  type JobEmploymentType,
  JobEmploymentTypeSchema,
  type ReviewContentRequest,
  ReviewContentRequestSchema,
  type SubmitContentReviewRequest,
  SubmitContentReviewRequestSchema,
  type ToggleContentVisibilityRequest,
  ToggleContentVisibilityRequestSchema,
  type UnpublishContentRequest,
  UnpublishContentRequestSchema,
  type UpdateJobApplicationRequest,
  UpdateJobApplicationRequestSchema,
  type UpdateJobPostingRequest,
  UpdateJobPostingRequestSchema,
} from '@hungphu/shared';
import type { Request } from 'express';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { AuthGuard } from '../auth/guards/auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { ACCESS_TOKEN_COOKIE_NAME } from '../common/cookies';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { CareersService, type UploadedCvFile } from './careers.service';

const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function extractClientIp(request: Request): string {
  return request.ip || request.socket.remoteAddress || 'unknown';
}

@ApiTags('Careers (Public)')
@Controller('careers')
export class PublicCareersController {
  constructor(private readonly careersService: CareersService) {}

  @Get('jobs')
  @ApiOperation({ summary: 'List active and non-expired job postings' })
  findPublicJobs(
    @Query('department') department?: string,
    @Query('type') typeRaw?: string
  ) {
    const parsedType = typeRaw ? JobEmploymentTypeSchema.safeParse(typeRaw) : null;
    const type: JobEmploymentType | undefined = parsedType?.success ? parsedType.data : undefined;

    return this.careersService.findPublicJobs({
      department,
      type,
    });
  }

  @Post('upload-cv')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: MAX_UPLOAD_SIZE_BYTES },
    })
  )
  @ApiOperation({ summary: 'Upload applicant CV (PDF/DOC/DOCX <= 5MB) to Cloudinary raw storage' })
  uploadCv(
    @UploadedFile() file: UploadedCvFile | undefined,
    @Req() request: Request
  ) {
    return this.careersService.uploadCv(file, extractClientIp(request));
  }

  @Post('applications')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Submit job application with CV file or CV link and Turnstile check' })
  submitApplication(
    @Body(new ZodValidationPipe(CreateJobApplicationRequestSchema))
    body: CreateJobApplicationRequest,
    @Req() request: Request
  ) {
    return this.careersService.submitApplication(body, extractClientIp(request));
  }
}

@ApiTags('Careers (Admin)')
@ApiCookieAuth(ACCESS_TOKEN_COOKIE_NAME)
@UseGuards(AuthGuard, RolesGuard)
@Roles('ADMIN', 'EDITOR')
@Controller('admin/careers')
export class AdminCareersController {
  constructor(private readonly careersService: CareersService) {}

  @Get('jobs')
  @ApiOperation({ summary: 'List all non-deleted job postings with application count' })
  findAllJobs() {
    return this.careersService.findAllAdminJobs();
  }

  @Post('jobs')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new job posting (auto pushes to top with sortOrder = 1)' })
  createJob(
    @Body(new ZodValidationPipe(CreateJobPostingRequestSchema)) body: CreateJobPostingRequest,
    @CurrentUser() actor: AuthUser
  ) {
    return this.careersService.createJob(body, actor);
  }

  @Patch('jobs/:id')
  @ApiOperation({ summary: 'Update a job posting (slug stays locked)' })
  updateJob(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body(new ZodValidationPipe(UpdateJobPostingRequestSchema)) body: UpdateJobPostingRequest,
    @CurrentUser() actor: AuthUser
  ) {
    return this.careersService.updateJob(id, body, actor);
  }

  @Post('jobs/:id/submit-review')
  @ApiOperation({ summary: 'Submit draft/rejected job posting for ADMIN review' })
  submitJobReview(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body(new ZodValidationPipe(SubmitContentReviewRequestSchema))
    body: SubmitContentReviewRequest,
    @CurrentUser() actor: AuthUser
  ) {
    return this.careersService.submitJobReview(id, body ?? {}, actor);
  }

  @Post('jobs/:id/review')
  @Roles('ADMIN')
  @ApiOperation({
    summary: 'Review job posting (ADMIN only: PUBLISH_NOW, SCHEDULE, REJECT, RETURN_TO_DRAFT)',
  })
  reviewJob(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body(new ZodValidationPipe(ReviewContentRequestSchema)) body: ReviewContentRequest,
    @CurrentUser() actor: AuthUser
  ) {
    return this.careersService.reviewJobById(id, body, actor);
  }

  @Post('jobs/:id/unpublish')
  @ApiOperation({
    summary: 'Unpublish job posting to DRAFT (ADMIN) or withdraw own PENDING_REVIEW item (EDITOR)',
  })
  unpublishJob(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body(new ZodValidationPipe(UnpublishContentRequestSchema)) body: UnpublishContentRequest,
    @CurrentUser() actor: AuthUser
  ) {
    return this.careersService.unpublishJobById(id, body ?? {}, actor);
  }

  @Patch('jobs/:id/visibility')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Hide or show job posting (ADMIN only)' })
  toggleJobVisibility(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body(new ZodValidationPipe(ToggleContentVisibilityRequestSchema))
    body: ToggleContentVisibilityRequest,
    @CurrentUser() actor: AuthUser
  ) {
    return this.careersService.toggleJobVisibilityById(id, body, actor);
  }

  @Delete('jobs/:id')
  @ApiOperation({ summary: 'Soft delete a job posting' })
  removeJob(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @CurrentUser() actor: AuthUser
  ) {
    return this.careersService.removeJob(id, actor);
  }

  @Get('applications')
  @ApiOperation({ summary: 'List paginated job applications for CMS recruitment management' })
  findApplications(
    @Query('jobId') jobIdRaw?: string,
    @Query('status') statusRaw?: string,
    @Query('search') search?: string,
    @Query('page') pageRaw?: string,
    @Query('pageSize') pageSizeRaw?: string
  ) {
    const jobId = jobIdRaw && UUID_REGEX.test(jobIdRaw.trim()) ? jobIdRaw.trim() : undefined;
    const parsedStatus = statusRaw ? JobApplicationStatusSchema.safeParse(statusRaw) : null;
    const status: JobApplicationStatus | undefined = parsedStatus?.success
      ? parsedStatus.data
      : undefined;
    const parsedPage = pageRaw ? Number.parseInt(pageRaw, 10) : undefined;
    const parsedPageSize = pageSizeRaw ? Number.parseInt(pageSizeRaw, 10) : undefined;

    return this.careersService.findAdminApplications({
      jobId,
      status,
      search,
      page: Number.isNaN(parsedPage ?? NaN) ? undefined : parsedPage,
      pageSize: Number.isNaN(parsedPageSize ?? NaN) ? undefined : parsedPageSize,
    });
  }

  @Patch('applications/:id')
  @ApiOperation({ summary: 'Update candidate application status and recruitment note' })
  updateApplication(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body(new ZodValidationPipe(UpdateJobApplicationRequestSchema))
    body: UpdateJobApplicationRequest
  ) {
    return this.careersService.updateApplication(id, body);
  }

  @Delete('applications/:id')
  @Roles('ADMIN')
  @ApiOperation({ summary: 'Delete a job application permanently (ADMIN only)' })
  removeApplication(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) {
    return this.careersService.removeApplication(id);
  }
}
