import { BadRequestException, HttpException, HttpStatus } from '@nestjs/common';
import { ContactRateLimitService } from '../contacts/contact-rate-limit.service';
import { CareersService } from './careers.service';

describe('CareersService', () => {
  const now = new Date('2026-12-23T08:00:00.000Z');

  function makeService() {
    const prisma = {
      jobPosting: {
        findMany: jest.fn().mockResolvedValue([]),
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
      jobApplication: {
        create: jest.fn(),
        count: jest.fn().mockResolvedValue(0),
        findMany: jest.fn().mockResolvedValue([]),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      $transaction: jest.fn(),
    };
    const contentEvents = { notify: jest.fn() };
    const turnstileService = { verify: jest.fn().mockResolvedValue(undefined) };
    const rateLimitService = new ContactRateLimitService();

    const service = new CareersService(
      prisma as never,
      contentEvents as never,
      turnstileService as never,
      rateLimitService
    );

    return { service, prisma, contentEvents, turnstileService, rateLimitService };
  }

  it('findPublicJobs filters out inactive, soft-deleted, and expired jobs', async () => {
    const { service, prisma } = makeService();

    await service.findPublicJobs({ department: 'Cà phê Lomora', type: 'FULL_TIME' }, now);

    expect(prisma.jobPosting.findMany).toHaveBeenCalledWith({
      where: {
        deletedAt: null,
        isActive: true,
        employmentType: 'FULL_TIME',
        AND: [
          {
            OR: [{ deadline: null }, { deadline: { gte: now } }],
          },
          {
            OR: [
              { departmentVi: { equals: 'Cà phê Lomora', mode: 'insensitive' } },
              { departmentEn: { equals: 'Cà phê Lomora', mode: 'insensitive' } },
            ],
          },
        ],
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
    });
  });

  it('submitApplication rejects when both cvFileUrl and cvLinkUrl are missing', async () => {
    const { service } = makeService();

    await expect(
      service.submitApplication(
        {
          jobId: '11111111-1111-4111-8111-111111111111',
          fullName: 'Nguyen Van A',
          phone: '0901234567',
          email: 'a@example.com',
          consentAccepted: true,
          turnstileToken: 'test-token',
        },
        '127.0.0.1',
        now
      )
    ).rejects.toThrow(BadRequestException);
  });

  it('submitApplication rejects honeypot submissions', async () => {
    const { service } = makeService();

    await expect(
      service.submitApplication(
        {
          jobId: '11111111-1111-4111-8111-111111111111',
          fullName: 'Bot',
          phone: '0901234567',
          email: 'bot@example.com',
          cvLinkUrl: 'https://drive.google.com/file/d/abc',
          consentAccepted: true,
          turnstileToken: 'test-token',
          website: 'https://spam.example.com',
        },
        '127.0.0.1',
        now
      )
    ).rejects.toThrow(BadRequestException);
  });

  it('submitApplication enforces IP rate limit (429) after 5 requests in window', async () => {
    const { service, prisma } = makeService();
    prisma.jobPosting.findFirst.mockResolvedValue({
      id: '11111111-1111-4111-8111-111111111111',
      isActive: true,
      deadline: null,
    });
    prisma.jobApplication.create.mockResolvedValue({
      id: '22222222-2222-4222-8222-222222222222',
      status: 'NEW',
    });

    const basePayload = {
      jobId: '11111111-1111-4111-8111-111111111111',
      fullName: 'Tran Thi B',
      phone: '0901234567',
      email: 'b@example.com',
      cvLinkUrl: 'https://drive.google.com/file/d/cv-b',
      consentAccepted: true as const,
      turnstileToken: 'ok',
    };

    for (let i = 0; i < 5; i += 1) {
      const res = await service.submitApplication(basePayload, '10.0.0.55', now);
      expect(res.status).toBe('NEW');
    }

    await expect(service.submitApplication(basePayload, '10.0.0.55', now)).rejects.toMatchObject({
      status: HttpStatus.TOO_MANY_REQUESTS,
    });
    await expect(service.submitApplication(basePayload, '10.0.0.55', now)).rejects.toBeInstanceOf(
      HttpException
    );
  });

  it('submitApplication stores valid application with uploaded CV file URL', async () => {
    const { service, prisma, turnstileService } = makeService();
    prisma.jobPosting.findFirst.mockResolvedValue({
      id: '11111111-1111-4111-8111-111111111111',
      isActive: true,
      deadline: new Date('2026-12-31T00:00:00.000Z'),
    });
    prisma.jobApplication.create.mockResolvedValue({
      id: '33333333-3333-4333-8333-333333333333',
      status: 'NEW',
    });

    const result = await service.submitApplication(
      {
        jobId: '11111111-1111-4111-8111-111111111111',
        fullName: 'Le Minh C',
        phone: '0912345678',
        email: 'c@example.com',
        dateOfBirth: '1999-05-20',
        coverNote: 'Kinh nghiệm 2 năm pha chế',
        cvFileUrl: 'https://res.cloudinary.com/demo/raw/upload/cv.pdf',
        cvFileName: 'le-minh-c-cv.pdf',
        consentAccepted: true,
        turnstileToken: 'valid-token',
      },
      '127.0.0.1',
      now
    );

    expect(turnstileService.verify).toHaveBeenCalledWith('valid-token', '127.0.0.1');
    expect(prisma.jobApplication.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        jobId: '11111111-1111-4111-8111-111111111111',
        fullName: 'Le Minh C',
        cvFileUrl: 'https://res.cloudinary.com/demo/raw/upload/cv.pdf',
        cvFileName: 'le-minh-c-cv.pdf',
        consentAccepted: true,
        status: 'NEW',
      }),
      select: { id: true, status: true },
    });
    expect(result.id).toBe('33333333-3333-4333-8333-333333333333');
  });

  it('updateApplication updates status and saves recruitment note', async () => {
    const { service, prisma } = makeService();
    prisma.jobApplication.findUnique.mockResolvedValue({
      id: '44444444-4444-4444-8444-444444444444',
    });
    prisma.jobApplication.update.mockResolvedValue({
      id: '44444444-4444-4444-8444-444444444444',
      status: 'INTERVIEW',
      adminNote: 'Hẹn phỏng vấn 09:00 thứ 5',
    });

    const updated = await service.updateApplication('44444444-4444-4444-8444-444444444444', {
      status: 'INTERVIEW',
      adminNote: 'Hẹn phỏng vấn 09:00 thứ 5',
    });

    expect(prisma.jobApplication.update).toHaveBeenCalledWith({
      where: { id: '44444444-4444-4444-8444-444444444444' },
      data: {
        status: 'INTERVIEW',
        adminNote: 'Hẹn phỏng vấn 09:00 thứ 5',
      },
      include: expect.any(Object),
    });
    expect(updated.status).toBe('INTERVIEW');
  });

  it('uploadCv rejects unsupported file extension', async () => {
    const { service } = makeService();

    await expect(
      service.uploadCv(
        {
          originalname: 'payload.exe',
          mimetype: 'application/x-msdownload',
          size: 1024,
          buffer: Buffer.from('MZ'),
        },
        '127.0.0.1'
      )
    ).rejects.toThrow(BadRequestException);
  });
});
