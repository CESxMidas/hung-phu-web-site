-- AlterTable
ALTER TABLE "brands" ADD COLUMN     "address_en" TEXT,
ADD COLUMN     "address_vi" TEXT,
ADD COLUMN     "opening_hours_en" TEXT,
ADD COLUMN     "opening_hours_vi" TEXT,
ADD COLUMN     "phone" TEXT;

-- AlterTable
ALTER TABLE "site_settings" ADD COLUMN     "business_license_en" TEXT,
ADD COLUMN     "business_license_vi" TEXT,
ADD COLUMN     "registered_address_en" TEXT,
ADD COLUMN     "registered_address_vi" TEXT,
ADD COLUMN     "tax_code" TEXT DEFAULT '1301037083';

-- Backfill safe per-brand contact, opening hours and address defaults when unset
UPDATE "brands"
SET
  "phone" = '0823 689 369',
  "opening_hours_vi" = COALESCE("opening_hours_vi", '08:00 – 22:00 hằng ngày'),
  "opening_hours_en" = COALESCE("opening_hours_en", '08:00 – 22:00 daily'),
  "address_vi" = COALESCE("address_vi", 'Khu đô thị Hưng Phú, đường Nguyễn Thị Định, P. Phú Tân, Vĩnh Long'),
  "address_en" = COALESCE("address_en", 'Hung Phu Urban Area, Nguyen Thi Dinh St., Phu Tan Ward, Vinh Long')
WHERE "slug" = 'lomora-coffee' AND "phone" IS NULL;

UPDATE "brands"
SET
  "phone" = '0332 242 484',
  "opening_hours_vi" = COALESCE("opening_hours_vi", '08:00 – 22:00 hằng ngày'),
  "opening_hours_en" = COALESCE("opening_hours_en", '08:00 – 22:00 daily'),
  "address_vi" = COALESCE("address_vi", 'Tầng trệt Hưng Phú Mall, Khu đô thị Hưng Phú, đường Nguyễn Thị Định, P. Phú Tân, Vĩnh Long'),
  "address_en" = COALESCE("address_en", 'Ground Floor, Hung Phu Mall, Hung Phu Urban Area, Nguyen Thi Dinh St., Phu Tan Ward, Vinh Long')
WHERE "slug" = 'ecomax-hung-phu' AND "phone" IS NULL;

UPDATE "brands"
SET
  "phone" = '0275 3818 080 / 0332 242 484',
  "opening_hours_vi" = COALESCE("opening_hours_vi", '08:00 – 22:00 hằng ngày'),
  "opening_hours_en" = COALESCE("opening_hours_en", '08:00 – 22:00 daily'),
  "address_vi" = COALESCE("address_vi", 'Tầng trệt Hưng Phú Mall, Khu đô thị Hưng Phú, đường Nguyễn Thị Định, P. Phú Tân, Vĩnh Long'),
  "address_en" = COALESCE("address_en", 'Ground Floor, Hung Phu Mall, Hung Phu Urban Area, Nguyen Thi Dinh St., Phu Tan Ward, Vinh Long')
WHERE "slug" = 'five-star-chicken' AND "phone" IS NULL;

UPDATE "brands"
SET
  "name_vi" = 'Nhà hàng Tiệc cưới Eco Garden',
  "name_en" = 'Eco Garden Wedding Banquet'
WHERE "slug" = 'wedding-banquet'
  AND ("name_vi" = 'Tiệc cưới Hưng Phú' OR "name_en" = 'Hung Phu Wedding Banquet');

-- Backfill safe legal registration defaults and office hours for singleton site_settings
UPDATE "site_settings"
SET
  "tax_code" = COALESCE("tax_code", '1301037083'),
  "business_license_vi" = COALESCE("business_license_vi", 'Giấy CNĐKDN số 1301037083, cấp ngày 05/09/2017'),
  "business_license_en" = COALESCE("business_license_en", 'Business Registration No. 1301037083, issued 05/09/2017'),
  "working_hours_vi" = CASE
    WHEN "working_hours_vi" = '08:00 – 17:30 (Thứ 2 – Thứ 7)' THEN '08:00 – 17:00 (Thứ 2 – Thứ 7)'
    ELSE "working_hours_vi"
  END,
  "working_hours_en" = CASE
    WHEN "working_hours_en" = '08:00 – 17:30 (Mon – Sat)' THEN '08:00 – 17:00 (Mon – Sat)'
    ELSE "working_hours_en"
  END
WHERE "id" = 'default';
