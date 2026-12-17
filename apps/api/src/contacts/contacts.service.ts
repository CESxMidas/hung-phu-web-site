import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import type {
  ContactRequest,
  ContactStatus,
  UpdateContactStatusRequest,
} from '@hungphu/shared';
import { MailService } from '../common/mail.service';
import type { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ContactRateLimitService } from './contact-rate-limit.service';
import { TurnstileService } from './turnstile.service';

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

@Injectable()
export class ContactsService {
  private readonly logger = new Logger(ContactsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
    private readonly turnstileService: TurnstileService,
    private readonly rateLimitService: ContactRateLimitService
  ) {}

  private resolveNotifyEmail(): string {
    return (
      process.env.CONTACT_NOTIFY_EMAIL?.trim() ||
      process.env.SEED_ADMIN_EMAIL?.trim() ||
      'admin@hungphu-placeholder.vn'
    );
  }

  async submitPublic(input: ContactRequest, clientIp: string) {
    this.rateLimitService.consumeAttempt(`contact:${clientIp || 'unknown'}`);

    await this.turnstileService.verify(input.turnstileToken, clientIp);

    const fullName = stripControlChars(input.fullName, false);
    const phone = stripControlChars(input.phone, false);
    const rawEmail = input.email ? stripControlChars(input.email, false) : '';
    const email = rawEmail.length > 0 ? rawEmail : null;
    const subject = stripControlChars(input.subject, false);
    const message = stripControlChars(input.message, true);

    // Luôn lưu vào bảng contacts trước khi gửi email (AGENTS.md mục 7)
    const created = await this.prisma.contact.create({
      data: {
        fullName,
        phone,
        email,
        subject,
        message,
        consentAccepted: true,
        status: 'NEW',
        ipAddress: clientIp || null,
      },
    });

    try {
      await this.mailService.sendContactNotificationEmail({
        to: this.resolveNotifyEmail(),
        contactId: created.id,
        fullName: created.fullName,
        phone: created.phone,
        email: created.email,
        subject: created.subject,
        message: created.message,
        createdAt: created.createdAt,
      });

      return {
        id: created.id,
        status: created.status,
        message: 'Yêu cầu liên hệ của bạn đã được tiếp nhận. Chúng tôi sẽ phản hồi sớm nhất.',
      };
    } catch (error) {
      this.logger.error(
        `Failed to send notification email for contact ${created.id}`,
        error instanceof Error ? error.stack : undefined
      );

      await this.prisma.contact.update({
        where: { id: created.id },
        data: { status: 'EMAIL_FAILED' },
      });

      return {
        id: created.id,
        status: 'EMAIL_FAILED' as ContactStatus,
        message: 'Yêu cầu liên hệ của bạn đã được lưu lại. Bộ phận hỗ trợ sẽ phản hồi sớm nhất.',
      };
    }
  }

  async findAllAdmin(options?: {
    status?: ContactStatus;
    q?: string;
    page?: number;
    pageSize?: number;
  }) {
    const safeQuery = sanitizeSearchQuery(options?.q);
    const requestedPageSize = options?.pageSize ?? 12;
    const pageSize =
      Number.isFinite(requestedPageSize) && requestedPageSize > 0
        ? Math.min(Math.trunc(requestedPageSize), 50)
        : 12;
    const requestedPage = options?.page ?? 1;
    const rawPage =
      Number.isFinite(requestedPage) && requestedPage > 0 ? Math.trunc(requestedPage) : 1;

    const where: Prisma.ContactWhereInput = {
      ...(options?.status ? { status: options.status } : {}),
      ...(safeQuery
        ? {
            OR: [
              { fullName: { contains: safeQuery, mode: 'insensitive' as const } },
              { phone: { contains: safeQuery, mode: 'insensitive' as const } },
              { email: { contains: safeQuery, mode: 'insensitive' as const } },
              { subject: { contains: safeQuery, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const total = await this.prisma.contact.count({ where });
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(rawPage, totalPages);
    const skip = (page - 1) * pageSize;

    const items = await this.prisma.contact.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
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

  async updateStatus(id: string, input: UpdateContactStatusRequest) {
    if (input.status === 'EMAIL_FAILED') {
      throw new BadRequestException('Không thể đặt thủ công trạng thái Lỗi gửi mail');
    }

    const existing = await this.prisma.contact.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy yêu cầu liên hệ');
    }

    return this.prisma.contact.update({
      where: { id },
      data: { status: input.status },
    });
  }

  async retryEmail(id: string) {
    const existing = await this.prisma.contact.findUnique({
      where: { id },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy yêu cầu liên hệ');
    }
    if (existing.status !== 'EMAIL_FAILED') {
      throw new BadRequestException('Chỉ có thể gửi lại email cho liên hệ ở trạng thái Lỗi gửi mail');
    }

    await this.mailService.sendContactNotificationEmail({
      to: this.resolveNotifyEmail(),
      contactId: existing.id,
      fullName: existing.fullName,
      phone: existing.phone,
      email: existing.email,
      subject: existing.subject,
      message: existing.message,
      createdAt: existing.createdAt,
    });

    return this.prisma.contact.update({
      where: { id },
      data: { status: 'NEW' },
    });
  }

  async removeById(id: string) {
    const existing = await this.prisma.contact.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('Không tìm thấy yêu cầu liên hệ');
    }

    await this.prisma.contact.delete({
      where: { id },
    });

    return { message: 'Contact deleted successfully' };
  }
}
