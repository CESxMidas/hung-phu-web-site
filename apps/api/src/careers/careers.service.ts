import { createHash } from 'node:crypto';
import path from 'node:path';
import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  type CreateJobApplicationRequest,
  type CreateJobPostingRequest,
  CV_UPLOAD_FOLDER,
  type JobApplicationStatus,
  type JobEmploymentType,
  type UpdateJobApplicationRequest,
  type UpdateJobPostingRequest,
} from '@hungphu/shared';
import { ContentEventsService } from '../common/content-events.service';
import { generateUniqueSlug } from '../common/slug';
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

@Injectable()
export class CareersService {
  private readonly logger = new Logger(CareersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly contentEvents: ContentEventsService,
    private readonly turnstileService: TurnstileService,
    private readonly rateLimitService: ContactRateLimitService
  ) {}

  async findPublicJobs(
    filters?: { department?: string; type?: JobEmploymentType },
    now: Date = new Date()
  ): Promise<PrismaJobPosting[]> {
    const department = filters?.department?.trim();
    const andConditions: Prisma.JobPostingWhereInput[] = [
      {
        OR: [{ deadline: null }, { deadline: { gte: now } }],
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
      select: { id: true, isActive: true, deadline: true },
    });

    if (!job) {
      throw new NotFoundException('Vị trí tuyển dụng không tồn tại');
    }

    if (!job.isActive || (job.deadline && job.deadline.getTime() < now.getTime())) {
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
    return this.prisma.jobPosting.findMany({
      where: { deletedAt: null },
      include: {
        _count: {
          select: { applications: true },
        },
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async createJob(input: CreateJobPostingRequest): Promise<PrismaJobPosting> {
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
              isActive: input.isActive,
              sortOrder: 1,
            },
          })
      );
    });

    this.contentEvents.notify('careers');
    return created;
  }

  async updateJob(id: string, input: UpdateJobPostingRequest): Promise<PrismaJobPosting> {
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
        ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      },
    });

    this.contentEvents.notify('careers');
    return updated;
  }

  async removeJob(id: string): Promise<void> {
    const existing = await this.prisma.jobPosting.findFirst({
      where: { id, deletedAt: null },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Job posting not found');
    }

    await this.prisma.jobPosting.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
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
