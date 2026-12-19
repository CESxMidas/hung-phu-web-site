import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';

const require = createRequire(import.meta.url);
const { PrismaClient } = require('../dist/generated/prisma/client.js') as typeof import('../src/generated/prisma/client');

const envPath = resolve(import.meta.dirname, '../.env');
if (existsSync(envPath)) {
  process.loadEnvFile(envPath);
}

const databaseUrl = process.env.DATABASE_URL;
const adminEmail = process.env.SEED_ADMIN_EMAIL;
const adminPassword = process.env.SEED_ADMIN_PASSWORD;

if (!databaseUrl) {
  throw new Error('DATABASE_URL is required for seeding');
}
if (!adminEmail || !adminPassword) {
  throw new Error('SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD are required for seeding');
}

const adapter = new PrismaPg({ connectionString: databaseUrl });
const prisma = new PrismaClient({ adapter });

const INITIAL_BRANDS = [
  {
    slug: 'lomora-coffee',
    nameVi: 'Cà phê Lomora',
    nameEn: 'Lomora Coffee',
    descriptionVi:
      'Không gian cà phê và thức uống dành cho cư dân và khách ghé thăm khu đô thị Hưng Phú.',
    descriptionEn: 'Coffee and beverage space for Hung Phu urban area residents and visitors.',
    phone: '0823 689 369',
    openingHoursVi: '08:00 – 22:00 hằng ngày',
    openingHoursEn: '08:00 – 22:00 daily',
    addressVi: 'Khu đô thị Hưng Phú, đường Nguyễn Thị Định, P. Phú Tân, Vĩnh Long',
    addressEn: 'Hung Phu Urban Area, Nguyen Thi Dinh St., Phu Tan Ward, Vinh Long',
    sortOrder: 1,
    isActive: true,
  },
  {
    slug: 'ecomax-hung-phu',
    nameVi: 'Siêu thị EcoMax Hưng Phú',
    nameEn: 'EcoMax Hung Phu Supermarket',
    descriptionVi:
      'Siêu thị tiện lợi cung cấp thực phẩm và nhu yếu phẩm hằng ngày cho cư dân Hưng Phú.',
    descriptionEn:
      'Convenient supermarket providing daily groceries and essentials for Hung Phu residents.',
    phone: '0332 242 484',
    openingHoursVi: '08:00 – 22:00 hằng ngày',
    openingHoursEn: '08:00 – 22:00 daily',
    addressVi: 'Tầng trệt Hưng Phú Mall, Khu đô thị Hưng Phú, đường Nguyễn Thị Định, P. Phú Tân, Vĩnh Long',
    addressEn:
      'Ground Floor, Hung Phu Mall, Hung Phu Urban Area, Nguyen Thi Dinh St., Phu Tan Ward, Vinh Long',
    sortOrder: 2,
    isActive: true,
  },
  {
    slug: 'five-star-chicken',
    nameVi: 'Gà rán Five Star',
    nameEn: 'Five Star Chicken',
    descriptionVi:
      'Điểm phục vụ gà rán và thức ăn nhanh quen thuộc trong hệ sinh thái Hưng Phú.',
    descriptionEn: 'Fried chicken and quick-service dining spot in the Hung Phu ecosystem.',
    phone: '0275 3818 080 / 0332 242 484',
    openingHoursVi: '08:00 – 22:00 hằng ngày',
    openingHoursEn: '08:00 – 22:00 daily',
    addressVi: 'Tầng trệt Hưng Phú Mall, Khu đô thị Hưng Phú, đường Nguyễn Thị Định, P. Phú Tân, Vĩnh Long',
    addressEn:
      'Ground Floor, Hung Phu Mall, Hung Phu Urban Area, Nguyen Thi Dinh St., Phu Tan Ward, Vinh Long',
    sortOrder: 3,
    isActive: true,
  },
  {
    slug: 'wedding-banquet',
    nameVi: 'Nhà hàng Tiệc cưới Eco Garden',
    nameEn: 'Eco Garden Wedding Banquet',
    descriptionVi: 'Đang cập nhật',
    descriptionEn: 'Updating',
    phone: null,
    openingHoursVi: null,
    openingHoursEn: null,
    addressVi: null,
    addressEn: null,
    sortOrder: 4,
    isActive: true,
  },
] as const;

async function main(): Promise<void> {
  for (const brand of INITIAL_BRANDS) {
    await prisma.brand.upsert({
      where: { slug: brand.slug },
      update: {
        nameVi: brand.nameVi,
        nameEn: brand.nameEn,
        descriptionVi: brand.descriptionVi,
        descriptionEn: brand.descriptionEn,
        phone: brand.phone,
        openingHoursVi: brand.openingHoursVi,
        openingHoursEn: brand.openingHoursEn,
        addressVi: brand.addressVi,
        addressEn: brand.addressEn,
        sortOrder: brand.sortOrder,
        isActive: brand.isActive,
        deletedAt: null,
      },
      create: brand,
    });
  }

  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      passwordHash,
      role: 'ADMIN',
      isActive: true,
      profileCompleted: true,
      permissions: [],
    },
    create: {
      slug: 'hung-phu-admin',
      email: adminEmail,
      passwordHash,
      fullName: 'Hung Phu Admin',
      role: 'ADMIN',
      permissions: [],
      profileCompleted: true,
      isActive: true,
    },
  });

  console.log(`Seeded ${INITIAL_BRANDS.length} brands and admin user (${adminEmail}).`);
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
