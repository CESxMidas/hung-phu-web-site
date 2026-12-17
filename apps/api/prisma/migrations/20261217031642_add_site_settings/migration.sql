-- CreateTable
CREATE TABLE "site_settings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "hotline" TEXT NOT NULL DEFAULT '0xxx xxx xxx',
    "zalo" TEXT NOT NULL DEFAULT '0xxx xxx xxx',
    "email" TEXT NOT NULL DEFAULT '',
    "address_vi" TEXT NOT NULL,
    "address_en" TEXT NOT NULL,
    "map_url" TEXT,
    "working_hours_vi" TEXT,
    "working_hours_en" TEXT,
    "facebook_url" TEXT,
    "hotel_website_url" TEXT,
    "updated_by_id" UUID,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "site_settings_pkey" PRIMARY KEY ("id")
);
