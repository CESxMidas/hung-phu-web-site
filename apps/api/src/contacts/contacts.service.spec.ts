import { BadRequestException, HttpException, HttpStatus } from '@nestjs/common';
import type { ContactRequest } from '@hungphu/shared';
import type { MailService } from '../common/mail.service';
import type { PrismaService } from '../prisma/prisma.service';
import { ContactRateLimitService } from './contact-rate-limit.service';
import { ContactsService } from './contacts.service';
import type { TurnstileService } from './turnstile.service';

describe('ContactsService', () => {
  const mockPrisma = {
    contact: {
      create: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      delete: jest.fn(),
    },
  } as unknown as PrismaService;

  const mockMailService = {
    sendContactNotificationEmail: jest.fn(),
  } as unknown as MailService;

  const mockTurnstile = {
    verify: jest.fn(),
  } as unknown as TurnstileService;

  let rateLimit: ContactRateLimitService;
  let service: ContactsService;

  const validPayload: ContactRequest = {
    fullName: '  Nguyễn Văn An  ',
    phone: '0901234567',
    email: 'an@hungphu.vn',
    subject: 'Tư vấn mặt bằng',
    message: 'Tôi muốn hỏi thêm thông tin về khu thương mại Hưng Phú.',
    consentAccepted: true,
    website: '',
    turnstileToken: 'test-token-ok',
  };

  beforeEach(() => {
    jest.clearAllMocks();
    rateLimit = new ContactRateLimitService();
    service = new ContactsService(mockPrisma, mockMailService, mockTurnstile, rateLimit);
  });

  it('enforces IP rate limit (5 requests / 15 min -> 429)', async () => {
    (mockTurnstile.verify as jest.Mock).mockResolvedValue(undefined);
    (mockMailService.sendContactNotificationEmail as jest.Mock).mockResolvedValue(undefined);
    (mockPrisma.contact.create as jest.Mock).mockImplementation(async ({ data }) => ({
      id: 'c-rate',
      ...data,
      createdAt: new Date('2026-12-17T01:00:00Z'),
      updatedAt: new Date('2026-12-17T01:00:00Z'),
    }));

    for (let i = 0; i < 5; i += 1) {
      await expect(service.submitPublic(validPayload, '203.0.113.10')).resolves.toMatchObject({
        status: 'NEW',
      });
    }

    let caught: unknown;
    try {
      await service.submitPublic(validPayload, '203.0.113.10');
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(HttpException);
    expect((caught as HttpException).getStatus()).toBe(HttpStatus.TOO_MANY_REQUESTS);
    expect(mockTurnstile.verify).toHaveBeenCalledTimes(5);
  });

  it('rejects invalid Turnstile token with 400 before writing to DB', async () => {
    (mockTurnstile.verify as jest.Mock).mockRejectedValue(
      new BadRequestException('Turnstile failed')
    );

    await expect(service.submitPublic(validPayload, '203.0.113.11')).rejects.toThrow(
      BadRequestException
    );
    expect(mockPrisma.contact.create).not.toHaveBeenCalled();
    expect(mockMailService.sendContactNotificationEmail).not.toHaveBeenCalled();
  });

  it('saves contact to DB first and sets status EMAIL_FAILED without losing data when Resend fails', async () => {
    (mockTurnstile.verify as jest.Mock).mockResolvedValue(undefined);
    (mockPrisma.contact.create as jest.Mock).mockResolvedValue({
      id: 'c-fail',
      fullName: 'Nguyễn Văn An',
      phone: '0901234567',
      email: 'an@hungphu.vn',
      subject: 'Tư vấn mặt bằng',
      message: 'Tôi muốn hỏi thêm thông tin về khu thương mại Hưng Phú.',
      consentAccepted: true,
      status: 'NEW',
      ipAddress: '203.0.113.12',
      createdAt: new Date('2026-12-17T01:00:00Z'),
      updatedAt: new Date('2026-12-17T01:00:00Z'),
    });
    (mockMailService.sendContactNotificationEmail as jest.Mock).mockRejectedValue(
      new Error('Resend 403 sandbox')
    );
    (mockPrisma.contact.update as jest.Mock).mockResolvedValue({
      id: 'c-fail',
      status: 'EMAIL_FAILED',
    });

    const result = await service.submitPublic(validPayload, '203.0.113.12');

    expect(mockPrisma.contact.create).toHaveBeenCalledTimes(1);
    expect(mockPrisma.contact.update).toHaveBeenCalledWith({
      where: { id: 'c-fail' },
      data: { status: 'EMAIL_FAILED' },
    });
    expect(result).toMatchObject({
      id: 'c-fail',
      status: 'EMAIL_FAILED',
    });
  });

  it('retries email for EMAIL_FAILED contact and updates status back to NEW on success', async () => {
    const failedContact = {
      id: 'c-retry',
      fullName: 'Trần Thị Bình',
      phone: '0912345678',
      email: null,
      subject: 'Đặt tiệc cưới',
      message: 'Xin báo giá sảnh tiệc cho 200 khách.',
      consentAccepted: true,
      status: 'EMAIL_FAILED' as const,
      ipAddress: '203.0.113.13',
      createdAt: new Date('2026-12-17T01:00:00Z'),
      updatedAt: new Date('2026-12-17T01:00:00Z'),
    };

    (mockPrisma.contact.findUnique as jest.Mock).mockResolvedValue(failedContact);
    (mockMailService.sendContactNotificationEmail as jest.Mock).mockResolvedValue(undefined);
    (mockPrisma.contact.update as jest.Mock).mockResolvedValue({
      ...failedContact,
      status: 'NEW',
    });

    const retried = await service.retryEmail('c-retry');

    expect(mockMailService.sendContactNotificationEmail).toHaveBeenCalledTimes(1);
    expect(mockPrisma.contact.update).toHaveBeenCalledWith({
      where: { id: 'c-retry' },
      data: { status: 'NEW' },
    });
    expect(retried.status).toBe('NEW');
  });

  it('filters and paginates admin contacts by status and search query', async () => {
    (mockPrisma.contact.count as jest.Mock).mockResolvedValue(25);
    (mockPrisma.contact.findMany as jest.Mock).mockResolvedValue([{ id: 'c-21' }]);

    const res = await service.findAllAdmin({
      status: 'EMAIL_FAILED',
      q: '  100%_test  ',
      page: 2,
      pageSize: 10,
    });

    expect(res).toEqual({
      items: [{ id: 'c-21' }],
      total: 25,
      page: 2,
      pageSize: 10,
      totalPages: 3,
    });

    expect(mockPrisma.contact.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: { createdAt: 'desc' },
        skip: 10,
        take: 10,
        where: expect.objectContaining({
          status: 'EMAIL_FAILED',
          OR: [
            { fullName: { contains: '100\\%\\_test', mode: 'insensitive' } },
            { phone: { contains: '100\\%\\_test', mode: 'insensitive' } },
            { email: { contains: '100\\%\\_test', mode: 'insensitive' } },
            { subject: { contains: '100\\%\\_test', mode: 'insensitive' } },
          ],
        }),
      })
    );
  });
});
