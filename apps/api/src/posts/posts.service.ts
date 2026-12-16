import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type {
  AuthUser,
  CreatePostRequest,
  PostStatus,
  RestorePostRevisionRequest,
  ReviewPostRequest,
  SubmitPostReviewRequest,
  UnpublishPostRequest,
  UpdatePostRequest,
} from '@hungphu/shared';
import { isBrandPublic, isBrandRecordPublic } from '../common/brand-visibility';
import { ContentEventsService } from '../common/content-events.service';
import { generateUniqueSlug } from '../common/slug';
import { Prisma } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const CONTENT_FIELDS = [
  'titleVi',
  'titleEn',
  'excerptVi',
  'excerptEn',
  'contentVi',
  'contentEn',
  'thumbnailUrl',
  'brandId',
] as const;

type ContentField = (typeof CONTENT_FIELDS)[number];

interface ContentCarrier {
  titleVi: string;
  titleEn: string;
  excerptVi: string | null;
  excerptEn: string | null;
  contentVi: string;
  contentEn: string;
  thumbnailUrl: string | null;
  brandId: string | null;
}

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
      isActive: true,
      deletedAt: true,
      scheduledAt: true,
    },
  },
  draft: true,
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

function computeChangedFields(
  before: ContentCarrier,
  after: Partial<ContentCarrier>
): ContentField[] {
  const changed: ContentField[] = [];
  for (const field of CONTENT_FIELDS) {
    const incoming = after[field];
    if (incoming !== undefined && incoming !== before[field]) {
      changed.push(field);
    }
  }
  return changed;
}

function buildSnapshot(
  data: {
    slug: string;
    titleVi: string;
    titleEn: string;
    excerptVi: string | null;
    excerptEn: string | null;
    contentVi: string;
    contentEn: string;
    thumbnailUrl: string | null;
    brandId: string | null;
    status: string;
    rejectionReason?: string | null;
    publishedAt?: Date | null;
    scheduledAt?: Date | null;
    version: number;
    draftVersion?: number;
  }
): Prisma.InputJsonObject {
  return {
    slug: data.slug,
    titleVi: data.titleVi,
    titleEn: data.titleEn,
    excerptVi: data.excerptVi,
    excerptEn: data.excerptEn,
    contentVi: data.contentVi,
    contentEn: data.contentEn,
    thumbnailUrl: data.thumbnailUrl,
    brandId: data.brandId,
    status: data.status,
    rejectionReason: data.rejectionReason ?? null,
    publishedAt: data.publishedAt ? data.publishedAt.toISOString() : null,
    scheduledAt: data.scheduledAt ? data.scheduledAt.toISOString() : null,
    version: data.version,
    ...(data.draftVersion !== undefined ? { draftVersion: data.draftVersion } : {}),
  };
}

function sanitizePublicSearchQuery(raw?: string): string | undefined {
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
export class PostsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly contentEvents: ContentEventsService
  ) {}

  // Chính sách A: ẩn bài bị xóa mềm hoặc gắn brand ẩn/hẹn giờ/xóa mềm; chỉ trả `brand` khi brand public
  async findPublicAll(options?: {
    brandSlug?: string;
    q?: string;
    page?: number;
    pageSize?: number;
    limit?: number;
  }) {
    const now = new Date();
    const safeQuery = sanitizePublicSearchQuery(options?.q);
    const trimmedBrandSlug = options?.brandSlug?.trim();
    const publicBrandWhere = isBrandPublic(now);

    const requestedPageSize = options?.pageSize ?? options?.limit ?? 9;
    const pageSize =
      Number.isFinite(requestedPageSize) && requestedPageSize > 0
        ? Math.min(Math.trunc(requestedPageSize), 50)
        : 9;
    const requestedPage = options?.page ?? 1;
    const rawPage =
      Number.isFinite(requestedPage) && requestedPage > 0 ? Math.trunc(requestedPage) : 1;

    const where: Prisma.PostWhereInput = {
      deletedAt: null,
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
        ...(safeQuery
          ? [
              {
                OR: [
                  { titleVi: { contains: safeQuery, mode: 'insensitive' as const } },
                  { titleEn: { contains: safeQuery, mode: 'insensitive' as const } },
                  { excerptVi: { contains: safeQuery, mode: 'insensitive' as const } },
                  { excerptEn: { contains: safeQuery, mode: 'insensitive' as const } },
                ],
              },
            ]
          : []),
      ],
    };

    const total = await this.prisma.post.count({ where });
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(rawPage, totalPages);
    const skip = (page - 1) * pageSize;

    const rows = await this.prisma.post.findMany({
      where,
      include: PUBLIC_POST_INCLUDE,
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
      skip,
      take: pageSize,
    });

    return {
      items: rows.map((row) => sanitizePublicPostBrand(row, now)),
      total,
      page,
      pageSize,
      totalPages,
    };
  }

  async findPublicBySlug(slug: string) {
    const now = new Date();
    const post = await this.prisma.post.findFirst({
      where: {
        slug,
        deletedAt: null,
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
    const now = new Date();
    const trimmedQuery = options?.q?.trim();

    const rows = await this.prisma.post.findMany({
      where: {
        deletedAt: null,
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
      include: ADMIN_POST_INCLUDE,
      orderBy: [{ createdAt: 'desc' }, { updatedAt: 'desc' }],
    });

    return rows.map((row) => ({
      ...row,
      isPubliclyVisible: this.computeIsPubliclyVisible(row, now),
    }));
  }

  async findByIdAdmin(id: string) {
    const now = new Date();
    const post = await this.prisma.post.findFirst({
      where: { id, deletedAt: null },
      include: ADMIN_POST_INCLUDE,
    });
    if (!post) {
      throw new NotFoundException('Post not found');
    }
    return {
      ...post,
      isPubliclyVisible: this.computeIsPubliclyVisible(post, now),
    };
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
        this.prisma.$transaction(async (tx) => {
          const post = await tx.post.create({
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
              updatedById: actor.id,
              status: input.status,
              publishedAt: timing.publishedAt,
              scheduledAt: timing.scheduledAt,
            },
            include: ADMIN_POST_INCLUDE,
          });

          await tx.postRevision.create({
            data: {
              postId: post.id,
              version: post.version,
              actorId: actor.id,
              action: 'CREATE',
              changedFields: [...CONTENT_FIELDS],
              snapshot: buildSnapshot({
                slug: post.slug,
                titleVi: post.titleVi,
                titleEn: post.titleEn,
                excerptVi: post.excerptVi,
                excerptEn: post.excerptEn,
                contentVi: post.contentVi,
                contentEn: post.contentEn,
                thumbnailUrl: post.thumbnailUrl,
                brandId: post.brandId,
                status: post.status,
                rejectionReason: post.rejectionReason,
                publishedAt: post.publishedAt,
                scheduledAt: post.scheduledAt,
                version: post.version,
              }),
            },
          });

          return post;
        })
    );

    this.contentEvents.notify('posts');
    return created;
  }

  async updateById(id: string, input: UpdatePostRequest, actor: AuthUser) {
    const existing = await this.prisma.post.findFirst({
      where: { id, deletedAt: null },
      include: ADMIN_POST_INCLUDE,
    });

    if (!existing) {
      throw new NotFoundException('Post not found');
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

    // EDITOR sửa bài đã đăng hoặc bài đã có bản nháp song song -> lưu vào post_drafts
    if (actor.role !== 'ADMIN' && (existing.status === 'PUBLISHED' || existing.draft !== null)) {
      return this.saveParallelDraft(existing, input, actor);
    }

    // ADMIN sửa trực tiếp vào posts (giữ nguyên post_drafts của EDITOR nếu có), hoặc EDITOR sửa bài chưa đăng chưa có draft
    const changedFields = computeChangedFields(existing, input);
    if (changedFields.length === 0) {
      return existing;
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const nextStatus =
        actor.role !== 'ADMIN' && existing.status === 'REJECTED' ? 'DRAFT' : existing.status;

      const cas = await tx.post.updateMany({
        where: {
          id,
          version: input.version,
          deletedAt: null,
        },
        data: {
          ...(input.titleVi !== undefined ? { titleVi: input.titleVi } : {}),
          ...(input.titleEn !== undefined ? { titleEn: input.titleEn } : {}),
          ...(input.excerptVi !== undefined ? { excerptVi: input.excerptVi } : {}),
          ...(input.excerptEn !== undefined ? { excerptEn: input.excerptEn } : {}),
          ...(input.contentVi !== undefined ? { contentVi: input.contentVi } : {}),
          ...(input.contentEn !== undefined ? { contentEn: input.contentEn } : {}),
          ...(input.thumbnailUrl !== undefined ? { thumbnailUrl: input.thumbnailUrl } : {}),
          ...(input.brandId !== undefined ? { brandId: input.brandId } : {}),
          ...(nextStatus !== existing.status ? { status: nextStatus } : {}),
          updatedById: actor.id,
          version: { increment: 1 },
        },
      });

      if (cas.count === 0) {
        throw new ConflictException({
          statusCode: 409,
          errorCode: 'POST_VERSION_CONFLICT',
          message: 'Bài viết đã được cập nhật bởi người khác. Vui lòng tải lại trước khi lưu.',
        });
      }

      const fresh = await tx.post.findUnique({
        where: { id },
        include: ADMIN_POST_INCLUDE,
      });
      if (!fresh) {
        throw new NotFoundException('Post not found');
      }

      await tx.postRevision.create({
        data: {
          postId: id,
          version: fresh.version,
          actorId: actor.id,
          action: 'UPDATE',
          changedFields,
          snapshot: buildSnapshot({
            slug: fresh.slug,
            titleVi: fresh.titleVi,
            titleEn: fresh.titleEn,
            excerptVi: fresh.excerptVi,
            excerptEn: fresh.excerptEn,
            contentVi: fresh.contentVi,
            contentEn: fresh.contentEn,
            thumbnailUrl: fresh.thumbnailUrl,
            brandId: fresh.brandId,
            status: fresh.status,
            rejectionReason: fresh.rejectionReason,
            publishedAt: fresh.publishedAt,
            scheduledAt: fresh.scheduledAt,
            version: fresh.version,
          }),
        },
      });

      return fresh;
    });

    this.contentEvents.notify('posts');
    return updated;
  }

  private async saveParallelDraft(
    existing: NonNullable<Awaited<ReturnType<PostsService['loadAdminPostForMutation']>>>,
    input: UpdatePostRequest,
    actor: AuthUser
  ) {
    if (existing.version !== input.version) {
      throw new ConflictException({
        statusCode: 409,
        errorCode: 'POST_VERSION_CONFLICT',
        message: 'Bài gốc đã thay đổi phiên bản. Vui lòng tải lại trước khi lưu nháp.',
      });
    }

    const baseSource: ContentCarrier = existing.draft ?? existing;
    const changedFields = computeChangedFields(baseSource, input);

    if (changedFields.length === 0) {
      return existing;
    }

    const updatedPost = await this.prisma.$transaction(async (tx) => {
      let savedDraftVersion = 1;

      if (!existing.draft) {
        const createdDraft = await tx.postDraft.create({
          data: {
            postId: existing.id,
            titleVi: input.titleVi ?? existing.titleVi,
            titleEn: input.titleEn ?? existing.titleEn,
            excerptVi: input.excerptVi !== undefined ? input.excerptVi : existing.excerptVi,
            excerptEn: input.excerptEn !== undefined ? input.excerptEn : existing.excerptEn,
            contentVi: input.contentVi ?? existing.contentVi,
            contentEn: input.contentEn ?? existing.contentEn,
            thumbnailUrl:
              input.thumbnailUrl !== undefined ? input.thumbnailUrl : existing.thumbnailUrl,
            brandId: input.brandId !== undefined ? input.brandId : existing.brandId,
            status: 'DRAFT',
            baseVersion: existing.version,
            version: 1,
            createdById: actor.id,
            updatedById: actor.id,
          },
        });
        savedDraftVersion = createdDraft.version;
      } else {
        if (input.draftVersion === undefined) {
          throw new ConflictException({
            statusCode: 409,
            errorCode: 'POST_DRAFT_VERSION_CONFLICT',
            message: 'Bài viết đang có bản nháp mới hơn. Vui lòng tải lại trước khi lưu.',
          });
        }

        const cas = await tx.postDraft.updateMany({
          where: {
            id: existing.draft.id,
            version: input.draftVersion,
          },
          data: {
            ...(input.titleVi !== undefined ? { titleVi: input.titleVi } : {}),
            ...(input.titleEn !== undefined ? { titleEn: input.titleEn } : {}),
            ...(input.excerptVi !== undefined ? { excerptVi: input.excerptVi } : {}),
            ...(input.excerptEn !== undefined ? { excerptEn: input.excerptEn } : {}),
            ...(input.contentVi !== undefined ? { contentVi: input.contentVi } : {}),
            ...(input.contentEn !== undefined ? { contentEn: input.contentEn } : {}),
            ...(input.thumbnailUrl !== undefined ? { thumbnailUrl: input.thumbnailUrl } : {}),
            ...(input.brandId !== undefined ? { brandId: input.brandId } : {}),
            ...(existing.draft.status === 'REJECTED' ? { status: 'DRAFT' as const } : {}),
            updatedById: actor.id,
            version: { increment: 1 },
          },
        });

        if (cas.count === 0) {
          throw new ConflictException({
            statusCode: 409,
            errorCode: 'POST_DRAFT_VERSION_CONFLICT',
            message: 'Bản sửa nháp đã được cập nhật bởi người khác. Vui lòng tải lại.',
          });
        }

        savedDraftVersion = existing.draft.version + 1;
      }

      const freshPost = await tx.post.findUnique({
        where: { id: existing.id },
        include: ADMIN_POST_INCLUDE,
      });

      if (!freshPost || !freshPost.draft) {
        throw new NotFoundException('Post draft not found');
      }

      await tx.postRevision.create({
        data: {
          postId: existing.id,
          version: existing.version,
          actorId: actor.id,
          action: 'SAVE_DRAFT',
          changedFields,
          snapshot: buildSnapshot({
            slug: freshPost.slug,
            titleVi: freshPost.draft.titleVi,
            titleEn: freshPost.draft.titleEn,
            excerptVi: freshPost.draft.excerptVi,
            excerptEn: freshPost.draft.excerptEn,
            contentVi: freshPost.draft.contentVi,
            contentEn: freshPost.draft.contentEn,
            thumbnailUrl: freshPost.draft.thumbnailUrl,
            brandId: freshPost.draft.brandId,
            status: freshPost.draft.status,
            rejectionReason: freshPost.draft.rejectionReason,
            publishedAt: freshPost.publishedAt,
            scheduledAt: freshPost.scheduledAt,
            version: existing.version,
            draftVersion: savedDraftVersion,
          }),
        },
      });

      return freshPost;
    });

    return updatedPost;
  }

  async submitReview(id: string, input: SubmitPostReviewRequest, actor: AuthUser) {
    const existing = await this.loadAdminPostForMutation(id);
    if (!existing) {
      throw new NotFoundException('Post not found');
    }

    const useDraftTarget =
      input.target === 'DRAFT' ||
      (input.target === undefined &&
        existing.draft !== null &&
        (existing.status === 'PUBLISHED' || actor.role !== 'ADMIN'));

    if (useDraftTarget) {
      if (!existing.draft) {
        throw new BadRequestException('Không có bản sửa nháp để gửi duyệt');
      }
      const draft = existing.draft;

      const updated = await this.prisma.$transaction(async (tx) => {
        const cas = await tx.postDraft.updateMany({
          where: { id: draft.id, version: draft.version },
          data: {
            status: 'PENDING_REVIEW',
            rejectionReason: null,
            updatedById: actor.id,
            version: { increment: 1 },
          },
        });
        if (cas.count === 0) {
          throw new ConflictException({
            statusCode: 409,
            errorCode: 'POST_DRAFT_VERSION_CONFLICT',
            message: 'Bản nháp vừa được cập nhật. Vui lòng tải lại.',
          });
        }

        const fresh = await tx.post.findUnique({
          where: { id },
          include: ADMIN_POST_INCLUDE,
        });
        if (!fresh || !fresh.draft) {
          throw new NotFoundException('Post not found');
        }

        await tx.postRevision.create({
          data: {
            postId: id,
            version: fresh.version,
            actorId: actor.id,
            action: 'SUBMIT_REVIEW',
            changedFields: [],
            snapshot: buildSnapshot({
              slug: fresh.slug,
              titleVi: fresh.draft.titleVi,
              titleEn: fresh.draft.titleEn,
              excerptVi: fresh.draft.excerptVi,
              excerptEn: fresh.draft.excerptEn,
              contentVi: fresh.draft.contentVi,
              contentEn: fresh.draft.contentEn,
              thumbnailUrl: fresh.draft.thumbnailUrl,
              brandId: fresh.draft.brandId,
              status: fresh.draft.status,
              rejectionReason: fresh.draft.rejectionReason,
              publishedAt: fresh.publishedAt,
              scheduledAt: fresh.scheduledAt,
              version: fresh.version,
              draftVersion: fresh.draft.version,
            }),
          },
        });

        return fresh;
      });

      return updated;
    }

    if (existing.status === 'PUBLISHED') {
      throw new BadRequestException('Bài viết đã được xuất bản');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const cas = await tx.post.updateMany({
        where: { id, version: existing.version, deletedAt: null },
        data: {
          status: 'PENDING_REVIEW',
          rejectionReason: null,
          updatedById: actor.id,
          version: { increment: 1 },
        },
      });
      if (cas.count === 0) {
        throw new ConflictException({
          statusCode: 409,
          errorCode: 'POST_VERSION_CONFLICT',
          message: 'Bài viết vừa được cập nhật. Vui lòng tải lại.',
        });
      }

      const fresh = await tx.post.findUnique({
        where: { id },
        include: ADMIN_POST_INCLUDE,
      });
      if (!fresh) {
        throw new NotFoundException('Post not found');
      }

      await tx.postRevision.create({
        data: {
          postId: id,
          version: fresh.version,
          actorId: actor.id,
          action: 'SUBMIT_REVIEW',
          changedFields: [],
          snapshot: buildSnapshot({
            slug: fresh.slug,
            titleVi: fresh.titleVi,
            titleEn: fresh.titleEn,
            excerptVi: fresh.excerptVi,
            excerptEn: fresh.excerptEn,
            contentVi: fresh.contentVi,
            contentEn: fresh.contentEn,
            thumbnailUrl: fresh.thumbnailUrl,
            brandId: fresh.brandId,
            status: fresh.status,
            rejectionReason: fresh.rejectionReason,
            publishedAt: fresh.publishedAt,
            scheduledAt: fresh.scheduledAt,
            version: fresh.version,
          }),
        },
      });

      return fresh;
    });

    return updated;
  }

  async reviewById(id: string, input: ReviewPostRequest, actor: AuthUser) {
    const existing = await this.loadAdminPostForMutation(id);
    if (!existing) {
      throw new NotFoundException('Post not found');
    }

    if (input.action === 'APPROVE_DRAFT') {
      if (input.scheduledAt) {
        throw new BadRequestException('Duyệt bản sửa nháp chỉ áp dụng ngay, không hỗ trợ đặt lịch');
      }
      if (!existing.draft) {
        throw new BadRequestException('Bài viết hiện không có bản sửa nháp để duyệt');
      }
      if (existing.draft.baseVersion !== existing.version && !input.forceOverwriteStaleDraft) {
        throw new ConflictException({
          statusCode: 409,
          errorCode: 'STALE_DRAFT_BASE_VERSION',
          message:
            'Bài gốc đã có chỉnh sửa mới hơn sau khi nháp được tạo. Vui lòng xác nhận ghi đè để áp dụng.',
        });
      }

      const draft = existing.draft;
      const changedFields = computeChangedFields(existing, draft);

      const updated = await this.prisma.$transaction(async (tx) => {
        // Chỉ áp dụng nội dung từ draft sang posts (giữ nguyên slug và trạng thái hiện tại, KHÔNG tự đăng lại nếu đang bị gỡ)
        const cas = await tx.post.updateMany({
          where: { id, version: existing.version, deletedAt: null },
          data: {
            titleVi: draft.titleVi,
            titleEn: draft.titleEn,
            excerptVi: draft.excerptVi,
            excerptEn: draft.excerptEn,
            contentVi: draft.contentVi,
            contentEn: draft.contentEn,
            thumbnailUrl: draft.thumbnailUrl,
            brandId: draft.brandId,
            updatedById: actor.id,
            version: { increment: 1 },
          },
        });
        if (cas.count === 0) {
          throw new ConflictException({
            statusCode: 409,
            errorCode: 'POST_VERSION_CONFLICT',
            message: 'Bài viết vừa bị thay đổi. Vui lòng thử lại.',
          });
        }

        await tx.postDraft.delete({ where: { id: draft.id } });

        const fresh = await tx.post.findUnique({
          where: { id },
          include: ADMIN_POST_INCLUDE,
        });
        if (!fresh) {
          throw new NotFoundException('Post not found');
        }

        await tx.postRevision.create({
          data: {
            postId: id,
            version: fresh.version,
            actorId: actor.id,
            action: 'APPROVE_DRAFT',
            changedFields,
            snapshot: buildSnapshot({
              slug: fresh.slug,
              titleVi: fresh.titleVi,
              titleEn: fresh.titleEn,
              excerptVi: fresh.excerptVi,
              excerptEn: fresh.excerptEn,
              contentVi: fresh.contentVi,
              contentEn: fresh.contentEn,
              thumbnailUrl: fresh.thumbnailUrl,
              brandId: fresh.brandId,
              status: fresh.status,
              rejectionReason: fresh.rejectionReason,
              publishedAt: fresh.publishedAt,
              scheduledAt: fresh.scheduledAt,
              version: fresh.version,
            }),
          },
        });

        return fresh;
      });

      this.contentEvents.notify('posts');
      return updated;
    }

    if (input.action === 'SCHEDULE') {
      if (input.target === 'DRAFT') {
        throw new BadRequestException('Không hỗ trợ đặt lịch cho bản sửa nháp');
      }
      const scheduledDate = new Date(input.scheduledAt ?? '');
      if (Number.isNaN(scheduledDate.getTime()) || scheduledDate.getTime() <= Date.now()) {
        throw new BadRequestException('Thời gian đặt lịch phải ở trong tương lai');
      }

      const updated = await this.prisma.$transaction(async (tx) => {
        const cas = await tx.post.updateMany({
          where: { id, version: existing.version, deletedAt: null },
          data: {
            status: 'PUBLISHED',
            rejectionReason: null,
            scheduledAt: scheduledDate,
            publishedAt: scheduledDate,
            updatedById: actor.id,
            version: { increment: 1 },
          },
        });
        if (cas.count === 0) {
          throw new ConflictException({
            statusCode: 409,
            errorCode: 'POST_VERSION_CONFLICT',
            message: 'Bài viết vừa bị thay đổi. Vui lòng thử lại.',
          });
        }

        const fresh = await tx.post.findUnique({
          where: { id },
          include: ADMIN_POST_INCLUDE,
        });
        if (!fresh) {
          throw new NotFoundException('Post not found');
        }

        await tx.postRevision.create({
          data: {
            postId: id,
            version: fresh.version,
            actorId: actor.id,
            action: 'SCHEDULE',
            changedFields: [],
            snapshot: buildSnapshot({
              slug: fresh.slug,
              titleVi: fresh.titleVi,
              titleEn: fresh.titleEn,
              excerptVi: fresh.excerptVi,
              excerptEn: fresh.excerptEn,
              contentVi: fresh.contentVi,
              contentEn: fresh.contentEn,
              thumbnailUrl: fresh.thumbnailUrl,
              brandId: fresh.brandId,
              status: fresh.status,
              rejectionReason: fresh.rejectionReason,
              publishedAt: fresh.publishedAt,
              scheduledAt: fresh.scheduledAt,
              version: fresh.version,
            }),
          },
        });

        return fresh;
      });

      this.contentEvents.notify('posts');
      return updated;
    }

    if (input.action === 'PUBLISH_NOW') {
      const now = new Date();
      const updated = await this.prisma.$transaction(async (tx) => {
        const cas = await tx.post.updateMany({
          where: { id, version: existing.version, deletedAt: null },
          data: {
            status: 'PUBLISHED',
            rejectionReason: null,
            publishedAt: now,
            scheduledAt: null,
            updatedById: actor.id,
            version: { increment: 1 },
          },
        });
        if (cas.count === 0) {
          throw new ConflictException({
            statusCode: 409,
            errorCode: 'POST_VERSION_CONFLICT',
            message: 'Bài viết vừa bị thay đổi. Vui lòng thử lại.',
          });
        }

        const fresh = await tx.post.findUnique({
          where: { id },
          include: ADMIN_POST_INCLUDE,
        });
        if (!fresh) {
          throw new NotFoundException('Post not found');
        }

        await tx.postRevision.create({
          data: {
            postId: id,
            version: fresh.version,
            actorId: actor.id,
            action: 'PUBLISH',
            changedFields: [],
            snapshot: buildSnapshot({
              slug: fresh.slug,
              titleVi: fresh.titleVi,
              titleEn: fresh.titleEn,
              excerptVi: fresh.excerptVi,
              excerptEn: fresh.excerptEn,
              contentVi: fresh.contentVi,
              contentEn: fresh.contentEn,
              thumbnailUrl: fresh.thumbnailUrl,
              brandId: fresh.brandId,
              status: fresh.status,
              rejectionReason: fresh.rejectionReason,
              publishedAt: fresh.publishedAt,
              scheduledAt: fresh.scheduledAt,
              version: fresh.version,
            }),
          },
        });

        return fresh;
      });

      this.contentEvents.notify('posts');
      return updated;
    }

    if (input.action === 'REJECT') {
      const reason = input.rejectionReason?.trim() ?? null;
      const rejectDraftTarget =
        input.target === 'DRAFT' ||
        (input.target === undefined &&
          existing.draft !== null &&
          existing.status === 'PUBLISHED');

      if (rejectDraftTarget && existing.draft) {
        const draft = existing.draft;
        const updated = await this.prisma.$transaction(async (tx) => {
          const cas = await tx.postDraft.updateMany({
            where: { id: draft.id, version: draft.version },
            data: {
              status: 'REJECTED',
              rejectionReason: reason,
              updatedById: actor.id,
              version: { increment: 1 },
            },
          });
          if (cas.count === 0) {
            throw new ConflictException({
              statusCode: 409,
              errorCode: 'POST_DRAFT_VERSION_CONFLICT',
              message: 'Bản nháp vừa thay đổi. Vui lòng thử lại.',
            });
          }

          const fresh = await tx.post.findUnique({
            where: { id },
            include: ADMIN_POST_INCLUDE,
          });
          if (!fresh || !fresh.draft) {
            throw new NotFoundException('Post not found');
          }

          await tx.postRevision.create({
            data: {
              postId: id,
              version: fresh.version,
              actorId: actor.id,
              action: 'REJECT',
              changedFields: [],
              note: reason,
              snapshot: buildSnapshot({
                slug: fresh.slug,
                titleVi: fresh.draft.titleVi,
                titleEn: fresh.draft.titleEn,
                excerptVi: fresh.draft.excerptVi,
                excerptEn: fresh.draft.excerptEn,
                contentVi: fresh.draft.contentVi,
                contentEn: fresh.draft.contentEn,
                thumbnailUrl: fresh.draft.thumbnailUrl,
                brandId: fresh.draft.brandId,
                status: fresh.draft.status,
                rejectionReason: fresh.draft.rejectionReason,
                publishedAt: fresh.publishedAt,
                scheduledAt: fresh.scheduledAt,
                version: fresh.version,
                draftVersion: fresh.draft.version,
              }),
            },
          });

          return fresh;
        });

        return updated;
      }

      const updated = await this.prisma.$transaction(async (tx) => {
        const cas = await tx.post.updateMany({
          where: { id, version: existing.version, deletedAt: null },
          data: {
            status: 'REJECTED',
            rejectionReason: reason,
            publishedAt: null,
            scheduledAt: null,
            updatedById: actor.id,
            version: { increment: 1 },
          },
        });
        if (cas.count === 0) {
          throw new ConflictException({
            statusCode: 409,
            errorCode: 'POST_VERSION_CONFLICT',
            message: 'Bài viết vừa bị thay đổi. Vui lòng thử lại.',
          });
        }

        const fresh = await tx.post.findUnique({
          where: { id },
          include: ADMIN_POST_INCLUDE,
        });
        if (!fresh) {
          throw new NotFoundException('Post not found');
        }

        await tx.postRevision.create({
          data: {
            postId: id,
            version: fresh.version,
            actorId: actor.id,
            action: 'REJECT',
            changedFields: [],
            note: reason,
            snapshot: buildSnapshot({
              slug: fresh.slug,
              titleVi: fresh.titleVi,
              titleEn: fresh.titleEn,
              excerptVi: fresh.excerptVi,
              excerptEn: fresh.excerptEn,
              contentVi: fresh.contentVi,
              contentEn: fresh.contentEn,
              thumbnailUrl: fresh.thumbnailUrl,
              brandId: fresh.brandId,
              status: fresh.status,
              rejectionReason: fresh.rejectionReason,
              publishedAt: fresh.publishedAt,
              scheduledAt: fresh.scheduledAt,
              version: fresh.version,
            }),
          },
        });

        return fresh;
      });

      this.contentEvents.notify('posts');
      return updated;
    }

    // RETURN_TO_DRAFT (giữ nguyên post_drafts)
    const updated = await this.prisma.$transaction(async (tx) => {
      const cas = await tx.post.updateMany({
        where: { id, version: existing.version, deletedAt: null },
        data: {
          status: 'DRAFT',
          publishedAt: null,
          scheduledAt: null,
          updatedById: actor.id,
          version: { increment: 1 },
        },
      });
      if (cas.count === 0) {
        throw new ConflictException({
          statusCode: 409,
          errorCode: 'POST_VERSION_CONFLICT',
          message: 'Bài viết vừa bị thay đổi. Vui lòng thử lại.',
        });
      }

      const fresh = await tx.post.findUnique({
        where: { id },
        include: ADMIN_POST_INCLUDE,
      });
      if (!fresh) {
        throw new NotFoundException('Post not found');
      }

      await tx.postRevision.create({
        data: {
          postId: id,
          version: fresh.version,
          actorId: actor.id,
          action: 'RETURN_TO_DRAFT',
          changedFields: [],
          snapshot: buildSnapshot({
            slug: fresh.slug,
            titleVi: fresh.titleVi,
            titleEn: fresh.titleEn,
            excerptVi: fresh.excerptVi,
            excerptEn: fresh.excerptEn,
            contentVi: fresh.contentVi,
            contentEn: fresh.contentEn,
            thumbnailUrl: fresh.thumbnailUrl,
            brandId: fresh.brandId,
            status: fresh.status,
            rejectionReason: fresh.rejectionReason,
            publishedAt: fresh.publishedAt,
            scheduledAt: fresh.scheduledAt,
            version: fresh.version,
          }),
        },
      });

      return fresh;
    });

    this.contentEvents.notify('posts');
    return updated;
  }

  async unpublishById(id: string, input: UnpublishPostRequest, actor: AuthUser) {
    const existing = await this.loadAdminPostForMutation(id);
    if (!existing) {
      throw new NotFoundException('Post not found');
    }

    // Gỡ bài viết về DRAFT nhưng giữ nguyên post_drafts nếu có
    const updated = await this.prisma.$transaction(async (tx) => {
      const cas = await tx.post.updateMany({
        where: { id, version: existing.version, deletedAt: null },
        data: {
          status: 'DRAFT',
          publishedAt: null,
          scheduledAt: null,
          updatedById: actor.id,
          version: { increment: 1 },
        },
      });
      if (cas.count === 0) {
        throw new ConflictException({
          statusCode: 409,
          errorCode: 'POST_VERSION_CONFLICT',
          message: 'Bài viết vừa bị thay đổi. Vui lòng thử lại.',
        });
      }

      const fresh = await tx.post.findUnique({
        where: { id },
        include: ADMIN_POST_INCLUDE,
      });
      if (!fresh) {
        throw new NotFoundException('Post not found');
      }

      await tx.postRevision.create({
        data: {
          postId: id,
          version: fresh.version,
          actorId: actor.id,
          action: 'UNPUBLISH',
          changedFields: [],
          note: input.note ?? null,
          snapshot: buildSnapshot({
            slug: fresh.slug,
            titleVi: fresh.titleVi,
            titleEn: fresh.titleEn,
            excerptVi: fresh.excerptVi,
            excerptEn: fresh.excerptEn,
            contentVi: fresh.contentVi,
            contentEn: fresh.contentEn,
            thumbnailUrl: fresh.thumbnailUrl,
            brandId: fresh.brandId,
            status: fresh.status,
            rejectionReason: fresh.rejectionReason,
            publishedAt: fresh.publishedAt,
            scheduledAt: fresh.scheduledAt,
            version: fresh.version,
          }),
        },
      });

      return fresh;
    });

    this.contentEvents.notify('posts');
    return updated;
  }

  async findRevisions(id: string) {
    const existing = await this.prisma.post.findFirst({
      where: { id, deletedAt: null },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException('Post not found');
    }

    return this.prisma.postRevision.findMany({
      where: { postId: id },
      include: {
        actor: {
          select: {
            id: true,
            fullName: true,
            slug: true,
          },
        },
      },
      orderBy: [{ createdAt: 'desc' }],
    });
  }

  async restoreRevisionById(
    id: string,
    revisionId: string,
    input: RestorePostRevisionRequest,
    actor: AuthUser
  ) {
    const existing = await this.loadAdminPostForMutation(id);
    if (!existing) {
      throw new NotFoundException('Post not found');
    }

    const revision = await this.prisma.postRevision.findFirst({
      where: { id: revisionId, postId: id },
    });
    if (!revision) {
      throw new NotFoundException('Revision not found');
    }

    const snap = (revision.snapshot ?? {}) as Record<string, unknown>;
    const restoredContent: Partial<ContentCarrier> = {
      titleVi: typeof snap.titleVi === 'string' ? snap.titleVi : existing.titleVi,
      titleEn: typeof snap.titleEn === 'string' ? snap.titleEn : existing.titleEn,
      excerptVi: snap.excerptVi === null ? null : typeof snap.excerptVi === 'string' ? snap.excerptVi : existing.excerptVi,
      excerptEn: snap.excerptEn === null ? null : typeof snap.excerptEn === 'string' ? snap.excerptEn : existing.excerptEn,
      contentVi: typeof snap.contentVi === 'string' ? snap.contentVi : existing.contentVi,
      contentEn: typeof snap.contentEn === 'string' ? snap.contentEn : existing.contentEn,
      thumbnailUrl:
        snap.thumbnailUrl === null
          ? null
          : typeof snap.thumbnailUrl === 'string'
            ? snap.thumbnailUrl
            : existing.thumbnailUrl,
      brandId:
        snap.brandId === null
          ? null
          : typeof snap.brandId === 'string'
            ? snap.brandId
            : existing.brandId,
    };

    const changedFields = computeChangedFields(existing, restoredContent);

    // Khôi phục phiên bản giữ nguyên slug và giữ nguyên post_drafts
    const updated = await this.prisma.$transaction(async (tx) => {
      const cas = await tx.post.updateMany({
        where: { id, version: existing.version, deletedAt: null },
        data: {
          ...restoredContent,
          updatedById: actor.id,
          version: { increment: 1 },
        },
      });
      if (cas.count === 0) {
        throw new ConflictException({
          statusCode: 409,
          errorCode: 'POST_VERSION_CONFLICT',
          message: 'Bài viết vừa bị thay đổi. Vui lòng thử lại.',
        });
      }

      const fresh = await tx.post.findUnique({
        where: { id },
        include: ADMIN_POST_INCLUDE,
      });
      if (!fresh) {
        throw new NotFoundException('Post not found');
      }

      await tx.postRevision.create({
        data: {
          postId: id,
          version: fresh.version,
          actorId: actor.id,
          action: 'RESTORE',
          changedFields,
          note: input.note ?? `Khôi phục từ phiên bản #${revision.version}`,
          snapshot: buildSnapshot({
            slug: fresh.slug,
            titleVi: fresh.titleVi,
            titleEn: fresh.titleEn,
            excerptVi: fresh.excerptVi,
            excerptEn: fresh.excerptEn,
            contentVi: fresh.contentVi,
            contentEn: fresh.contentEn,
            thumbnailUrl: fresh.thumbnailUrl,
            brandId: fresh.brandId,
            status: fresh.status,
            rejectionReason: fresh.rejectionReason,
            publishedAt: fresh.publishedAt,
            scheduledAt: fresh.scheduledAt,
            version: fresh.version,
          }),
        },
      });

      return fresh;
    });

    this.contentEvents.notify('posts');
    return updated;
  }

  async removeById(id: string, actor: AuthUser): Promise<{ message: string }> {
    const existing = await this.prisma.post.findFirst({
      where: { id, deletedAt: null },
      include: ADMIN_POST_INCLUDE,
    });

    if (!existing) {
      throw new NotFoundException('Post not found');
    }

    if (actor.role !== 'ADMIN' && existing.authorId !== actor.id) {
      throw new ForbiddenException('Nhân viên chỉ được xóa bài viết do chính mình tạo');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.post.update({
        where: { id },
        data: {
          deletedAt: new Date(),
          updatedById: actor.id,
        },
      });

      await tx.postRevision.create({
        data: {
          postId: id,
          version: existing.version,
          actorId: actor.id,
          action: 'SOFT_DELETE',
          changedFields: [],
          snapshot: buildSnapshot({
            slug: existing.slug,
            titleVi: existing.titleVi,
            titleEn: existing.titleEn,
            excerptVi: existing.excerptVi,
            excerptEn: existing.excerptEn,
            contentVi: existing.contentVi,
            contentEn: existing.contentEn,
            thumbnailUrl: existing.thumbnailUrl,
            brandId: existing.brandId,
            status: existing.status,
            rejectionReason: existing.rejectionReason,
            publishedAt: existing.publishedAt,
            scheduledAt: existing.scheduledAt,
            version: existing.version,
          }),
        },
      });
    });

    this.contentEvents.notify('posts');
    return { message: 'Post soft-deleted successfully' };
  }

  private async loadAdminPostForMutation(id: string) {
    return this.prisma.post.findFirst({
      where: { id, deletedAt: null },
      include: ADMIN_POST_INCLUDE,
    });
  }

  private computeIsPubliclyVisible(
    post: {
      deletedAt: Date | null;
      status: PostStatus;
      publishedAt: Date | null;
      scheduledAt: Date | null;
      brandId: string | null;
      brand: {
        isActive: boolean;
        deletedAt: Date | null;
        scheduledAt: Date | null;
      } | null;
    },
    now: Date
  ): boolean {
    if (post.deletedAt || post.status !== 'PUBLISHED') {
      return false;
    }
    if (post.publishedAt && post.publishedAt.getTime() > now.getTime()) {
      return false;
    }
    if (post.scheduledAt && post.scheduledAt.getTime() > now.getTime()) {
      return false;
    }
    if ((post.brandId !== null || post.brand !== null) && !isBrandRecordPublic(post.brand, now)) {
      return false;
    }
    return true;
  }

  private assertEditorStatusConstraints(
    actor: AuthUser,
    status: string | undefined,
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
    status: string,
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
