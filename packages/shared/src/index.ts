import { z } from 'zod';

export const LocaleSchema = z.enum(['vi', 'en']);
export type Locale = z.infer<typeof LocaleSchema>;

export interface NavItem {
  key: string;
  href: string;
  label: string;
}

export const UserRoleSchema = z.enum(['ADMIN', 'EDITOR']);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const PERMISSIONS = [
  'MANAGE_BANNERS',
  'MANAGE_POSTS',
  'MANAGE_BRANDS',
  'MANAGE_CONTACTS',
  'MANAGE_MEDIA',
] as const;

export const PermissionSchema = z.enum(PERMISSIONS);
export type Permission = z.infer<typeof PermissionSchema>;

export const PERMISSION_LABELS: Record<Permission, string> = {
  MANAGE_BANNERS: 'Quản lý Banner',
  MANAGE_POSTS: 'Quản lý Bài viết',
  MANAGE_BRANDS: 'Quản lý Hệ sinh thái',
  MANAGE_CONTACTS: 'Quản lý Liên hệ',
  MANAGE_MEDIA: 'Quản lý Thư viện ảnh',
};

export function slugifyVietnamese(input: string): string {
  const normalized = input
    .trim()
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return normalized || 'item';
}

export const AuthUserSchema = z.object({
  id: z.string().uuid(),
  slug: z.string().min(1),
  email: z.string().email(),
  fullName: z.string().min(1),
  role: UserRoleSchema,
  permissions: z.array(PermissionSchema),
  isActive: z.boolean(),
  avatarUrl: z.string().url().nullable().optional(),
  phone: z.string().nullable().optional(),
  dateOfBirth: z.string().nullable().optional(),
  profileCompleted: z.boolean(),
});
export type AuthUser = z.infer<typeof AuthUserSchema>;

export const PasswordSchema = z
  .string()
  .min(10, 'Mật khẩu tối thiểu 10 ký tự')
  .max(128, 'Mật khẩu tối đa 128 ký tự')
  .refine((val) => /[A-Z]/.test(val), 'Cần ít nhất 1 chữ hoa')
  .refine((val) => /[a-z]/.test(val), 'Cần ít nhất 1 chữ thường')
  .refine((val) => /[0-9]/.test(val), 'Cần ít nhất 1 chữ số')
  .refine((val) => /[^A-Za-z0-9]/.test(val), 'Cần ít nhất 1 ký tự đặc biệt');

export const LoginRequestSchema = z.object({
  email: z.string().trim().email('Email không hợp lệ'),
  password: z.string().min(10, 'Mật khẩu tối thiểu 10 ký tự').max(128),
});
export type LoginRequest = z.infer<typeof LoginRequestSchema>;

export const ForgotPasswordRequestSchema = z.object({
  email: z.string().trim().email('Email không hợp lệ'),
});
export type ForgotPasswordRequest = z.infer<typeof ForgotPasswordRequestSchema>;

export const ResetPasswordRequestSchema = z
  .object({
    token: z.string().trim().min(1, 'Thiếu mã đặt lại mật khẩu'),
    password: PasswordSchema,
    confirmPassword: z.string().min(1, 'Vui lòng xác nhận mật khẩu'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Mật khẩu xác nhận không khớp',
  });
export type ResetPasswordRequest = z.infer<typeof ResetPasswordRequestSchema>;

export const ActivateAccountRequestSchema = z
  .object({
    token: z.string().trim().min(1, 'Thiếu mã kích hoạt tài khoản'),
    password: PasswordSchema,
    confirmPassword: z.string().min(1, 'Vui lòng xác nhận mật khẩu'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Mật khẩu xác nhận không khớp',
  });
export type ActivateAccountRequest = z.infer<typeof ActivateAccountRequestSchema>;

export const ChangePasswordRequestSchema = z
  .object({
    currentPassword: z.string().min(1, 'Vui lòng nhập mật khẩu hiện tại'),
    newPassword: PasswordSchema,
    confirmPassword: z.string().min(1, 'Vui lòng xác nhận mật khẩu mới'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Mật khẩu xác nhận không khớp',
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    path: ['newPassword'],
    message: 'Mật khẩu mới không được trùng mật khẩu hiện tại',
  });
export type ChangePasswordRequest = z.infer<typeof ChangePasswordRequestSchema>;

export const CreateUserRequestSchema = z.object({
  email: z.string().trim().email('Email không hợp lệ'),
  fullName: z.string().trim().min(2, 'Họ tên tối thiểu 2 ký tự').max(120),
  role: UserRoleSchema.default('EDITOR'),
  permissions: z.array(PermissionSchema).optional().default([]),
});
export type CreateUserRequest = z.infer<typeof CreateUserRequestSchema>;

export const UpdateUserRequestSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Họ tên tối thiểu 2 ký tự').max(120).optional(),
    role: UserRoleSchema.optional(),
    permissions: z.array(PermissionSchema).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'Cần cung cấp ít nhất 1 trường để cập nhật',
  });
export type UpdateUserRequest = z.infer<typeof UpdateUserRequestSchema>;

export const CompleteProfileRequestSchema = z.object({
  fullName: z.string().trim().min(2, 'Họ tên tối thiểu 2 ký tự').max(120).optional(),
  avatarUrl: z.string().trim().url('URL ảnh đại diện không hợp lệ'),
  phone: z
    .string()
    .trim()
    .regex(/^\d{9,15}$/, 'Số điện thoại phải gồm 9 đến 15 chữ số'),
  dateOfBirth: z
    .string()
    .trim()
    .refine(
      (val) => /^\d{4}-\d{2}-\d{2}$/.test(val) && !Number.isNaN(Date.parse(val)),
      'Ngày sinh không hợp lệ (YYYY-MM-DD)'
    ),
});
export type CompleteProfileRequest = z.infer<typeof CompleteProfileRequestSchema>;

export const UpdateProfileRequestSchema = z.object({
  fullName: z.string().trim().min(2, 'Họ tên tối thiểu 2 ký tự').max(100, 'Họ tên tối đa 100 ký tự'),
  avatarUrl: z.string().trim().url('URL ảnh đại diện không hợp lệ').nullable().optional(),
  phone: z
    .string()
    .trim()
    .regex(/^\d{9,15}$/, 'Số điện thoại phải gồm 9 đến 15 chữ số')
    .nullable()
    .optional(),
  dateOfBirth: z
    .string()
    .trim()
    .refine(
      (val) => /^\d{4}-\d{2}-\d{2}$/.test(val) && !Number.isNaN(Date.parse(val)),
      'Ngày sinh không hợp lệ (YYYY-MM-DD)'
    )
    .nullable()
    .optional(),
});
export type UpdateProfileRequest = z.infer<typeof UpdateProfileRequestSchema>;

export const PostStatusSchema = z.enum(['DRAFT', 'PENDING_REVIEW', 'REJECTED', 'PUBLISHED']);
export type PostStatus = z.infer<typeof PostStatusSchema>;

export const ContentWorkflowStatusSchema = z.enum([
  'DRAFT',
  'PENDING_REVIEW',
  'REJECTED',
  'PUBLISHED',
]);
export type ContentWorkflowStatus = z.infer<typeof ContentWorkflowStatusSchema>;

const IsoDateTimeOptionalSchema = z
  .string()
  .trim()
  .refine((val) => !Number.isNaN(Date.parse(val)), 'Thời gian lên lịch không hợp lệ')
  .nullable()
  .optional();

export const SubmitContentReviewRequestSchema = z
  .object({
    scheduledAt: IsoDateTimeOptionalSchema,
  })
  .strict()
  .optional()
  .default({});
export type SubmitContentReviewRequest = z.infer<typeof SubmitContentReviewRequestSchema>;

export const ReviewContentActionSchema = z.enum([
  'PUBLISH_NOW',
  'SCHEDULE',
  'REJECT',
  'RETURN_TO_DRAFT',
]);
export type ReviewContentAction = z.infer<typeof ReviewContentActionSchema>;

export const ReviewContentRequestSchema = z
  .object({
    action: ReviewContentActionSchema,
    scheduledAt: IsoDateTimeOptionalSchema,
    rejectionReason: z.string().trim().max(500).nullable().optional(),
    note: z.string().trim().max(500).nullable().optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.action === 'SCHEDULE') {
      if (typeof data.scheduledAt !== 'string' || data.scheduledAt.trim().length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Vui lòng chọn thời gian hẹn lịch xuất bản',
          path: ['scheduledAt'],
        });
      }
    }
    if (data.action === 'REJECT') {
      if (!data.rejectionReason || data.rejectionReason.trim().length < 3) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Vui lòng nhập lý do từ chối (tối thiểu 3 ký tự)',
          path: ['rejectionReason'],
        });
      }
    }
  });
export type ReviewContentRequest = z.infer<typeof ReviewContentRequestSchema>;

export const ToggleContentVisibilityRequestSchema = z
  .object({
    isActive: z.boolean(),
  })
  .strict();
export type ToggleContentVisibilityRequest = z.infer<typeof ToggleContentVisibilityRequestSchema>;

export const UnpublishContentRequestSchema = z
  .object({
    note: z.string().trim().max(500).optional(),
  })
  .strict()
  .optional()
  .default({});
export type UnpublishContentRequest = z.infer<typeof UnpublishContentRequestSchema>;

export const ContactStatusSchema = z.enum(['NEW', 'EMAIL_FAILED', 'PROCESSED']);
export type ContactStatus = z.infer<typeof ContactStatusSchema>;

export const SlugSchema = z
  .string()
  .trim()
  .min(2, 'Slug tối thiểu 2 ký tự')
  .max(100, 'Slug tối đa 100 ký tự')
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug chỉ gồm chữ thường không dấu, số và dấu gạch ngang');

export const BrandSlugSchema = SlugSchema;

export type BrandSlug = z.infer<typeof BrandSlugSchema>;

export const MAX_ECOSYSTEM_GALLERY_IMAGES = 10;

const GalleryUrlsSchema = z
  .array(z.string().trim().url('URL ảnh thư viện không hợp lệ'))
  .max(MAX_ECOSYSTEM_GALLERY_IMAGES, `Tối đa ${MAX_ECOSYSTEM_GALLERY_IMAGES} ảnh con trong thư viện`);

export const BrandSchema = z.object({
  id: z.string().uuid(),
  slug: SlugSchema,
  nameVi: z.string().min(1),
  nameEn: z.string().min(1),
  descriptionVi: z.string(),
  descriptionEn: z.string(),
  externalUrl: z.string().url().nullable().optional(),
  logoUrl: z.string().url().nullable().optional(),
  galleryUrls: GalleryUrlsSchema.default([]),
  phone: z.string().nullable().optional(),
  openingHoursVi: z.string().nullable().optional(),
  openingHoursEn: z.string().nullable().optional(),
  addressVi: z.string().nullable().optional(),
  addressEn: z.string().nullable().optional(),
  isActive: z.boolean().default(true),
  status: ContentWorkflowStatusSchema.default('PUBLISHED'),
  rejectionReason: z.string().nullable().optional(),
  autoReturnedReason: z.string().nullable().optional(),
  submittedAt: z.coerce.date().nullable().optional(),
  reviewExpiresAt: z.coerce.date().nullable().optional(),
  publishedAt: z.coerce.date().nullable().optional(),
  scheduledAt: z.coerce.date().nullable().optional(),
  createdById: z.string().uuid().nullable().optional(),
  updatedById: z.string().uuid().nullable().optional(),
  createdBy: z
    .object({
      id: z.string().uuid(),
      fullName: z.string(),
      slug: z.string(),
    })
    .nullable()
    .optional(),
  isPubliclyVisible: z.boolean().optional(),
  sortOrder: z.number().int().default(0),
});

export type Brand = z.infer<typeof BrandSchema>;

export const BrandOptionSchema = z.object({
  id: z.string().uuid(),
  slug: SlugSchema,
  nameVi: z.string().min(1),
  nameEn: z.string().min(1),
  isActive: z.boolean(),
  status: ContentWorkflowStatusSchema.optional(),
  scheduledAt: z.coerce.date().nullable().optional(),
});

export type BrandOption = z.infer<typeof BrandOptionSchema>;

const OptionalShortText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} tối đa ${max} ký tự`)
    .nullable()
    .optional()
    .transform((val) => {
      if (val === undefined) return undefined;
      return val === null || val === '' ? null : val;
    });

export const CreateBrandRequestSchema = z
  .object({
    slug: SlugSchema,
    nameVi: z.string().trim().min(1, 'Vui lòng nhập tên tiếng Việt'),
    nameEn: z.string().trim().min(1, 'Vui lòng nhập tên tiếng Anh'),
    descriptionVi: z.string().trim().min(1, 'Vui lòng nhập mô tả tiếng Việt'),
    descriptionEn: z.string().trim().min(1, 'Vui lòng nhập mô tả tiếng Anh'),
    externalUrl: z.string().url('Liên kết ngoài không hợp lệ').nullable().optional(),
    logoUrl: z.string().url('URL ảnh không hợp lệ').nullable().optional(),
    galleryUrls: GalleryUrlsSchema.default([]),
    phone: OptionalShortText(60, 'Số điện thoại'),
    openingHoursVi: OptionalShortText(120, 'Giờ hoạt động (VI)'),
    openingHoursEn: OptionalShortText(120, 'Giờ hoạt động (EN)'),
    addressVi: OptionalShortText(300, 'Địa chỉ cơ sở (VI)'),
    addressEn: OptionalShortText(300, 'Địa chỉ cơ sở (EN)'),
    isActive: z.boolean().default(true),
    status: z.enum(['DRAFT', 'PENDING_REVIEW', 'PUBLISHED']).default('DRAFT'),
    scheduledAt: z.coerce.date().nullable().optional(),
    sortOrder: z.number().int().min(0).optional(),
  })
  .strict();

export type CreateBrandRequest = z.infer<typeof CreateBrandRequestSchema>;

export const UpdateBrandRequestSchema = z
  .object({
    nameVi: z.string().trim().min(1).optional(),
    nameEn: z.string().trim().min(1).optional(),
    descriptionVi: z.string().trim().optional(),
    descriptionEn: z.string().trim().optional(),
    externalUrl: z.string().url().nullable().optional(),
    logoUrl: z.string().url().nullable().optional(),
    galleryUrls: GalleryUrlsSchema.optional(),
    phone: OptionalShortText(60, 'Số điện thoại'),
    openingHoursVi: OptionalShortText(120, 'Giờ hoạt động (VI)'),
    openingHoursEn: OptionalShortText(120, 'Giờ hoạt động (EN)'),
    addressVi: OptionalShortText(300, 'Địa chỉ cơ sở (VI)'),
    addressEn: OptionalShortText(300, 'Địa chỉ cơ sở (EN)'),
    isActive: z.boolean().optional(),
    status: z.enum(['DRAFT', 'PENDING_REVIEW', 'PUBLISHED']).optional(),
    scheduledAt: z.coerce.date().nullable().optional(),
    sortOrder: z.number().int().min(0).optional(),
  })
  .strict()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'At least one field must be provided',
  });

export type UpdateBrandRequest = z.infer<typeof UpdateBrandRequestSchema>;

export const ReorderBrandsRequestSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string().uuid(),
        sortOrder: z.number().int().min(0),
      })
    )
    .min(1),
});

export type ReorderBrandsRequest = z.infer<typeof ReorderBrandsRequestSchema>;

export const ALLOWED_MEDIA_FOLDERS = [
  'hungphu/avatars',
  'hungphu/ecosystems',
  'hungphu/posts',
  'hungphu/banners',
  'hungphu/about',
  'hungphu/careers',
] as const;

export const CV_UPLOAD_FOLDER = 'hungphu/cvs' as const;

export const MediaFolderSchema = z.enum(ALLOWED_MEDIA_FOLDERS);
export type MediaFolder = z.infer<typeof MediaFolderSchema>;

export const UploadSignatureRequestSchema = z.object({
  folder: MediaFolderSchema.default('hungphu/avatars'),
});
export type UploadSignatureRequest = z.infer<typeof UploadSignatureRequestSchema>;

export const PostSchema = z.object({
  id: z.string().uuid(),
  slug: z.string().min(1),
  titleVi: z.string().min(1),
  titleEn: z.string().min(1),
  excerptVi: z.string().nullable().optional(),
  excerptEn: z.string().nullable().optional(),
  contentVi: z.string().min(1),
  contentEn: z.string().min(1),
  thumbnailUrl: z.string().url().nullable().optional(),
  status: PostStatusSchema,
  isActive: z.boolean().default(true),
  rejectionReason: z.string().nullable().optional(),
  autoReturnedReason: z.string().nullable().optional(),
  submittedAt: z.coerce.date().nullable().optional(),
  reviewExpiresAt: z.coerce.date().nullable().optional(),
  publishedAt: z.coerce.date().nullable().optional(),
  scheduledAt: z.coerce.date().nullable().optional(),
  authorId: z.string().uuid().nullable().optional(),
  brandId: z.string().uuid().nullable().optional(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type Post = z.infer<typeof PostSchema>;

export interface PostAuthorInfo {
  id: string;
  fullName: string;
  slug: string;
}

export interface PostBrandInfo {
  id: string;
  slug: string;
  nameVi: string;
  nameEn: string;
  deletedAt?: string | null;
}

export const PostDraftStatusSchema = z.enum(['DRAFT', 'PENDING_REVIEW', 'REJECTED']);
export type PostDraftStatus = z.infer<typeof PostDraftStatusSchema>;

export interface PostDraftInfo {
  id: string;
  postId: string;
  titleVi: string;
  titleEn: string;
  excerptVi: string | null;
  excerptEn: string | null;
  contentVi: string;
  contentEn: string;
  thumbnailUrl: string | null;
  brandId: string | null;
  status: PostDraftStatus;
  rejectionReason: string | null;
  autoReturnedReason: string | null;
  scheduledAt: string | null;
  submittedAt: string | null;
  reviewExpiresAt: string | null;
  baseVersion: number;
  version: number;
  createdById: string | null;
  updatedById: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PostRevisionInfo {
  id: string;
  postId: string;
  version: number;
  actorId: string | null;
  actor: PostAuthorInfo | null;
  action: string;
  snapshot: Record<string, unknown>;
  changedFields: string[];
  note: string | null;
  createdAt: string;
}

export interface PostWithRelations {
  id: string;
  slug: string;
  titleVi: string;
  titleEn: string;
  excerptVi: string | null;
  excerptEn: string | null;
  contentVi: string;
  contentEn: string;
  thumbnailUrl: string | null;
  status: PostStatus;
  isActive: boolean;
  rejectionReason: string | null;
  autoReturnedReason: string | null;
  submittedAt: string | null;
  reviewExpiresAt: string | null;
  publishedAt: string | null;
  scheduledAt: string | null;
  authorId: string | null;
  updatedById?: string | null;
  brandId: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
  author: PostAuthorInfo | null;
  brand: PostBrandInfo | null;
  draft?: PostDraftInfo | null;
  isPubliclyVisible?: boolean;
}

export type DashboardPendingKind = 'POST' | 'DRAFT' | 'BRAND' | 'BANNER' | 'JOB' | 'ABOUT_DRAFT';

export interface DashboardPendingItem {
  kind: DashboardPendingKind;
  entityId: string;
  postId: string;
  slug: string;
  titleVi: string;
  titleEn: string;
  authorName: string | null;
  brandNameVi: string | null;
  scheduledAt: string | null;
  reviewExpiresAt: string | null;
  updatedAt: string;
}

export interface DashboardSummaryResponse {
  scope: 'ADMIN' | 'EDITOR';
  ecosystems: {
    total: number;
    publicCount: number;
    scheduledCount: number;
    pendingCount: number;
    draftCount: number;
    rejectedCount: number;
    hiddenCount: number;
  } | null;
  contacts: {
    total: number;
    newCount: number;
    failedCount: number;
  } | null;
  banners: {
    total: number;
    publicCount: number;
    scheduledCount: number;
    pendingCount: number;
    draftCount: number;
    rejectedCount: number;
    expiredCount: number;
    hiddenCount: number;
  } | null;
  jobs: {
    total: number;
    publicCount: number;
    scheduledCount: number;
    pendingCount: number;
    draftCount: number;
    rejectedCount: number;
    hiddenCount: number;
  } | null;
  about: {
    hasPendingDraft: boolean;
    draftStatus: PostDraftStatus | null;
    draftScheduledAt: string | null;
    draftApprovedToApplyAt: string | null;
  } | null;
  pendingReview: {
    total: number;
    pendingPosts: number;
    pendingDrafts: number;
    pendingBrands: number;
    pendingBanners: number;
    pendingJobs: number;
    pendingAboutDraft: number;
  } | null;
  posts: {
    publishedCount: number;
    scheduledCount: number;
    hiddenCount: number;
  } | null;
  staff: {
    total: number;
    activeCount: number;
    pendingActivationCount: number;
  } | null;
  myPosts: {
    total: number;
    draftCount: number;
    pendingCount: number;
    rejectedCount: number;
    publishedCount: number;
    autoReturnedCount: number;
  } | null;
  pendingItems: DashboardPendingItem[];
}

export interface PaginatedPostsResponse<T = PostWithRelations> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export const UserStatusFilterSchema = z.enum(['PENDING_ACTIVATION', 'ACTIVE', 'LOCKED']);
export type UserStatusFilter = z.infer<typeof UserStatusFilterSchema>;

export const CreatePostRequestSchema = z
  .object({
    slug: SlugSchema,
    titleVi: z.string().trim().min(2, 'Tiêu đề tiếng Việt tối thiểu 2 ký tự').max(200),
    titleEn: z.string().trim().min(2, 'Tiêu đề tiếng Anh tối thiểu 2 ký tự').max(200),
    excerptVi: z.string().trim().max(500).nullable().optional(),
    excerptEn: z.string().trim().max(500).nullable().optional(),
    contentVi: z.string().trim().min(10, 'Nội dung tiếng Việt tối thiểu 10 ký tự'),
    contentEn: z.string().trim().min(10, 'Nội dung tiếng Anh tối thiểu 10 ký tự'),
    thumbnailUrl: z.string().trim().url('URL ảnh đại diện không hợp lệ').nullable().optional(),
    brandId: z.string().uuid('Hệ sinh thái không hợp lệ').nullable().optional(),
    status: z.enum(['DRAFT', 'PENDING_REVIEW', 'PUBLISHED']).default('DRAFT'),
    scheduledAt: IsoDateTimeOptionalSchema,
  })
  .strict();

export type CreatePostRequest = z.infer<typeof CreatePostRequestSchema>;

// DTO cập nhật nội dung dùng Zod .strict() với compare-and-set version locking (cấm sửa authorId, status, publishedAt, updatedById, slug)
export const UpdatePostRequestSchema = z
  .object({
    version: z.number().int().min(1, 'Thiếu version bài viết'),
    draftVersion: z.number().int().min(1).optional(),
    titleVi: z.string().trim().min(2, 'Tiêu đề tiếng Việt tối thiểu 2 ký tự').max(200).optional(),
    titleEn: z.string().trim().min(2, 'Tiêu đề tiếng Anh tối thiểu 2 ký tự').max(200).optional(),
    excerptVi: z.string().trim().max(500).nullable().optional(),
    excerptEn: z.string().trim().max(500).nullable().optional(),
    contentVi: z.string().trim().min(10, 'Nội dung tiếng Việt tối thiểu 10 ký tự').optional(),
    contentEn: z.string().trim().min(10, 'Nội dung tiếng Anh tối thiểu 10 ký tự').optional(),
    thumbnailUrl: z.string().trim().url('URL ảnh đại diện không hợp lệ').nullable().optional(),
    brandId: z.string().uuid('Hệ sinh thái không hợp lệ').nullable().optional(),
    scheduledAt: IsoDateTimeOptionalSchema,
  })
  .strict()
  .refine(
    (data) =>
      [
        data.titleVi,
        data.titleEn,
        data.excerptVi,
        data.excerptEn,
        data.contentVi,
        data.contentEn,
        data.thumbnailUrl,
        data.brandId,
        data.scheduledAt,
      ].some((value) => value !== undefined),
    {
      message: 'Cần cung cấp ít nhất một trường nội dung để cập nhật',
    }
  );

export type UpdatePostRequest = z.infer<typeof UpdatePostRequestSchema>;

export const SubmitPostReviewRequestSchema = z
  .object({
    target: z.enum(['POST', 'DRAFT']).optional(),
    scheduledAt: IsoDateTimeOptionalSchema,
  })
  .strict()
  .optional()
  .default({});

export type SubmitPostReviewRequest = z.infer<typeof SubmitPostReviewRequestSchema>;

export const ReviewPostActionSchema = z.enum([
  'PUBLISH_NOW',
  'SCHEDULE',
  'APPROVE_DRAFT',
  'REJECT',
  'RETURN_TO_DRAFT',
]);
export type ReviewPostAction = z.infer<typeof ReviewPostActionSchema>;

export const ReviewPostRequestSchema = z
  .object({
    action: ReviewPostActionSchema,
    target: z.enum(['POST', 'DRAFT']).optional(),
    scheduledAt: IsoDateTimeOptionalSchema,
    rejectionReason: z.string().trim().max(500).nullable().optional(),
    forceOverwriteStaleDraft: z.boolean().optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.action === 'SCHEDULE') {
      if (typeof data.scheduledAt !== 'string' || data.scheduledAt.trim().length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Vui lòng chọn thời gian hẹn lịch xuất bản',
          path: ['scheduledAt'],
        });
      }
    }
    if (data.action === 'REJECT') {
      if (!data.rejectionReason || data.rejectionReason.trim().length < 3) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Vui lòng nhập lý do từ chối (tối thiểu 3 ký tự)',
          path: ['rejectionReason'],
        });
      }
    }
  });

export type ReviewPostRequest = z.infer<typeof ReviewPostRequestSchema>;

export const UnpublishPostRequestSchema = z
  .object({
    note: z.string().trim().max(500).optional(),
  })
  .strict()
  .optional()
  .default({});

export type UnpublishPostRequest = z.infer<typeof UnpublishPostRequestSchema>;

export const RestorePostRevisionRequestSchema = z
  .object({
    note: z.string().trim().max(500).optional(),
  })
  .strict()
  .optional()
  .default({});

export type RestorePostRevisionRequest = z.infer<typeof RestorePostRevisionRequestSchema>;

const PHONE_REGEX = /^[0-9+\s().-]{8,20}$/;

export const ContactRequestSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Họ tên tối thiểu 2 ký tự').max(120),
    phone: z
      .string()
      .trim()
      .min(8, 'Số điện thoại tối thiểu 8 ký tự')
      .max(20, 'Số điện thoại tối đa 20 ký tự')
      .refine(
        (val) => PHONE_REGEX.test(val) && val.replace(/\D/g, '').length >= 8,
        'Số điện thoại không hợp lệ'
      ),
    email: z.string().trim().email('Email không hợp lệ').optional().or(z.literal('')),
    subject: z.string().trim().min(2, 'Chủ đề tối thiểu 2 ký tự').max(160),
    message: z.string().trim().min(10, 'Nội dung tối thiểu 10 ký tự').max(2000),
    consentAccepted: z.literal(true),
    // Trường honeypot ẩn chống spam (AGENTS.md mục 7)
    website: z.string().max(0).optional(),
    turnstileToken: z.string().trim().min(1, 'Vui lòng hoàn tất xác thực chống bot'),
  })
  .strict();

export type ContactRequest = z.infer<typeof ContactRequestSchema>;

export const UpdateContactStatusRequestSchema = z
  .object({
    status: ContactStatusSchema,
  })
  .strict();

export type UpdateContactStatusRequest = z.infer<typeof UpdateContactStatusRequestSchema>;

export const ContactSchema = z.object({
  id: z.string().uuid(),
  fullName: z.string().min(2).max(120),
  phone: z.string().min(8).max(20),
  email: z.string().email().nullable().optional(),
  subject: z.string().min(2).max(160),
  message: z.string().min(10).max(2000),
  consentAccepted: z.boolean(),
  status: ContactStatusSchema,
  ipAddress: z.string().nullable().optional(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type Contact = z.infer<typeof ContactSchema>;

export interface ContactRecord {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  subject: string;
  message: string;
  consentAccepted: boolean;
  status: ContactStatus;
  ipAddress: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedContactsResponse {
  items: ContactRecord[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

// Thông tin pháp lý chính thức trích từ Giấy CNĐKDN (MSDN 1301037083)
export const CORPORATE_LEGAL_INFO = {
  fullNameVi: 'CÔNG TY TRÁCH NHIỆM HỮU HẠN ĐẦU TƯ - DỊCH VỤ - DU LỊCH HƯNG PHÚ',
  fullNameEn: 'Hung Phu Investment – Service – Tourism Co., Ltd',
  shortNameVi: 'CÔNG TY TNHH ĐT - DV - DL HƯNG PHÚ',
  shortNameEn: 'HUNG PHU IST CO., LTD',
  legalFormVi:
    'Công ty trách nhiệm hữu hạn hai thành viên trở lên (chuyển đổi từ Công ty TNHH Một thành viên Trung tâm Hội nghị Tiệc cưới Hưng Phú)',
  legalFormEn:
    'Multi-member Limited Liability Company (converted from Hung Phu Wedding Convention Center One-Member Co., Ltd)',
  taxCode: '1301037083',
  establishedDate: '05/09/2017',
  issuingAuthorityVi: 'Phòng Đăng ký kinh doanh – Sở Kế hoạch và Đầu tư tỉnh Bến Tre',
  issuingAuthorityEn:
    'Business Registration Office – Department of Planning and Investment of Ben Tre Province',
  charterCapitalVi: '10.000.000.000 đồng',
  charterCapitalCompactVi: '10 tỷ đồng',
  charterCapitalEn: '10,000,000,000 VND',
  charterCapitalCompactEn: '10B VND',
  legalRepresentative: 'TRẦN HỮU NGHỊ',
  legalRepresentativeTitleVi: 'Ông Trần Hữu Nghị',
  legalRepresentativeTitleEn: 'Mr. Tran Huu Nghi',
  statusVi: 'Đang hoạt động',
  statusEn: 'Active',
  registeredAddressVi:
    '(Thửa đất số 01, tờ bản đồ số 14), đường Nguyễn Thị Định, khu phố 2, Phường Phú Tân, Tỉnh Vĩnh Long, Việt Nam',
  registeredAddressEn:
    '(Parcel No. 01, Map Sheet No. 14), Nguyen Thi Dinh Street, Quarter 2, Phu Tan Ward, Vinh Long Province, Vietnam',
} as const;

// Giá trị tạm cho các mục chưa chốt (AGENTS.md mục 9)
export const SITE_PLACEHOLDER_CONFIG = {
  companyNameVi: 'Công ty TNHH Đầu tư – Dịch vụ – Du lịch Hưng Phú',
  companyNameEn: CORPORATE_LEGAL_INFO.fullNameEn,
  sloganVi: 'Cuộc sống thăng hoa',
  hotline: '0xxx xxx xxx',
  zalo: '0xxx xxx xxx',
  email: '',
  domain: 'https://hungphu-placeholder.vn',
  addressVi:
    'Khu đô thị Hưng Phú, đường Nguyễn Thị Định, phường Phú Tân, TP. Bến Tre, tỉnh Bến Tre',
  addressEn:
    'Hung Phu Urban Area, Nguyen Thi Dinh Street, Phu Tan Ward, Ben Tre City, Ben Tre Province',
  mapUrl:
    'https://www.google.com/maps?cid=11799216466722268098&g_mp=CiVnb29nbGUubWFwcy5wbGFjZXMudjEuUGxhY2VzLkdldFBsYWNlEAMYASAF',
  workingHoursVi: '08:00 – 17:00 (Thứ 2 – Thứ 7)',
  workingHoursEn: '08:00 – 17:00 (Mon – Sat)',
  taxCode: CORPORATE_LEGAL_INFO.taxCode,
  businessLicenseVi:
    'Giấy CNĐKDN số 1301037083, cấp ngày 05/09/2017 – Phòng ĐKKD – Sở KH&ĐT tỉnh Bến Tre',
  businessLicenseEn:
    'Business Registration No. 1301037083, issued 05/09/2017 – Business Registration Office – Ben Tre DPI',
  registeredAddressVi: CORPORATE_LEGAL_INFO.registeredAddressVi as string | null,
  registeredAddressEn: CORPORATE_LEGAL_INFO.registeredAddressEn as string | null,
  facebookUrl: '',
  hotelWebsiteUrl: '',
} as const;

export function extractDigits(val: string): string {
  return val.replace(/\D/g, '');
}

export function isRealContactNumber(val: string): boolean {
  return !/[xX]/.test(val) && extractDigits(val).length >= 8;
}

export function splitContactPhones(raw: string | null | undefined): string[] {
  if (!raw) {
    return [];
  }
  return raw
    .split('/')
    .map((part) => part.trim())
    .filter((part) => part.length > 0 && isRealContactNumber(part));
}

const OptionalUrlOrEmptySchema = z
  .string()
  .trim()
  .url('URL không hợp lệ')
  .or(z.literal(''))
  .nullable()
  .optional();

export const UpdateSiteSettingsRequestSchema = z
  .object({
    hotline: z.string().trim().min(3, 'Hotline tối thiểu 3 ký tự').max(40),
    zalo: z.string().trim().min(3, 'Số Zalo tối thiểu 3 ký tự').max(40),
    email: z.string().trim().email('Email không hợp lệ').or(z.literal('')),
    addressVi: z.string().trim().min(5, 'Địa chỉ tiếng Việt tối thiểu 5 ký tự').max(300),
    addressEn: z.string().trim().min(5, 'Địa chỉ tiếng Anh tối thiểu 5 ký tự').max(300),
    mapUrl: OptionalUrlOrEmptySchema,
    workingHoursVi: z.string().trim().max(160).nullable().optional(),
    workingHoursEn: z.string().trim().max(160).nullable().optional(),
    taxCode: OptionalShortText(40, 'Mã số doanh nghiệp / MST'),
    businessLicenseVi: OptionalShortText(200, 'Giấy CNĐKDN (VI)'),
    businessLicenseEn: OptionalShortText(200, 'Giấy CNĐKDN (EN)'),
    registeredAddressVi: OptionalShortText(300, 'Địa chỉ ĐKKD (VI)'),
    registeredAddressEn: OptionalShortText(300, 'Địa chỉ ĐKKD (EN)'),
    facebookUrl: OptionalUrlOrEmptySchema,
    hotelWebsiteUrl: OptionalUrlOrEmptySchema,
  })
  .strict();

export type UpdateSiteSettingsRequest = z.infer<typeof UpdateSiteSettingsRequestSchema>;

export const SiteSettingsSchema = z.object({
  id: z.string(),
  hotline: z.string(),
  zalo: z.string(),
  email: z.string(),
  addressVi: z.string(),
  addressEn: z.string(),
  mapUrl: z.string().nullable(),
  workingHoursVi: z.string().nullable(),
  workingHoursEn: z.string().nullable(),
  taxCode: z.string().nullable().optional(),
  businessLicenseVi: z.string().nullable().optional(),
  businessLicenseEn: z.string().nullable().optional(),
  registeredAddressVi: z.string().nullable().optional(),
  registeredAddressEn: z.string().nullable().optional(),
  facebookUrl: z.string().nullable(),
  hotelWebsiteUrl: z.string().nullable(),
  updatedById: z.string().nullable().optional(),
  updatedAt: z.string().nullable().optional(),
});

export type SiteSettings = z.infer<typeof SiteSettingsSchema>;

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  id: 'default',
  hotline: SITE_PLACEHOLDER_CONFIG.hotline,
  zalo: SITE_PLACEHOLDER_CONFIG.zalo,
  email: SITE_PLACEHOLDER_CONFIG.email,
  addressVi: SITE_PLACEHOLDER_CONFIG.addressVi,
  addressEn: SITE_PLACEHOLDER_CONFIG.addressEn,
  mapUrl: SITE_PLACEHOLDER_CONFIG.mapUrl,
  workingHoursVi: SITE_PLACEHOLDER_CONFIG.workingHoursVi,
  workingHoursEn: SITE_PLACEHOLDER_CONFIG.workingHoursEn,
  taxCode: SITE_PLACEHOLDER_CONFIG.taxCode,
  businessLicenseVi: SITE_PLACEHOLDER_CONFIG.businessLicenseVi,
  businessLicenseEn: SITE_PLACEHOLDER_CONFIG.businessLicenseEn,
  registeredAddressVi: SITE_PLACEHOLDER_CONFIG.registeredAddressVi,
  registeredAddressEn: SITE_PLACEHOLDER_CONFIG.registeredAddressEn,
  facebookUrl: SITE_PLACEHOLDER_CONFIG.facebookUrl || null,
  hotelWebsiteUrl: SITE_PLACEHOLDER_CONFIG.hotelWebsiteUrl || null,
  updatedById: null,
  updatedAt: null,
};

export const BannerDisplayModeSchema = z.enum(['IMAGE_WITH_OVERLAY', 'IMAGE_ONLY']);
export type BannerDisplayMode = z.infer<typeof BannerDisplayModeSchema>;

export const BannerPlacementSchema = z.enum(['HOME_HERO']);
export type BannerPlacement = z.infer<typeof BannerPlacementSchema>;

export const BannerTextAlignSchema = z.enum(['LEFT', 'CENTER']);
export type BannerTextAlign = z.infer<typeof BannerTextAlignSchema>;

export function isSafeHref(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) {
    return true;
  }
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

const SafeHrefOptionalSchema = z
  .string()
  .trim()
  .max(500, 'Liên kết tối đa 500 ký tự')
  .refine(
    (val) => val === '' || isSafeHref(val),
    'Liên kết chỉ chấp nhận đường dẫn nội bộ (/...) hoặc http(s)://'
  )
  .nullable()
  .optional();

const OptionalImageUrlSchema = z
  .string()
  .trim()
  .url('URL ảnh không hợp lệ')
  .or(z.literal(''))
  .nullable()
  .optional();

const OptionalBannerTextSchema = z.string().trim().max(500).nullable().optional();
const OptionalBannerDateSchema = z.coerce.date().nullable().optional();

export const BannerSchema = z.object({
  id: z.string().uuid(),
  placement: BannerPlacementSchema,
  displayMode: BannerDisplayModeSchema,
  imageUrlVi: z.string().url(),
  imageUrlEn: z.string().url().nullable().optional(),
  mobileImageUrlVi: z.string().url().nullable().optional(),
  mobileImageUrlEn: z.string().url().nullable().optional(),
  badgeVi: z.string().nullable().optional(),
  badgeEn: z.string().nullable().optional(),
  titleVi: z.string().min(1),
  titleEn: z.string().min(1),
  subtitleVi: z.string().nullable().optional(),
  subtitleEn: z.string().nullable().optional(),
  ctaLabelVi: z.string().nullable().optional(),
  ctaLabelEn: z.string().nullable().optional(),
  ctaHref: z.string().nullable().optional(),
  secondaryCtaLabelVi: z.string().nullable().optional(),
  secondaryCtaLabelEn: z.string().nullable().optional(),
  secondaryCtaHref: z.string().nullable().optional(),
  openInNewTab: z.boolean().default(false),
  textAlign: BannerTextAlignSchema.default('LEFT'),
  isActive: z.boolean().default(true),
  status: ContentWorkflowStatusSchema.default('PUBLISHED'),
  rejectionReason: z.string().nullable().optional(),
  autoReturnedReason: z.string().nullable().optional(),
  submittedAt: z.coerce.date().nullable().optional(),
  reviewExpiresAt: z.coerce.date().nullable().optional(),
  publishedAt: z.coerce.date().nullable().optional(),
  startAt: z.coerce.date().nullable().optional(),
  endAt: z.coerce.date().nullable().optional(),
  sortOrder: z.number().int().default(1),
  createdById: z.string().uuid().nullable().optional(),
  updatedById: z.string().uuid().nullable().optional(),
  createdBy: z
    .object({
      id: z.string().uuid(),
      fullName: z.string(),
      slug: z.string(),
    })
    .nullable()
    .optional(),
  isPubliclyVisible: z.boolean().optional(),
  createdAt: z.coerce.date().optional(),
  updatedAt: z.coerce.date().optional(),
});

export type Banner = z.infer<typeof BannerSchema>;

export const CreateBannerRequestSchema = z
  .object({
    placement: BannerPlacementSchema.default('HOME_HERO'),
    displayMode: BannerDisplayModeSchema.default('IMAGE_WITH_OVERLAY'),
    imageUrlVi: z.string().trim().url('Vui lòng tải lên URL ảnh tiếng Việt hợp lệ'),
    imageUrlEn: OptionalImageUrlSchema,
    mobileImageUrlVi: OptionalImageUrlSchema,
    mobileImageUrlEn: OptionalImageUrlSchema,
    badgeVi: z.string().trim().max(120).nullable().optional(),
    badgeEn: z.string().trim().max(120).nullable().optional(),
    titleVi: z.string().trim().min(1, 'Vui lòng nhập tiêu đề / tên banner tiếng Việt').max(200),
    titleEn: z.string().trim().min(1, 'Vui lòng nhập tiêu đề / tên banner tiếng Anh').max(200),
    subtitleVi: OptionalBannerTextSchema,
    subtitleEn: OptionalBannerTextSchema,
    ctaLabelVi: z.string().trim().max(80).nullable().optional(),
    ctaLabelEn: z.string().trim().max(80).nullable().optional(),
    ctaHref: SafeHrefOptionalSchema,
    secondaryCtaLabelVi: z.string().trim().max(80).nullable().optional(),
    secondaryCtaLabelEn: z.string().trim().max(80).nullable().optional(),
    secondaryCtaHref: SafeHrefOptionalSchema,
    openInNewTab: z.boolean().default(false),
    textAlign: BannerTextAlignSchema.default('LEFT'),
    isActive: z.boolean().default(true),
    status: z.enum(['DRAFT', 'PENDING_REVIEW', 'PUBLISHED']).default('DRAFT'),
    startAt: OptionalBannerDateSchema,
    endAt: OptionalBannerDateSchema,
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.startAt && data.endAt && data.endAt.getTime() <= data.startAt.getTime()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endAt'],
        message: 'Thời gian kết thúc phải sau thời gian bắt đầu',
      });
    }
  });

export type CreateBannerRequest = z.infer<typeof CreateBannerRequestSchema>;

export const UpdateBannerRequestSchema = z
  .object({
    placement: BannerPlacementSchema.optional(),
    displayMode: BannerDisplayModeSchema.optional(),
    imageUrlVi: z.string().trim().url('URL ảnh tiếng Việt không hợp lệ').optional(),
    imageUrlEn: OptionalImageUrlSchema,
    mobileImageUrlVi: OptionalImageUrlSchema,
    mobileImageUrlEn: OptionalImageUrlSchema,
    badgeVi: z.string().trim().max(120).nullable().optional(),
    badgeEn: z.string().trim().max(120).nullable().optional(),
    titleVi: z.string().trim().min(1, 'Tiêu đề tiếng Việt không được trống').max(200).optional(),
    titleEn: z.string().trim().min(1, 'Tiêu đề tiếng Anh không được trống').max(200).optional(),
    subtitleVi: OptionalBannerTextSchema,
    subtitleEn: OptionalBannerTextSchema,
    ctaLabelVi: z.string().trim().max(80).nullable().optional(),
    ctaLabelEn: z.string().trim().max(80).nullable().optional(),
    ctaHref: SafeHrefOptionalSchema,
    secondaryCtaLabelVi: z.string().trim().max(80).nullable().optional(),
    secondaryCtaLabelEn: z.string().trim().max(80).nullable().optional(),
    secondaryCtaHref: SafeHrefOptionalSchema,
    openInNewTab: z.boolean().optional(),
    textAlign: BannerTextAlignSchema.optional(),
    isActive: z.boolean().optional(),
    status: z.enum(['DRAFT', 'PENDING_REVIEW', 'PUBLISHED']).optional(),
    startAt: OptionalBannerDateSchema,
    endAt: OptionalBannerDateSchema,
    sortOrder: z.number().int().min(0).optional(),
  })
  .strict()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'Cần cung cấp ít nhất 1 trường để cập nhật banner',
  })
  .superRefine((data, ctx) => {
    if (data.startAt && data.endAt && data.endAt.getTime() <= data.startAt.getTime()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['endAt'],
        message: 'Thời gian kết thúc phải sau thời gian bắt đầu',
      });
    }
  });

export type UpdateBannerRequest = z.infer<typeof UpdateBannerRequestSchema>;

export const ReorderBannersRequestSchema = z
  .object({
    items: z
      .array(
        z.object({
          id: z.string().uuid(),
          sortOrder: z.number().int().min(0),
        })
      )
      .min(1),
  })
  .strict();

export type ReorderBannersRequest = z.infer<typeof ReorderBannersRequestSchema>;

const AboutImageSourceSchema = z
  .string()
  .trim()
  .min(1, 'Vui lòng cung cấp đường dẫn ảnh')
  .max(500, 'Đường dẫn ảnh tối đa 500 ký tự')
  .refine(
    (val) => val.startsWith('/images/') || isSafeHref(val),
    'Đường dẫn ảnh chỉ chấp nhận /images/... hoặc http(s)://'
  );

export const AboutStatItemSchema = z.object({
  value: z.string().trim().min(1, 'Giá trị không được trống').max(30, 'Tối đa 30 ký tự'),
  labelVi: z.string().trim().min(1, 'Nhãn tiếng Việt không được trống').max(80),
  labelEn: z.string().trim().min(1, 'Nhãn tiếng Anh không được trống').max(80),
});

export type AboutStatItem = z.infer<typeof AboutStatItemSchema>;

export const AboutCoreValueItemSchema = z.object({
  titleVi: z.string().trim().min(1, 'Tên giá trị (VI) không được trống').max(80),
  titleEn: z.string().trim().min(1, 'Tên giá trị (EN) không được trống').max(80),
  descriptionVi: z.string().trim().min(1, 'Mô tả giá trị (VI) không được trống').max(260),
  descriptionEn: z.string().trim().min(1, 'Mô tả giá trị (EN) không được trống').max(260),
});

export type AboutCoreValueItem = z.infer<typeof AboutCoreValueItemSchema>;

export const AboutFutureLinkTypeSchema = z.enum(['NONE', 'HOTEL_SETTING', 'CONTACT']);
export type AboutFutureLinkType = z.infer<typeof AboutFutureLinkTypeSchema>;

export const AboutFutureItemSchema = z.object({
  titleVi: z.string().trim().min(1, 'Tiêu đề định hướng (VI) không được trống').max(80),
  titleEn: z.string().trim().min(1, 'Tiêu đề định hướng (EN) không được trống').max(80),
  descriptionVi: z.string().trim().min(1, 'Mô tả định hướng (VI) không được trống').max(260),
  descriptionEn: z.string().trim().min(1, 'Mô tả định hướng (EN) không được trống').max(260),
  statusLabelVi: z.string().trim().min(1, 'Nhãn trạng thái (VI) không được trống').max(40),
  statusLabelEn: z.string().trim().min(1, 'Nhãn trạng thái (EN) không được trống').max(40),
  linkType: AboutFutureLinkTypeSchema.default('NONE'),
});

export type AboutFutureItem = z.infer<typeof AboutFutureItemSchema>;

const AboutPageContentShape = {
  heroImageUrl: AboutImageSourceSchema.default('/images/about-community.jpg'),
  heroTitleVi: z.string().trim().min(1, 'Tiêu đề mở đầu (VI) không được trống').max(160),
  heroTitleEn: z.string().trim().min(1, 'Tiêu đề mở đầu (EN) không được trống').max(160),
  heroSubtitleVi: z.string().trim().min(1, 'Dẫn nhập (VI) không được trống').max(360),
  heroSubtitleEn: z.string().trim().min(1, 'Dẫn nhập (EN) không được trống').max(360),
  storyTitleVi: z.string().trim().min(1, 'Tiêu đề câu chuyện (VI) không được trống').max(160),
  storyTitleEn: z.string().trim().min(1, 'Tiêu đề câu chuyện (EN) không được trống').max(160),
  storyContentVi: z.string().trim().min(1, 'Nội dung câu chuyện (VI) không được trống').max(4000),
  storyContentEn: z.string().trim().min(1, 'Nội dung câu chuyện (EN) không được trống').max(4000),
  storyImageUrl: AboutImageSourceSchema.default('/images/hung-phu-building.jpg'),
  stats: z.array(AboutStatItemSchema).min(1, 'Cần ít nhất 1 chỉ số').max(4, 'Tối đa 4 chỉ số'),
  visionTitleVi: z.string().trim().min(1, 'Tiêu đề Tầm nhìn (VI) không được trống').max(120),
  visionTitleEn: z.string().trim().min(1, 'Tiêu đề Tầm nhìn (EN) không được trống').max(120),
  visionBodyVi: z.string().trim().min(1, 'Nội dung Tầm nhìn (VI) không được trống').max(1000),
  visionBodyEn: z.string().trim().min(1, 'Nội dung Tầm nhìn (EN) không được trống').max(1000),
  missionTitleVi: z.string().trim().min(1, 'Tiêu đề Sứ mệnh (VI) không được trống').max(120),
  missionTitleEn: z.string().trim().min(1, 'Tiêu đề Sứ mệnh (EN) không được trống').max(120),
  missionBodyVi: z.string().trim().min(1, 'Nội dung Sứ mệnh (VI) không được trống').max(1000),
  missionBodyEn: z.string().trim().min(1, 'Nội dung Sứ mệnh (EN) không được trống').max(1000),
  coreValues: z
    .array(AboutCoreValueItemSchema)
    .min(1, 'Cần ít nhất 1 giá trị cốt lõi')
    .max(6, 'Tối đa 6 giá trị cốt lõi'),
  futurePlans: z
    .array(AboutFutureItemSchema)
    .max(4, 'Tối đa 4 định hướng mở rộng'),
};

export const AboutPageContentSchema = z.object(AboutPageContentShape).strict();
export type AboutPageContent = z.infer<typeof AboutPageContentSchema>;

export const AboutPageSchema = z.object({
  id: z.string().default('default'),
  ...AboutPageContentShape,
  updatedById: z.string().nullable().optional(),
  updatedAt: z.string().nullable().optional(),
  pendingDraft: AboutPageContentSchema.nullable().optional(),
  draftStatus: PostDraftStatusSchema.nullable().optional(),
  draftScheduledAt: z.string().nullable().optional(),
  draftSubmittedAt: z.string().nullable().optional(),
  draftReviewExpiresAt: z.string().nullable().optional(),
  draftRejectionReason: z.string().nullable().optional(),
  draftAutoReturnedReason: z.string().nullable().optional(),
  draftUpdatedById: z.string().nullable().optional(),
  draftApprovedToApplyAt: z.string().nullable().optional(),
  draftUpdatedBy: z
    .object({
      id: z.string(),
      fullName: z.string(),
      slug: z.string(),
    })
    .nullable()
    .optional(),
});

export type AboutPage = z.infer<typeof AboutPageSchema>;

export const UpdateAboutPageRequestSchema = AboutPageContentSchema;
export type UpdateAboutPageRequest = z.infer<typeof UpdateAboutPageRequestSchema>;

export const SubmitAboutReviewRequestSchema = SubmitContentReviewRequestSchema;
export type SubmitAboutReviewRequest = z.infer<typeof SubmitAboutReviewRequestSchema>;

export const ReviewAboutRequestSchema = ReviewContentRequestSchema;
export type ReviewAboutRequest = z.infer<typeof ReviewAboutRequestSchema>;

export const DEFAULT_ABOUT_PAGE: AboutPage = {
  id: 'default',
  heroImageUrl: '/images/about-community.jpg',
  heroTitleVi: 'Về Công ty Hưng Phú',
  heroTitleEn: 'About Hung Phu',
  heroSubtitleVi:
    'Hệ sinh thái dịch vụ đồng bộ tại Khu đô thị Hưng Phú — phục vụ tiện nghi thiết yếu, ẩm thực và gắn kết đời sống cộng đồng mỗi ngày.',
  heroSubtitleEn:
    'An integrated commercial and hospitality ecosystem at Hung Phu Urban Area — bringing everyday dining, fresh groceries, and community spaces together.',
  storyTitleVi: 'Kiến tạo tiện ích gắn với nhịp sống cư dân',
  storyTitleEn: 'Everyday conveniences built around resident life',
  storyContentVi:
    'Công ty TNHH Đầu tư – Dịch vụ – Du lịch Hưng Phú hình thành và phát triển trực tiếp trong lòng Khu đô thị Hưng Phú (quy mô 11,25 ha, mặt tiền đường Nguyễn Thị Định, phường Phú Tân). Chúng tôi tập trung xây dựng tổ hợp dịch vụ phục vụ ngay ngưỡng cửa cho cư dân và khách ghé thăm.\n\nTừ ly cà phê sáng tại Lomora, thực phẩm tươi mới mỗi ngày ở Siêu thị EcoMax Hưng Phú, bữa ăn gia đình tại Gà rán Five Star đến không gian sự kiện tại Nhà hàng Tiệc cưới Eco Garden, mỗi điểm đến được chăm chút để mang lại trải nghiệm gần gũi, tiện lợi và ổn định suốt cả tuần.',
  storyContentEn:
    'Hung Phu Investment – Service – Tourism Co., Ltd. operates right inside Hung Phu Urban Area (11.25 hectares along Nguyen Thi Dinh Street, Phu Tan Ward). Our focus is building practical neighborhood services just steps away from daily resident routines.\n\nFrom morning coffee at Lomora Coffee and fresh groceries at EcoMax Supermarket to quick-service family meals at Five Star Chicken and celebration spaces at Eco Garden Wedding Banquet, every venue is run for comfort, consistency, and community warmth seven days a week.',
  storyImageUrl: '/images/hung-phu-building.jpg',
  stats: [
    {
      value: '11,25 ha',
      labelVi: 'Quy mô Khu đô thị Hưng Phú',
      labelEn: 'Hung Phu Urban Area scale',
    },
    {
      value: '4',
      labelVi: 'Đơn vị đang vận hành',
      labelEn: 'Operating service venues',
    },
    {
      value: '7 ngày',
      labelVi: 'Phục vụ mỗi tuần',
      labelEn: 'Days open weekly',
    },
    {
      value: 'Lữ hành',
      labelVi: 'Mảng du lịch sắp mở rộng',
      labelEn: 'Upcoming travel & tours',
    },
  ],
  visionTitleVi: 'Tầm nhìn',
  visionTitleEn: 'Vision',
  visionBodyVi:
    'Trở thành tổ hợp dịch vụ đô thị đáng tin cậy tại địa phương, nơi mọi nhu cầu ẩm thực, mua sắm, gặp gỡ và du lịch – lữ hành được kết nối gọn trong một hệ sinh thái thống nhất.',
  visionBodyEn:
    'To become a trusted neighborhood service hub where dining, daily retail, social gatherings, and travel experiences connect seamlessly in one ecosystem.',
  missionTitleVi: 'Sứ mệnh',
  missionTitleEn: 'Mission',
  missionBodyVi:
    'Vận hành các điểm đến dịch vụ sạch sẽ, thân thiện và đồng nhất chất lượng; đồng hành cùng đời sống văn minh, tiện nghi của cư dân Khu đô thị Hưng Phú với tinh thần Cuộc sống thăng hoa.',
  missionBodyEn:
    'To run welcoming, reliable service venues with steady quality every day, enriching the convenience and community spirit of Hung Phu Urban Area.',
  coreValues: [
    {
      titleVi: 'Gần gũi cư dân',
      titleEn: 'Resident-first convenience',
      descriptionVi:
        'Thiết kế không gian và khung giờ phục vụ xoay quanh thói quen sinh hoạt hằng ngày của từng gia đình trong khu đô thị.',
      descriptionEn:
        'Spaces and opening hours shaped around everyday household routines across the neighborhood.',
    },
    {
      titleVi: 'Dịch vụ đồng bộ',
      titleEn: 'Connected ecosystem',
      descriptionVi:
        'Liên kết bổ trợ giữa cà phê, siêu thị, ẩm thực và tiệc cưới giúp cư dân dễ dàng sử dụng trọn gói tại một điểm đến.',
      descriptionEn:
        'Coffee, groceries, dining, and celebration venues complement each other under one roof.',
    },
    {
      titleVi: 'Vận hành chỉn chu',
      titleEn: 'Consistent execution',
      descriptionVi:
        'Chú trọng nguồn hàng minh bạch, vệ sinh không gian và quy trình phục vụ ổn định suốt 7 ngày mỗi tuần.',
      descriptionEn:
        'Dependable sourcing, clean environments, and attentive service sustained seven days a week.',
    },
    {
      titleVi: 'Gắn kết cộng đồng',
      titleEn: 'Community warmth',
      descriptionVi:
        'Tạo lập những khoảng gặp gỡ thân thiện để hàng xóm, bạn bè và gia đình lưu giữ nhiều khoảnh khắc đáng nhớ.',
      descriptionEn:
        'Welcoming spaces where neighbors, friends, and families gather and share milestones.',
    },
  ],
  futurePlans: [
    {
      titleVi: 'Du lịch & Lữ hành',
      titleEn: 'Travel & Tours',
      descriptionVi:
        'Mảng dịch vụ sắp mở rộng: tư vấn hành trình, tour tham quan miệt vườn và kết nối trải nghiệm nghỉ dưỡng cho cư dân cùng du khách.',
      descriptionEn:
        'Upcoming expansion: curating regional tours, Mekong Delta itineraries, and convenient travel planning for residents and visitors.',
      statusLabelVi: 'Sắp mở rộng',
      statusLabelEn: 'Upcoming expansion',
      linkType: 'CONTACT',
    },
    {
      titleVi: 'Khách sạn đối tác liên kết',
      titleEn: 'Partner Hotel',
      descriptionVi:
        'Khách sạn thuộc đơn vị liên kết đã hoạt động ổn định với website riêng; hệ sinh thái Hưng Phú phối hợp hỗ trợ ẩm thực, cà phê và tiệc cho khách lưu trú.',
      descriptionEn:
        'An operating partner hotel managed by a separate company with its own website; Hung Phu venues coordinate coffee, dining, and event support for staying guests.',
      statusLabelVi: 'Đang hoạt động · Liên kết',
      statusLabelEn: 'Operating · Partner',
      linkType: 'HOTEL_SETTING',
    },
  ],
  updatedById: null,
  updatedAt: null,
  pendingDraft: null,
  draftStatus: null,
  draftScheduledAt: null,
  draftSubmittedAt: null,
  draftReviewExpiresAt: null,
  draftRejectionReason: null,
  draftAutoReturnedReason: null,
  draftUpdatedById: null,
  draftApprovedToApplyAt: null,
  draftUpdatedBy: null,
};

export const JobEmploymentTypeSchema = z.enum(['FULL_TIME', 'PART_TIME', 'INTERNSHIP']);
export type JobEmploymentType = z.infer<typeof JobEmploymentTypeSchema>;

export const JobApplicationStatusSchema = z.enum([
  'NEW',
  'REVIEWING',
  'INTERVIEW',
  'HIRED',
  'REJECTED',
]);
export type JobApplicationStatus = z.infer<typeof JobApplicationStatusSchema>;

export const JobPostingSchema = z.object({
  id: z.string().uuid(),
  slug: z.string().min(1),
  titleVi: z.string().min(1),
  titleEn: z.string().min(1),
  departmentVi: z.string().min(1),
  departmentEn: z.string().min(1),
  employmentType: JobEmploymentTypeSchema,
  locationVi: z.string().min(1),
  locationEn: z.string().min(1),
  salaryRangeVi: z.string().nullable().optional(),
  salaryRangeEn: z.string().nullable().optional(),
  quantity: z.number().int().min(1).max(99).default(1),
  deadline: z.coerce.date().nullable().optional(),
  summaryVi: z.string().min(1),
  summaryEn: z.string().min(1),
  descriptionVi: z.string().min(1),
  descriptionEn: z.string().min(1),
  requirementsVi: z.string().min(1),
  requirementsEn: z.string().min(1),
  benefitsVi: z.string().min(1),
  benefitsEn: z.string().min(1),
  thumbnailUrl: z.string().nullable().optional(),
  isActive: z.boolean().default(true),
  status: ContentWorkflowStatusSchema.default('PUBLISHED'),
  scheduledAt: z.coerce.date().nullable().optional(),
  rejectionReason: z.string().nullable().optional(),
  autoReturnedReason: z.string().nullable().optional(),
  submittedAt: z.coerce.date().nullable().optional(),
  reviewExpiresAt: z.coerce.date().nullable().optional(),
  publishedAt: z.coerce.date().nullable().optional(),
  createdById: z.string().uuid().nullable().optional(),
  updatedById: z.string().uuid().nullable().optional(),
  createdBy: z
    .object({
      id: z.string().uuid(),
      fullName: z.string(),
      slug: z.string(),
    })
    .nullable()
    .optional(),
  isPubliclyVisible: z.boolean().optional(),
  sortOrder: z.number().int().default(1),
  createdAt: z.coerce.date().optional(),
  updatedAt: z.coerce.date().optional(),
  _count: z
    .object({
      applications: z.number().int(),
    })
    .optional(),
});

export type JobPosting = z.infer<typeof JobPostingSchema>;

const CreateJobPostingObjectSchema = z.object({
  titleVi: z.string().trim().min(2, 'Tiêu đề tiếng Việt tối thiểu 2 ký tự').max(160),
  titleEn: z.string().trim().min(2, 'Tiêu đề tiếng Anh tối thiểu 2 ký tự').max(160),
  departmentVi: z.string().trim().min(2, 'Bộ phận (VI) tối thiểu 2 ký tự').max(120),
  departmentEn: z.string().trim().min(2, 'Bộ phận (EN) tối thiểu 2 ký tự').max(120),
  employmentType: JobEmploymentTypeSchema.default('FULL_TIME'),
  locationVi: z.string().trim().min(2, 'Địa điểm (VI) tối thiểu 2 ký tự').max(200),
  locationEn: z.string().trim().min(2, 'Địa điểm (EN) tối thiểu 2 ký tự').max(200),
  salaryRangeVi: OptionalShortText(120, 'Mức lương (VI)'),
  salaryRangeEn: OptionalShortText(120, 'Mức lương (EN)'),
  quantity: z.coerce.number().int().min(1, 'Số lượng tối thiểu 1').max(99, 'Tối đa 99').default(1),
  deadline: OptionalBannerDateSchema,
  summaryVi: z.string().trim().min(5, 'Tóm tắt (VI) tối thiểu 5 ký tự').max(500),
  summaryEn: z.string().trim().min(5, 'Tóm tắt (EN) tối thiểu 5 ký tự').max(500),
  descriptionVi: z.string().trim().min(10, 'Mô tả công việc (VI) tối thiểu 10 ký tự').max(5000),
  descriptionEn: z.string().trim().min(10, 'Mô tả công việc (EN) tối thiểu 10 ký tự').max(5000),
  requirementsVi: z.string().trim().min(10, 'Yêu cầu ứng viên (VI) tối thiểu 10 ký tự').max(5000),
  requirementsEn: z.string().trim().min(10, 'Yêu cầu ứng viên (EN) tối thiểu 10 ký tự').max(5000),
  benefitsVi: z.string().trim().min(10, 'Quyền lợi (VI) tối thiểu 10 ký tự').max(5000),
  benefitsEn: z.string().trim().min(10, 'Quyền lợi (EN) tối thiểu 10 ký tự').max(5000),
  thumbnailUrl: OptionalImageUrlSchema,
  isActive: z.boolean().default(true),
  status: z.enum(['DRAFT', 'PENDING_REVIEW', 'PUBLISHED']).default('DRAFT'),
  scheduledAt: OptionalBannerDateSchema,
  sortOrder: z.coerce.number().int().min(0).optional(),
});

export const CreateJobPostingRequestSchema = CreateJobPostingObjectSchema.strict();
export type CreateJobPostingRequest = z.infer<typeof CreateJobPostingRequestSchema>;

export const UpdateJobPostingRequestSchema = CreateJobPostingObjectSchema.partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Cần ít nhất một trường để cập nhật vị trí tuyển dụng',
  });
export type UpdateJobPostingRequest = z.infer<typeof UpdateJobPostingRequestSchema>;

export const CreateJobApplicationRequestSchema = z
  .object({
    jobId: z.string().uuid('Mã vị trí tuyển dụng không hợp lệ'),
    fullName: z.string().trim().min(2, 'Họ tên tối thiểu 2 ký tự').max(120),
    phone: z
      .string()
      .trim()
      .min(8, 'Số điện thoại tối thiểu 8 ký tự')
      .max(20, 'Số điện thoại tối đa 20 ký tự')
      .refine((val) => {
        const digits = val.replace(/\D/g, '');
        return PHONE_REGEX.test(val) && digits.length >= 9 && digits.length <= 15;
      }, 'Số điện thoại Việt Nam không hợp lệ'),
    email: z.string().trim().email('Email không hợp lệ').max(160),
    dateOfBirth: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Ngày sinh định dạng YYYY-MM-DD')
      .or(z.literal(''))
      .nullable()
      .optional(),
    coverNote: z.string().trim().max(2000).or(z.literal('')).nullable().optional(),
    cvFileUrl: z
      .string()
      .trim()
      .url('URL tệp CV không hợp lệ')
      .refine((val) => val.startsWith('https://'), 'Tệp CV phải sử dụng đường dẫn HTTPS')
      .or(z.literal(''))
      .nullable()
      .optional(),
    cvFileName: z.string().trim().max(200).or(z.literal('')).nullable().optional(),
    cvLinkUrl: z
      .string()
      .trim()
      .url('Đường dẫn CV không hợp lệ')
      .refine((val) => /^https?:\/\//i.test(val), 'Đường dẫn CV chỉ hỗ trợ http(s)://')
      .or(z.literal(''))
      .nullable()
      .optional(),
    consentAccepted: z.literal(true),
    turnstileToken: z.string().trim().min(1, 'Vui lòng hoàn tất xác thực chống bot'),
    website: z.string().max(0).optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    const hasFile = Boolean(data.cvFileUrl && data.cvFileUrl.trim().length > 0);
    const hasLink = Boolean(data.cvLinkUrl && data.cvLinkUrl.trim().length > 0);
    if (!hasFile && !hasLink) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Vui lòng tải lên tệp CV (PDF/DOC/DOCX) hoặc dán đường dẫn CV trực tuyến.',
        path: ['cvLinkUrl'],
      });
    }
  });

export type CreateJobApplicationRequest = z.infer<typeof CreateJobApplicationRequestSchema>;

export const UpdateJobApplicationRequestSchema = z
  .object({
    status: JobApplicationStatusSchema.optional(),
    adminNote: z.string().trim().max(2000).nullable().optional(),
  })
  .strict()
  .refine((data) => data.status !== undefined || data.adminNote !== undefined, {
    message: 'Cần chọn trạng thái hoặc nhập ghi chú tuyển dụng',
  });

export type UpdateJobApplicationRequest = z.infer<typeof UpdateJobApplicationRequestSchema>;

export const JobApplicationSchema = z.object({
  id: z.string().uuid(),
  jobId: z.string().uuid(),
  fullName: z.string().min(1),
  phone: z.string().min(1),
  email: z.string().min(1),
  dateOfBirth: z.string().nullable().optional(),
  coverNote: z.string().nullable().optional(),
  cvFileUrl: z.string().nullable().optional(),
  cvFileName: z.string().nullable().optional(),
  cvLinkUrl: z.string().nullable().optional(),
  consentAccepted: z.boolean(),
  status: JobApplicationStatusSchema,
  adminNote: z.string().nullable().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  job: z
    .object({
      id: z.string().uuid(),
      slug: z.string(),
      titleVi: z.string(),
      titleEn: z.string(),
      departmentVi: z.string(),
      departmentEn: z.string(),
    })
    .optional(),
});

export type JobApplication = z.infer<typeof JobApplicationSchema>;

export interface PaginatedJobApplicationsResponse {
  items: JobApplication[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
