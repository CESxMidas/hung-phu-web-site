import { createHash } from 'node:crypto';
import path from 'node:path';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  type AuthUser,
  type CreateJobApplicationRequest,
  type CreateJobPostingRequest,
  CV_UPLOAD_FOLDER,
  type JobApplicationStatus,
  type JobEmploymentType,
  type ReviewContentRequest,
  type SubmitContentReviewRequest,
  type ToggleContentVisibilityRequest,
  type UnpublishContentRequest,
  type UpdateJobApplicationRequest,
  type UpdateJobPostingRequest,
} from '@hungphu/shared';
import { ContentEventsService } from '../common/content-events.service';
import { ReviewExpirationService } from '../common/review-expiration.service';
import { generateUniqueSlug } from '../common/slug';
import {
  assertAdminOnlyAction,
  assertCanModifyWorkflowItem,
  assertFutureScheduleDate,
  buildAutoReturnedReason,
  computeReviewExpiresAt,
  isReviewExpired,
  normalizeStartOfDayVN,
  throwReviewExpiredError,
} from '../common/workflow-policy';
import { ContactRateLimitService } from '../contacts/contact-rate-limit.service';
import { TurnstileService } from '../contacts/turnstile.service';
import type { JobPosting as PrismaJobPosting, Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

export interface UploadedCvFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

const MAX_CV_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_CV_EXTENSIONS = new Set(['.pdf', '.doc', '.docx']);
const ALLOWED_CV_MIMES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

function stripControlChars(input: string, allowNewlines: boolean): string {
  let result = '';
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    if (code === 127) {
      continue;
    }
    if (code < 32) {
      if (allowNewlines && (code === 10 || code === 13)) {
        result += input[i];
      } else if (code === 9) {
        result += ' ';
      }
      continue;
    }
    result += input[i];
  }
  return result.trim();
}

function normalizeOptionalString(value: string | null | undefined): string | null | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (value === null) {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function sanitizeSearchQuery(raw?: string): string | undefined {
  if (!raw) {
    return undefined;
  }
  const trimmed = raw.trim().slice(0, 100);
  if (!trimmed) {
    return undefined;
  }
  return trimmed.replace(/[\\%_]/g, (char) => `\\${char}`);
}

function parseDateOfBirth(raw: string | null | undefined): Date | null {
  if (!raw) {
    return null;
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }
  const parsed = new Date(`${trimmed}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestException('Ngày sinh không hợp lệ');
  }
  return parsed;
}

function sanitizeFileName(originalname: string): string {
  const base = path.basename(originalname).trim() || 'cv-ung-vien.pdf';
  const cleaned = stripControlChars(base, false).replace(/[/\\:*?"<>|]/g, '-');
  return cleaned.slice(0, 160) || 'cv-ung-vien.pdf';
}

const ADMIN_JOB_INCLUDE = {
  createdBy: {
    select: {
      id: true,
      fullName: true,
      slug: true,
    },
  },
  _count: {
    select: { applications: true },
  },
} as const;

function isJobPostingRecordPublic(
  job: {
    status: string;
    isActive: boolean;
    deletedAt?: Date | null;
    scheduledAt?: Date | null;
    deadline?: Date | null;
  },
  now: Date
): boolean {
  if (!job.isActive || job.deletedAt || job.status !== 'PUBLISHED') {
    return false;
  }
  if (job.scheduledAt && job.scheduledAt.getTime() > now.getTime()) {
    return false;
  }
  if (job.deadline && job.deadline.getTime() < normalizeStartOfDayVN(now).getTime()) {
    return false;
  }
  return true;
}

@Injectable()
export class CareersService {
  private readonly logger = new Logger(CareersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly contentEvents: ContentEventsService,
    private readonly turnstileService: TurnstileService,
    private readonly rateLimitService: ContactRateLimitService,
    @Optional() private readonly reviewExpiration?: ReviewExpirationService
  ) {}

  async findPublicJobs(
    filters?: { department?: string; type?: JobEmploymentType },
    now: Date = new Date()
  ): Promise<PrismaJobPosting[]> {
    const startOfTodayVN = normalizeStartOfDayVN(now);
    const department = filters?.department?.trim();
    const andConditions: Prisma.JobPostingWhereInput[] = [
      {
        OR: [{ scheduledAt: null }, { scheduledAt: { lte: now } }],
      },
      {
        OR: [{ deadline: null }, { deadline: { gte: startOfTodayVN } }],
      },
    ];

    if (department) {
      andConditions.push({
        OR: [
          { departmentVi: { equals: department, mode: 'insensitive' } },
          { departmentEn: { equals: department, mode: 'insensitive' } },
        ],
      });
    }

    return this.prisma.jobPosting.findMany({
      where: {
        deletedAt: null,
        status: 'PUBLISHED',
        isActive: true,
        ...(filters?.type ? { employmentType: filters.type } : {}),
        AND: andConditions,
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async uploadCv(
    file: UploadedCvFile | undefined,
    clientIp: string,
    nowSeconds: number = Math.floor(Date.now() / 1000)
  ): Promise<{ cvFileUrl: string; cvFileName: string }> {
    this.rateLimitService.consumeAttempt(`careers-cv:${clientIp || 'unknown'}`);

    if (!file || !file.buffer || file.buffer.length === 0) {
      throw new BadRequestException('Vui lòng chọn tệp CV để tải lên');
    }

    if (file.size > MAX_CV_SIZE_BYTES || file.buffer.length > MAX_CV_SIZE_BYTES) {
      throw new BadRequestException('Tệp CV không được vượt quá 5MB');
    }

    const safeFileName = sanitizeFileName(file.originalname);
    const ext = path.extname(safeFileName).toLowerCase();
    const mime = (file.mimetype || '').toLowerCase();

    if (!ALLOWED_CV_EXTENSIONS.has(ext) || !ALLOWED_CV_MIMES.has(mime)) {
      throw new BadRequestException('Chỉ chấp nhận tệp CV định dạng PDF, DOC hoặc DOCX');
    }

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
    const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
    const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

    if (!cloudName || !apiKey || !apiSecret) {
      throw new ServiceUnavailableException(
        'Dịch vụ tải tệp CV chưa được cấu hình. Vui lòng dán đường dẫn CV trực tuyến (Google Drive/TopCV/LinkedIn).'
      );
    }

    const payloadToSign = `folder=${CV_UPLOAD_FOLDER}&timestamp=${nowSeconds}${apiSecret}`;
    const signature = createHash('sha1').update(payloadToSign).digest('hex');

    const formData = new FormData();
    formData.append(
      'file',
      new Blob([new Uint8Array(file.buffer)], { type: mime }),
      safeFileName
    );
    formData.append('api_key', apiKey);
    formData.append('timestamp', String(nowSeconds));
    formData.append('folder', CV_UPLOAD_FOLDER);
    formData.append('signature', signature);

    let response: Response;
    try {
      response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/raw/upload`, {
        method: 'POST',
        body: formData,
      });
    } catch (error) {
      this.logger.error(
        'Failed to upload CV to Cloudinary',
        error instanceof Error ? error.stack : undefined
      );
      throw new ServiceUnavailableException(
        'Không thể tải tệp CV lên máy chủ lưu trữ lúc này. Vui lòng dùng đường dẫn CV trực tuyến.'
      );
    }

    const payload = (await response.json().catch(() => ({}))) as {
      secure_url?: string;
      error?: { message?: string };
    };

    if (!response.ok || !payload.secure_url) {
      this.logger.warn(
        `Cloudinary CV upload failed (${response.status}): ${payload.error?.message ?? 'unknown error'}`
      );
      throw new ServiceUnavailableException(
        'Tải tệp CV lên chưa thành công. Vui lòng thử lại hoặc dán đường dẫn CV trực tuyến.'
      );
    }

    return {
      cvFileUrl: payload.secure_url,
      cvFileName: safeFileName,
    };
  }

  async submitApplication(
    input: CreateJobApplicationRequest,
    clientIp: string,
    now: Date = new Date()
  ) {
    this.rateLimitService.consumeAttempt(`careers-apply:${clientIp || 'unknown'}`);

    if (input.website && input.website.length > 0) {
      throw new BadRequestException('Invalid submission');
    }

    const cvFileUrl = normalizeOptionalString(input.cvFileUrl) ?? null;
    const cvLinkUrl = normalizeOptionalString(input.cvLinkUrl) ?? null;
    if (!cvFileUrl && !cvLinkUrl) {
      throw new BadRequestException(
        'Vui lòng tải lên tệp CV (PDF/DOC/DOCX) hoặc dán đường dẫn CV trực tuyến.'
      );
    }

    await this.turnstileService.verify(input.turnstileToken, clientIp);

    const job = await this.prisma.jobPosting.findFirst({
      where: { id: input.jobId, deletedAt: null },
      select: { id: true, status: true, isActive: true, scheduledAt: true, deadline: true },
    });

    if (!job) {
      throw new NotFoundException('Vị trí tuyển dụng không tồn tại');
    }

    if (!isJobPostingRecordPublic(job, now)) {
      throw new BadRequestException('Vị trí tuyển dụng này đã đóng hoặc hết hạn nhận hồ sơ');
    }

    const fullName = stripControlChars(input.fullName, false);
    const phone = stripControlChars(input.phone, false);
    const email = stripControlChars(input.email, false);
    const dateOfBirth = parseDateOfBirth(input.dateOfBirth);
    const coverNoteRaw = input.coverNote ? stripControlChars(input.coverNote, true) : '';
    const coverNote = coverNoteRaw.length > 0 ? coverNoteRaw : null;
    const cvFileNameRaw = input.cvFileName ? stripControlChars(input.cvFileName, false) : '';
    const cvFileName = cvFileNameRaw.length > 0 ? cvFileNameRaw : null;

    const created = await this.prisma.jobApplication.create({
      data: {
        jobId: job.id,
        fullName,
        phone,
        email,
        dateOfBirth,
        coverNote,
        cvFileUrl,
        cvFileName,
        cvLinkUrl,
        consentAccepted: true,
        status: 'NEW',
        ipAddress: clientIp || null,
      },
      select: {
        id: true,
        status: true,
      },
    });

    return {
      id: created.id,
      status: created.status,
      message: 'Hồ sơ ứng tuyển của bạn đã được tiếp nhận. Bộ phận Nhân sự sẽ liên hệ sớm nhất.',
    };
  }

  async findAllAdminJobs() {
    const now = new Date();
    await this.reviewExpiration?.expireOverdueReviews(now);

    const rows = await this.prisma.jobPosting.findMany({
      where: { deletedAt: null },
      include: ADMIN_JOB_INCLUDE,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });

    return rows.map((row) => ({
      ...row,
      isPubliclyVisible: isJobPostingRecordPublic(row, now),
    }));
  }

  async createJob(input: CreateJobPostingRequest, actor: AuthUser) {
    const now = new Date();
    const requestedStatus = input.status ?? 'DRAFT';

    if (actor.role !== 'ADMIN' && requestedStatus === 'PUBLISHED') {
      throw new ForbiddenException('Nhân viên không có quyền tự xuất bản tin tuyển dụng');
    }

    const scheduledAt = input.scheduledAt ?? null;
    assertFutureScheduleDate(scheduledAt, now);

    const isActive = actor.role === 'ADMIN' ? (input.isActive ?? true) : true;
    const isPending = requestedStatus === 'PENDING_REVIEW';
    const isPublished = requestedStatus === 'PUBLISHED';

    const submittedAt = isPending ? now : null;
    const reviewExpiresAt = isPending ? computeReviewExpiresAt(now, scheduledAt) : null;
    const publishedAt = isPublished ? (scheduledAt ?? now) : null;

    const created = await this.prisma.$transaction(async (tx) => {
      await tx.jobPosting.updateMany({
        where: { deletedAt: null },
        data: { sortOrder: { increment: 1 } },
      });

      return generateUniqueSlug(
        input.titleVi,
        async (candidateSlug) => {
          const existing = await tx.jobPosting.findUnique({
            where: { slug: candidateSlug },
            select: { id: true },
          });
          return existing !== null;
        },
        (uniqueSlug) =>
          tx.jobPosting.create({
            data: {
              slug: uniqueSlug,
              titleVi: input.titleVi.trim(),
              titleEn: input.titleEn.trim(),
              departmentVi: input.departmentVi.trim(),
              departmentEn: input.departmentEn.trim(),
              employmentType: input.employmentType,
              locationVi: input.locationVi.trim(),
              locationEn: input.locationEn.trim(),
              salaryRangeVi: normalizeOptionalString(input.salaryRangeVi) ?? null,
              salaryRangeEn: normalizeOptionalString(input.salaryRangeEn) ?? null,
              quantity: input.quantity,
              deadline: input.deadline ?? null,
              summaryVi: input.summaryVi.trim(),
              summaryEn: input.summaryEn.trim(),
              descriptionVi: input.descriptionVi.trim(),
              descriptionEn: input.descriptionEn.trim(),
              requirementsVi: input.requirementsVi.trim(),
              requirementsEn: input.requirementsEn.trim(),
              benefitsVi: input.benefitsVi.trim(),
              benefitsEn: input.benefitsEn.trim(),
              thumbnailUrl: normalizeOptionalString(input.thumbnailUrl) ?? null,
              isActive,
              status: requestedStatus,
              scheduledAt,
              submittedAt,
              reviewExpiresAt,
              publishedAt,
              createdById: actor.id,
              updatedById: actor.id,
              sortOrder: 1,
            },
            include: ADMIN_JOB_INCLUDE,
          })
      );
    });

    this.contentEvents.notify('careers');
    return {
      ...created,
      isPubliclyVisible: isJobPostingRecordPublic(created, now),
    };
  }

  async updateJob(id: string, input: UpdateJobPostingRequest, actor: AuthUser) {
    const now = new Date();
    const existing = await this.prisma.jobPosting.findFirst({
      where: { id, deletedAt: null },
      select: {
        id: true,
        status: true,
        scheduledAt: true,
        createdById: true,
      },
    });

    if (!existing) {
      throw new NotFoundException('Job posting not found');
    }

    assertCanModifyWorkflowItem(actor, existing, 'chỉnh sửa');

    if (actor.role !== 'ADMIN' && input.status === 'PUBLISHED') {
      throw new ForbiddenException('Nhân viên không có quyền tự xuất bản tin tuyển dụng');
    }
    if (actor.role !== 'ADMIN' && input.isActive !== undefined) {
      throw new ForbiddenException('Chỉ Quản lý (ADMIN) mới có quyền Ẩn/Hiện tin tuyển dụng');
    }

    if (input.scheduledAt) {
      assertFutureScheduleDate(input.scheduledAt, now);
    }

    let nextStatus = input.status ?? existing.status;
    if (actor.role !== 'ADMIN' && existing.status === 'REJECTED' && input.status === undefined) {
      nextStatus = 'DRAFT';
    }

    const nextScheduledAt =
      input.scheduledAt !== undefined ? input.scheduledAt : existing.scheduledAt;

    let statusTimingPatch: Record<string, unknown> = {};
    if (nextStatus === 'PENDING_REVIEW') {
      const submittedAt = existing.status === 'PENDING_REVIEW' ? undefined : now;
      statusTimingPatch = {
        ...(submittedAt ? { submittedAt } : {}),
        reviewExpiresAt: computeReviewExpiresAt(now, nextScheduledAt),
        rejectionReason: null,
        autoReturnedReason: null,
      };
    } else if (nextStatus === 'PUBLISHED' && existing.status !== 'PUBLISHED') {
      statusTimingPatch = {
        publishedAt: nextScheduledAt ?? now,
        submittedAt: null,
        reviewExpiresAt: null,
        rejectionReason: null,
        autoReturnedReason: null,
      };
    } else if (nextStatus === 'DRAFT' && existing.status !== 'DRAFT') {
      statusTimingPatch = {
        submittedAt: null,
        reviewExpiresAt: null,
        rejectionReason: null,
        autoReturnedReason: null,
      };
    } else {
      statusTimingPatch = {
        autoReturnedReason: null,
      };
    }

    const updated = await this.prisma.jobPosting.update({
      where: { id },
      data: {
        ...(input.titleVi !== undefined ? { titleVi: input.titleVi.trim() } : {}),
        ...(input.titleEn !== undefined ? { titleEn: input.titleEn.trim() } : {}),
        ...(input.departmentVi !== undefined
          ? { departmentVi: input.departmentVi.trim() }
          : {}),
        ...(input.departmentEn !== undefined
          ? { departmentEn: input.departmentEn.trim() }
          : {}),
        ...(input.employmentType !== undefined ? { employmentType: input.employmentType } : {}),
        ...(input.locationVi !== undefined ? { locationVi: input.locationVi.trim() } : {}),
        ...(input.locationEn !== undefined ? { locationEn: input.locationEn.trim() } : {}),
        ...(input.salaryRangeVi !== undefined
          ? { salaryRangeVi: normalizeOptionalString(input.salaryRangeVi) }
          : {}),
        ...(input.salaryRangeEn !== undefined
          ? { salaryRangeEn: normalizeOptionalString(input.salaryRangeEn) }
          : {}),
        ...(input.quantity !== undefined ? { quantity: input.quantity } : {}),
        ...(input.deadline !== undefined ? { deadline: input.deadline } : {}),
        ...(input.summaryVi !== undefined ? { summaryVi: input.summaryVi.trim() } : {}),
        ...(input.summaryEn !== undefined ? { summaryEn: input.summaryEn.trim() } : {}),
        ...(input.descriptionVi !== undefined
          ? { descriptionVi: input.descriptionVi.trim() }
          : {}),
        ...(input.descriptionEn !== undefined
          ? { descriptionEn: input.descriptionEn.trim() }
          : {}),
        ...(input.requirementsVi !== undefined
          ? { requirementsVi: input.requirementsVi.trim() }
          : {}),
        ...(input.requirementsEn !== undefined
          ? { requirementsEn: input.requirementsEn.trim() }
          : {}),
        ...(input.benefitsVi !== undefined ? { benefitsVi: input.benefitsVi.trim() } : {}),
        ...(input.benefitsEn !== undefined ? { benefitsEn: input.benefitsEn.trim() } : {}),
        ...(input.thumbnailUrl !== undefined
          ? { thumbnailUrl: normalizeOptionalString(input.thumbnailUrl) }
          : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        ...(input.scheduledAt !== undefined ? { scheduledAt: input.scheduledAt } : {}),
        ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
        ...(nextStatus !== existing.status ? { status: nextStatus } : {}),
        ...statusTimingPatch,
        updatedById: actor.id,
      },
      include: ADMIN_JOB_INCLUDE,
    });

    this.contentEvents.notify('careers');
    return {
      ...updated,
      isPubliclyVisible: isJobPostingRecordPublic(updated, now),
    };
  }

  async submitJobReview(id: string, input: SubmitContentReviewRequest, actor: AuthUser) {
    const now = new Date();
    const existing = await this.prisma.jobPosting.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, status: true, scheduledAt: true, createdById: true },
    });
    if (!existing) {
      throw new NotFoundException('Job posting not found');
    }

    assertCanModifyWorkflowItem(actor, existing, 'gửi duyệt');
    if (existing.status === 'PUBLISHED') {
      throw new BadRequestException('Tin tuyển dụng đã ở trạng thái xuất bản');
    }

    const parsedSchedule =
      input.scheduledAt === undefined
        ? existing.scheduledAt
        : input.scheduledAt === null
          ? null
          : new Date(input.scheduledAt);
    if (parsedSchedule && Number.isNaN(parsedSchedule.getTime())) {
      throw new BadRequestException('Thời gian hẹn lịch không hợp lệ');
    }
    assertFutureScheduleDate(parsedSchedule, now);

    const updated = await this.prisma.jobPosting.update({
      where: { id },
      data: {
        status: 'PENDING_REVIEW',
        scheduledAt: parsedSchedule,
        submittedAt: now,
        reviewExpiresAt: computeReviewExpiresAt(now, parsedSchedule),
        rejectionReason: null,
        autoReturnedReason: null,
        updatedById: actor.id,
      },
      include: ADMIN_JOB_INCLUDE,
    });

    this.contentEvents.notify('careers');
    return {
      ...updated,
      isPubliclyVisible: isJobPostingRecordPublic(updated, now),
    };
  }

  async reviewJobById(id: string, input: ReviewContentRequest, actor: AuthUser) {
    assertAdminOnlyAction(actor, 'Chỉ Quản lý (ADMIN) mới có quyền phê duyệt tin tuyển dụng');
    const now = new Date();
    const existing = await this.prisma.jobPosting.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, status: true, reviewExpiresAt: true, scheduledAt: true },
    });
    if (!existing) {
      throw new NotFoundException('Job posting not found');
    }

    if (
      isReviewExpired(existing.status, existing.reviewExpiresAt, existing.scheduledAt, now)
    ) {
      const reason = buildAutoReturnedReason(
        existing.reviewExpiresAt,
        existing.scheduledAt,
        now
      );
      await this.prisma.jobPosting.updateMany({
        where: { id, status: 'PENDING_REVIEW', deletedAt: null },
        data: {
          status: 'DRAFT',
          submittedAt: null,
          reviewExpiresAt: null,
          rejectionReason: null,
          autoReturnedReason: reason,
        },
      });
      this.contentEvents.notify('careers');
      throwReviewExpiredError(reason);
    }

    let data: Record<string, unknown>;
    if (input.action === 'PUBLISH_NOW') {
      data = {
        status: 'PUBLISHED',
        isActive: true,
        scheduledAt: null,
        publishedAt: now,
        rejectionReason: null,
        autoReturnedReason: null,
        submittedAt: null,
        reviewExpiresAt: null,
      };
    } else if (input.action === 'SCHEDULE') {
      const scheduledAt = new Date(input.scheduledAt ?? '');
      if (Number.isNaN(scheduledAt.getTime())) {
        throw new BadRequestException('Thời gian hẹn lịch không hợp lệ');
      }
      assertFutureScheduleDate(scheduledAt, now);
      data = {
        status: 'PUBLISHED',
        isActive: true,
        scheduledAt,
        publishedAt: scheduledAt,
        rejectionReason: null,
        autoReturnedReason: null,
        submittedAt: null,
        reviewExpiresAt: null,
      };
    } else if (input.action === 'REJECT') {
      data = {
        status: 'REJECTED',
        rejectionReason: input.rejectionReason?.trim() ?? null,
        autoReturnedReason: null,
        submittedAt: null,
        reviewExpiresAt: null,
        publishedAt: null,
      };
    } else {
      data = {
        status: 'DRAFT',
        rejectionReason: null,
        autoReturnedReason: null,
        submittedAt: null,
        reviewExpiresAt: null,
        publishedAt: null,
        scheduledAt: null,
      };
    }

    const updated = await this.prisma.jobPosting.update({
      where: { id },
      data: {
        ...data,
        updatedById: actor.id,
      },
      include: ADMIN_JOB_INCLUDE,
    });

    this.contentEvents.notify('careers');
    return {
      ...updated,
      isPubliclyVisible: isJobPostingRecordPublic(updated, now),
    };
  }

  async unpublishJobById(id: string, _input: UnpublishContentRequest, actor: AuthUser) {
    const now = new Date();
    const existing = await this.prisma.jobPosting.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, status: true, createdById: true },
    });
    if (!existing) {
      throw new NotFoundException('Job posting not found');
    }

    if (actor.role !== 'ADMIN') {
      if (existing.status !== 'PENDING_REVIEW') {
        throw new ForbiddenException(
          'Chỉ Quản lý (ADMIN) mới có quyền gỡ tin tuyển dụng đã xuất bản về Nháp'
        );
      }
      if (existing.createdById && existing.createdById !== actor.id) {
        throw new ForbiddenException('Nhân viên chỉ được thu hồi tin do chính mình tạo');
      }
    }

    const updated = await this.prisma.jobPosting.update({
      where: { id },
      data: {
        status: 'DRAFT',
        submittedAt: null,
        reviewExpiresAt: null,
        autoReturnedReason: null,
        publishedAt: null,
        ...(actor.role === 'ADMIN' ? { scheduledAt: null } : {}),
        updatedById: actor.id,
      },
      include: ADMIN_JOB_INCLUDE,
    });

    this.contentEvents.notify('careers');
    return {
      ...updated,
      isPubliclyVisible: isJobPostingRecordPublic(updated, now),
    };
  }

  async toggleJobVisibilityById(
    id: string,
    input: ToggleContentVisibilityRequest,
    actor: AuthUser
  ) {
    assertAdminOnlyAction(actor, 'Chỉ Quản lý (ADMIN) mới có quyền Ẩn/Hiện tin tuyển dụng');
    const now = new Date();
    const existing = await this.prisma.jobPosting.findFirst({
      where: { id, deletedAt: null },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('Job posting not found');
    }

    const updated = await this.prisma.jobPosting.update({
      where: { id },
      data: {
        isActive: input.isActive,
        updatedById: actor.id,
      },
      include: ADMIN_JOB_INCLUDE,
    });

    this.contentEvents.notify('careers');
    return {
      ...updated,
      isPubliclyVisible: isJobPostingRecordPublic(updated, now),
    };
  }

  async removeJob(id: string, actor: AuthUser): Promise<void> {
    const existing = await this.prisma.jobPosting.findFirst({
      where: { id, deletedAt: null },
      select: { id: true, status: true, createdById: true },
    });

    if (!existing) {
      throw new NotFoundException('Job posting not found');
    }

    assertCanModifyWorkflowItem(actor, existing, 'xóa');
    if (actor.role !== 'ADMIN' && existing.status === 'PENDING_REVIEW') {
      throw new ForbiddenException(
        'Nhân viên chỉ được xóa tin tuyển dụng ở trạng thái Nháp hoặc Bị từ chối'
      );
    }

    await this.prisma.jobPosting.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false, updatedById: actor.id },
    });

    this.contentEvents.notify('careers');
  }

  async findAdminApplications(options?: {
    jobId?: string;
    status?: JobApplicationStatus;
    search?: string;
    page?: number;
    pageSize?: number;
  }) {
    const safeQuery = sanitizeSearchQuery(options?.search);
    const requestedPageSize = options?.pageSize ?? 12;
    const pageSize =
      Number.isFinite(requestedPageSize) && requestedPageSize > 0
        ? Math.min(Math.trunc(requestedPageSize), 50)
        : 12;
    const requestedPage = options?.page ?? 1;
    const rawPage =
      Number.isFinite(requestedPage) && requestedPage > 0 ? Math.trunc(requestedPage) : 1;

    const where: Prisma.JobApplicationWhereInput = {
      ...(options?.jobId ? { jobId: options.jobId } : {}),
      ...(options?.status ? { status: options.status } : {}),
      ...(safeQuery
        ? {
            OR: [
              { fullName: { contains: safeQuery, mode: 'insensitive' as const } },
              { phone: { contains: safeQuery, mode: 'insensitive' as const } },
              { email: { contains: safeQuery, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const total = await this.prisma.jobApplication.count({ where });
    const totalPages = total > 0 ? Math.ceil(total / pageSize) : 1;
    const page = Math.min(rawPage, totalPages);

    const items = await this.prisma.jobApplication.findMany({
      where,
      include: {
        job: {
          select: {
            id: true,
            slug: true,
            titleVi: true,
            titleEn: true,
            departmentVi: true,
            departmentEn: true,
          },
        },
      },
      orderBy: [{ createdAt: 'desc' }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    });

    return {
      items,
      total,
      page,
      pageSize,
      totalPages,
    };
  }

  async updateApplication(id: string, input: UpdateJobApplicationRequest) {
    const existing = await this.prisma.jobApplication.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Job application not found');
    }

    const adminNote =
      input.adminNote !== undefined
        ? input.adminNote === null
          ? null
          : stripControlChars(input.adminNote, true) || null
        : undefined;

    return this.prisma.jobApplication.update({
      where: { id },
      data: {
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(adminNote !== undefined ? { adminNote } : {}),
      },
      include: {
        job: {
          select: {
            id: true,
            slug: true,
            titleVi: true,
            titleEn: true,
            departmentVi: true,
            departmentEn: true,
          },
        },
      },
    });
  }

  async removeApplication(id: string): Promise<void> {
    const existing = await this.prisma.jobApplication.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Job application not found');
    }

    await this.prisma.jobApplication.delete({ where: { id } });
  }
}
