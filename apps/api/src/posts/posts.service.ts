import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  AuthUser,
  CreatePostRequest,
  PostStatus,
  ReviewPostRequest,
  UpdatePostRequest,
} from '@hungphu/shared';
import { isBrandPublic, isBrandRecordPublic } from '../common/brand-visibility';
import { ContentEventsService } from '../common/content-events.service';
import { generateUniqueSlug } from '../common/slug';
import { PrismaService } from '../prisma/prisma.service';

const ADMIN_POST_INCLUDE = {
  author: {
    select: {
      id: true,
      fullName: true,
      slug: true,
    },
  },
  brand: {
    select: {
      id: true,
      slug: true,
      nameVi: true,
      nameEn: true,
      deletedAt: true,
    },
  },
} as const;

const PUBLIC_POST_INCLUDE = {
  author: {
    select: {
      id: true,
      fullName: true,
      slug: true,
    },
  },
  brand: {
    select: {
      id: true,
      slug: true,
      nameVi: true,
      nameEn: true,
      isActive: true,
      deletedAt: true,
      scheduledAt: true,
    },
  },
} as const;

const POST_INCLUDE = ADMIN_POST_INCLUDE;

function sanitizePublicPostBrand<
  T extends {
    brand: {
      id: string;
      slug: string;
      nameVi: string;
      nameEn: string;
      isActive: boolean;
      deletedAt: Date | null;
      scheduledAt: Date | null;
    } | null;
  },
>(post: T, now: Date) {
  const { brand, ...rest } = post;
  return {
    ...rest,
    brand:
      brand && isBrandRecordPublic(brand, now)
        ? { id: brand.id, slug: brand.slug, nameVi: brand.nameVi, nameEn: brand.nameEn }
        : null,
  };
}

@Injectable()
export class PostsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly contentEvents: ContentEventsService
  ) {}

  // Chính sách A: ẩn bài nếu brand gắn vào bị ẩn / hẹn giờ / xóa mềm; chỉ trả `brand` khi brand public
  async findPublicAll(options?: { brandSlug?: string; q?: string; limit?: number }) {
    const now = new Date();
    const trimmedQuery = options?.q?.trim();
    const trimmedBrandSlug = options?.brandSlug?.trim();
    const publicBrandWhere = isBrandPublic(now);

    const rows = await this.prisma.post.findMany({
      where: {
        status: 'PUBLISHED',
        AND: [
          {
            OR: [{ publishedAt: null }, { publishedAt: { lte: now } }],
          },
          {
            OR: [{ scheduledAt: null }, { scheduledAt: { lte: now } }],
          },
          trimmedBrandSlug
            ? { brand: { slug: trimmedBrandSlug, ...publicBrandWhere } }
            : { OR: [{ brandId: null }, { brand: publicBrandWhere }] },
          ...(trimmedQuery
            ? [
                {
                  OR: [
                    { titleVi: { contains: trimmedQuery, mode: 'insensitive' as const } },
                    { titleEn: { contains: trimmedQuery, mode: 'insensitive' as const } },
                    { excerptVi: { contains: trimmedQuery, mode: 'insensitive' as const } },
                    { excerptEn: { contains: trimmedQuery, mode: 'insensitive' as const } },
                  ],
                },
              ]
            : []),
        ],
      },
      include: PUBLIC_POST_INCLUDE,
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
      ...(options?.limit && options.limit > 0 ? { take: Math.min(options.limit, 50) } : {}),
    });

    return rows.map((row) => sanitizePublicPostBrand(row, now));
  }

  async findPublicBySlug(slug: string) {
    const now = new Date();
    const post = await this.prisma.post.findFirst({
      where: {
        slug,
        status: 'PUBLISHED',
        AND: [
          { OR: [{ publishedAt: null }, { publishedAt: { lte: now } }] },
          { OR: [{ scheduledAt: null }, { scheduledAt: { lte: now } }] },
          { OR: [{ brandId: null }, { brand: isBrandPublic(now) }] },
        ],
      },
      include: PUBLIC_POST_INCLUDE,
    });

    if (!post) {
      throw new NotFoundException('Post not found');
    }

    return sanitizePublicPostBrand(post, now);
  }

  async findAllAdmin(options?: { status?: PostStatus; q?: string }) {
    const trimmedQuery = options?.q?.trim();

    return this.prisma.post.findMany({
      where: {
        ...(options?.status ? { status: options.status } : {}),
        ...(trimmedQuery
          ? {
              OR: [
                { titleVi: { contains: trimmedQuery, mode: 'insensitive' as const } },
                { titleEn: { contains: trimmedQuery, mode: 'insensitive' as const } },
                { slug: { contains: trimmedQuery, mode: 'insensitive' as const } },
              ],
            }
          : {}),
      },
      include: POST_INCLUDE,
      orderBy: [{ createdAt: 'desc' }, { updatedAt: 'desc' }],
    });
  }

  async findByIdAdmin(id: string) {
    const post = await this.prisma.post.findUnique({
      where: { id },
      include: POST_INCLUDE,
    });
    if (!post) {
      throw new NotFoundException('Post not found');
    }
    return post;
  }

  async create(input: CreatePostRequest, actor: AuthUser) {
    this.assertEditorStatusConstraints(actor, input.status, input.scheduledAt);

    if (input.brandId) {
      const brandExists = await this.prisma.brand.findFirst({
        where: { id: input.brandId, deletedAt: null },
        select: { id: true },
      });
      if (!brandExists) {
        throw new BadRequestException('Hệ sinh thái được chọn không tồn tại');
      }
    }

    const timing = this.resolvePublishTiming(input.status, input.scheduledAt);

    const created = await generateUniqueSlug(
      input.slug || input.titleVi,
      async (candidate) => {
        const existing = await this.prisma.post.findUnique({
          where: { slug: candidate },
          select: { id: true },
        });
        return Boolean(existing);
      },
      async (uniqueSlug) =>
        this.prisma.post.create({
          data: {
            slug: uniqueSlug,
            titleVi: input.titleVi,
            titleEn: input.titleEn,
            excerptVi: input.excerptVi ?? null,
            excerptEn: input.excerptEn ?? null,
            contentVi: input.contentVi,
            contentEn: input.contentEn,
            thumbnailUrl: input.thumbnailUrl ?? null,
            brandId: input.brandId ?? null,
            authorId: actor.id,
            status: input.status,
            publishedAt: timing.publishedAt,
            scheduledAt: timing.scheduledAt,
          },
          include: POST_INCLUDE,
        })
    );

    this.contentEvents.notify('posts');
    return created;
  }

  async updateById(id: string, input: UpdatePostRequest, actor: AuthUser) {
    const existing = await this.prisma.post.findUnique({
      where: { id },
      select: { id: true, slug: true, status: true, authorId: true, publishedAt: true, scheduledAt: true },
    });

    if (!existing) {
      throw new NotFoundException('Post not found');
    }

    if (actor.role !== 'ADMIN') {
      if (existing.status === 'PUBLISHED') {
        throw new ForbiddenException('Chỉ Quản lý mới được chỉnh sửa bài viết đã xuất bản');
      }
      this.assertEditorStatusConstraints(actor, input.status, input.scheduledAt);
    }

    if (input.brandId) {
      const brandExists = await this.prisma.brand.findFirst({
        where: { id: input.brandId, deletedAt: null },
        select: { id: true },
      });
      if (!brandExists) {
        throw new BadRequestException('Hệ sinh thái được chọn không tồn tại');
      }
    }

    const nextStatus = input.status ?? existing.status;
    let publishedAt = existing.publishedAt;
    let scheduledAt = existing.scheduledAt;

    if (input.status !== undefined || input.scheduledAt !== undefined) {
      const timing = this.resolvePublishTiming(nextStatus, input.scheduledAt);
      publishedAt = timing.publishedAt;
      scheduledAt = timing.scheduledAt;
    }

    // Không cập nhật slug khi sửa bài viết
    const updated = await this.prisma.post.update({
      where: { id },
      data: {
        ...(input.titleVi !== undefined ? { titleVi: input.titleVi } : {}),
        ...(input.titleEn !== undefined ? { titleEn: input.titleEn } : {}),
        ...(input.excerptVi !== undefined ? { excerptVi: input.excerptVi } : {}),
        ...(input.excerptEn !== undefined ? { excerptEn: input.excerptEn } : {}),
        ...(input.contentVi !== undefined ? { contentVi: input.contentVi } : {}),
        ...(input.contentEn !== undefined ? { contentEn: input.contentEn } : {}),
        ...(input.thumbnailUrl !== undefined ? { thumbnailUrl: input.thumbnailUrl } : {}),
        ...(input.brandId !== undefined ? { brandId: input.brandId } : {}),
        status: nextStatus,
        publishedAt,
        scheduledAt,
      },
      include: POST_INCLUDE,
    });

    this.contentEvents.notify('posts');
    return updated;
  }

  async reviewById(id: string, input: ReviewPostRequest) {
    const existing = await this.prisma.post.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Post not found');
    }

    if (input.action === 'PUBLISH_NOW') {
      const now = new Date();
      const published = await this.prisma.post.update({
        where: { id },
        data: {
          status: 'PUBLISHED',
          publishedAt: now,
          scheduledAt: null,
        },
        include: POST_INCLUDE,
      });
      this.contentEvents.notify('posts');
      return published;
    }

    if (input.action === 'SCHEDULE') {
      const scheduledDate = new Date(input.scheduledAt ?? '');
      if (Number.isNaN(scheduledDate.getTime()) || scheduledDate.getTime() <= Date.now()) {
        throw new BadRequestException('Thời gian đặt lịch phải ở trong tương lai');
      }
      const scheduled = await this.prisma.post.update({
        where: { id },
        data: {
          status: 'PUBLISHED',
          scheduledAt: scheduledDate,
          publishedAt: scheduledDate,
        },
        include: POST_INCLUDE,
      });
      this.contentEvents.notify('posts');
      return scheduled;
    }

    const returned = await this.prisma.post.update({
      where: { id },
      data: {
        status: 'DRAFT',
        publishedAt: null,
        scheduledAt: null,
      },
      include: POST_INCLUDE,
    });
    this.contentEvents.notify('posts');
    return returned;
  }

  async removeById(id: string, actor: AuthUser): Promise<{ message: string }> {
    const existing = await this.prisma.post.findUnique({
      where: { id },
      select: { id: true, status: true, authorId: true },
    });

    if (!existing) {
      throw new NotFoundException('Post not found');
    }

    if (actor.role !== 'ADMIN') {
      if (existing.authorId !== actor.id || existing.status !== 'DRAFT') {
        throw new ForbiddenException('Nhân viên chỉ được xóa bài nháp do chính mình tạo');
      }
    }

    await this.prisma.post.delete({ where: { id } });
    this.contentEvents.notify('posts');
    return { message: 'Post deleted permanently' };
  }

  private assertEditorStatusConstraints(
    actor: AuthUser,
    status: PostStatus | undefined,
    scheduledAt: string | null | undefined
  ): void {
    if (actor.role === 'ADMIN') {
      return;
    }
    if (status === 'PUBLISHED') {
      throw new ForbiddenException('Nhân viên không có quyền tự xuất bản bài viết');
    }
    if (scheduledAt) {
      throw new ForbiddenException('Nhân viên không có quyền đặt lịch xuất bản bài viết');
    }
  }

  private resolvePublishTiming(
    status: PostStatus,
    scheduledAtInput: string | null | undefined
  ): { publishedAt: Date | null; scheduledAt: Date | null } {
    if (status !== 'PUBLISHED') {
      return { publishedAt: null, scheduledAt: null };
    }

    if (scheduledAtInput) {
      const parsed = new Date(scheduledAtInput);
      if (Number.isNaN(parsed.getTime())) {
        throw new BadRequestException('Thời gian đặt lịch không hợp lệ');
      }
      return { publishedAt: parsed, scheduledAt: parsed };
    }

    return { publishedAt: new Date(), scheduledAt: null };
  }
}
