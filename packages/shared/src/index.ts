import { z } from 'zod';

export const LocaleSchema = z.enum(['vi', 'en']);
export type Locale = z.infer<typeof LocaleSchema>;

export interface NavItem {
  key: string;
  href: string;
  label: string;
}

export const BrandSlugSchema = z.enum([
  'lomora-coffee',
  'ecomax-hung-phu',
  'five-star-chicken',
  'wedding-banquet',
  'travel',
  'hotel',
]);

export type BrandSlug = z.infer<typeof BrandSlugSchema>;

export const BrandSchema = z.object({
  id: z.string().uuid(),
  slug: BrandSlugSchema,
  nameVi: z.string().min(1),
  nameEn: z.string().min(1),
  descriptionVi: z.string(),
  descriptionEn: z.string(),
  externalUrl: z.string().url().nullable().optional(),
});

export type Brand = z.infer<typeof BrandSchema>;

export const ContactRequestSchema = z.object({
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(8).max(20),
  email: z.string().trim().email().optional().or(z.literal('')),
  subject: z.string().trim().min(2).max(160),
  message: z.string().trim().min(10).max(2000),
  consentAccepted: z.literal(true),
  // Trường honeypot ẩn chống spam (AGENTS.md mục 7)
  website: z.string().max(0).optional(),
});

export type ContactRequest = z.infer<typeof ContactRequestSchema>;

// Giá trị tạm cho các mục chưa chốt (AGENTS.md mục 9)
export const SITE_PLACEHOLDER_CONFIG = {
  companyNameVi: 'Công ty TNHH Đầu tư – Dịch vụ – Du lịch Hưng Phú',
  companyNameEn: 'Hung Phu Investment – Service – Tourism Co., Ltd',
  sloganVi: 'Cuộc sống thăng hoa',
  hotline: '0xxx xxx xxx',
  zalo: '0xxx xxx xxx',
  email: 'contact@hungphu-placeholder.vn',
  domain: 'https://hungphu-placeholder.vn',
} as const;
