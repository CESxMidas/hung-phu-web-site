import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { MailService } from '../common/mail.service';
import type { PrismaService } from '../prisma/prisma.service';
import { UsersService } from './users.service';

describe('UsersService', () => {
  const mockPrisma = {
    user: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    passwordResetToken: {
      create: jest.fn(),
      updateMany: jest.fn(),
    },
    $transaction: jest.fn(),
  } as unknown as PrismaService;

  const mockMailService = {
    sendInviteEmail: jest.fn(),
  } as unknown as MailService;

  let service: UsersService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new UsersService(mockPrisma, mockMailService);
  });

  it('findAll sorts createdAt asc and filters by search, role, and status server-side', async () => {
    (mockPrisma.user.findMany as jest.Mock).mockResolvedValue([]);

    await service.findAll({ search: 'nguyen', role: 'EDITOR', status: 'PENDING_ACTIVATION' });

    expect(mockPrisma.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: { createdAt: 'asc' },
        where: {
          AND: [
            {
              OR: [
                { fullName: { contains: 'nguyen', mode: 'insensitive' } },
                { email: { contains: 'nguyen', mode: 'insensitive' } },
              ],
            },
            { role: 'EDITOR' },
            { passwordHash: null },
          ],
        },
      })
    );

    await service.findAll({ status: 'ACTIVE' });
    expect(mockPrisma.user.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: { AND: [{ passwordHash: { not: null }, isActive: true }] },
      })
    );

    await service.findAll({ status: 'LOCKED' });
    expect(mockPrisma.user.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: { AND: [{ passwordHash: { not: null }, isActive: false }] },
      })
    );
  });

  it('create (Mode A) creates user without password, generates Vietnamese slug, sends invite and returns devInviteUrl', async () => {
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(null);
    (mockPrisma.$transaction as jest.Mock).mockImplementation(
      async (cb: (tx: typeof mockPrisma) => Promise<unknown>) => cb(mockPrisma)
    );
    (mockPrisma.user.create as jest.Mock).mockResolvedValue({
      id: 'u-1',
      slug: 'nguyen-van-a',
      email: 'nva@hungphu.vn',
      fullName: 'Nguyễn Văn A',
      role: 'EDITOR',
      permissions: ['MANAGE_POSTS'],
      avatarUrl: null,
      phone: null,
      dateOfBirth: null,
      profileCompleted: false,
      isActive: true,
      passwordHash: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const result = await service.create({
      fullName: 'Nguyễn Văn A',
      email: 'nva@hungphu.vn',
      role: 'EDITOR',
      permissions: ['MANAGE_POSTS'],
    });

    expect(result.user.slug).toBe('nguyen-van-a');
    expect(result.user.hasPassword).toBe(false);
    expect(result.mailSent).toBe(true);
    expect(result.devInviteUrl).toContain('/activate?token=');
    expect(mockPrisma.passwordResetToken.create).toHaveBeenCalledTimes(1);
    expect(mockMailService.sendInviteEmail).toHaveBeenCalledTimes(1);
  });

  it('create still returns devInviteUrl with mailSent=false when Resend fails in non-production', async () => {
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValue(null);
    (mockPrisma.$transaction as jest.Mock).mockImplementation(
      async (cb: (tx: typeof mockPrisma) => Promise<unknown>) => cb(mockPrisma)
    );
    (mockPrisma.user.create as jest.Mock).mockResolvedValue({
      id: 'u-2',
      slug: 'tran-thi-b',
      email: 'fake@gmail.com',
      fullName: 'Trần Thị B',
      role: 'EDITOR',
      permissions: ['MANAGE_BRANDS'],
      avatarUrl: null,
      phone: null,
      dateOfBirth: null,
      profileCompleted: false,
      isActive: true,
      passwordHash: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    (mockMailService.sendInviteEmail as jest.Mock).mockRejectedValueOnce(
      new Error('Resend 403 sandbox restriction')
    );

    const result = await service.create({
      fullName: 'Trần Thị B',
      email: 'fake@gmail.com',
      role: 'EDITOR',
      permissions: ['MANAGE_BRANDS'],
    });

    expect(result.mailSent).toBe(false);
    expect(result.devInviteUrl).toContain('/activate?token=');
  });

  it('resendInvite rejects already-activated users and generates fresh invite link for pending users', async () => {
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValueOnce({
      id: 'u-active',
      email: 'active@hungphu.vn',
      fullName: 'Active User',
      passwordHash: 'hashed',
    });

    await expect(service.resendInvite('u-active')).rejects.toThrow(BadRequestException);

    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValueOnce({
      id: 'u-pending',
      email: 'pending@hungphu.vn',
      fullName: 'Pending User',
      passwordHash: null,
    });
    (mockPrisma.$transaction as jest.Mock).mockImplementation(
      async (cb: (tx: typeof mockPrisma) => Promise<unknown>) => cb(mockPrisma)
    );

    const res = await service.resendInvite('u-pending');
    expect(res.mailSent).toBe(true);
    expect(res.devInviteUrl).toContain('/activate?token=');
    expect(mockPrisma.passwordResetToken.updateMany).toHaveBeenCalledTimes(1);
    expect(mockPrisma.passwordResetToken.create).toHaveBeenCalledTimes(1);
  });

  it('update blocks self-deactivation and blocks locking or demoting the last active ADMIN', async () => {
    await expect(
      service.update('admin-1', { isActive: false }, 'admin-1')
    ).rejects.toThrow(BadRequestException);

    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValueOnce(null);
    await expect(
      service.update('missing-id', { fullName: 'ABC' }, 'admin-1')
    ).rejects.toThrow(NotFoundException);

    // Hạ quyền ADMIN cuối cùng đang hoạt động -> 400
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValueOnce({
      id: 'admin-2',
      role: 'ADMIN',
      isActive: true,
    });
    (mockPrisma.user.count as jest.Mock).mockResolvedValueOnce(0);
    await expect(
      service.update('admin-2', { role: 'EDITOR' }, 'admin-1')
    ).rejects.toThrow(BadRequestException);

    // Khóa ADMIN cuối cùng đang hoạt động -> 400
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValueOnce({
      id: 'admin-2',
      role: 'ADMIN',
      isActive: true,
    });
    (mockPrisma.user.count as jest.Mock).mockResolvedValueOnce(0);
    await expect(
      service.update('admin-2', { isActive: false }, 'admin-1')
    ).rejects.toThrow(BadRequestException);

    // Có ADMIN khác còn hoạt động -> cho phép khóa/hạ quyền
    (mockPrisma.user.findUnique as jest.Mock).mockResolvedValueOnce({
      id: 'admin-2',
      role: 'ADMIN',
      isActive: true,
    });
    (mockPrisma.user.count as jest.Mock).mockResolvedValueOnce(1);
    (mockPrisma.user.update as jest.Mock).mockResolvedValueOnce({
      id: 'admin-2',
      slug: 'admin-2',
      email: 'admin2@hungphu.vn',
      fullName: 'Admin 2',
      role: 'EDITOR',
      permissions: [],
      avatarUrl: null,
      phone: null,
      dateOfBirth: null,
      profileCompleted: true,
      isActive: true,
      passwordHash: 'hash',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const updated = await service.update('admin-2', { role: 'EDITOR' }, 'admin-1');
    expect(updated.role).toBe('EDITOR');
  });
});
