-- CreateEnum
CREATE TYPE "BannerDisplayMode" AS ENUM ('IMAGE_WITH_OVERLAY', 'IMAGE_ONLY');

-- CreateEnum
CREATE TYPE "BannerPlacement" AS ENUM ('HOME_HERO');

-- CreateEnum
CREATE TYPE "BannerTextAlign" AS ENUM ('LEFT', 'CENTER');

-- CreateTable
CREATE TABLE "banners" (
    "id" UUID NOT NULL,
    "placement" "BannerPlacement" NOT NULL DEFAULT 'HOME_HERO',
    "display_mode" "BannerDisplayMode" NOT NULL DEFAULT 'IMAGE_WITH_OVERLAY',
    "image_url_vi" TEXT NOT NULL,
    "image_url_en" TEXT,
    "mobile_image_url_vi" TEXT,
    "mobile_image_url_en" TEXT,
    "badge_vi" TEXT,
    "badge_en" TEXT,
    "title_vi" TEXT NOT NULL,
    "title_en" TEXT NOT NULL,
    "subtitle_vi" TEXT,
    "subtitle_en" TEXT,
    "cta_label_vi" TEXT,
    "cta_label_en" TEXT,
    "cta_href" TEXT,
    "secondary_cta_label_vi" TEXT,
    "secondary_cta_label_en" TEXT,
    "secondary_cta_href" TEXT,
    "open_in_new_tab" BOOLEAN NOT NULL DEFAULT false,
    "text_align" "BannerTextAlign" NOT NULL DEFAULT 'LEFT',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "start_at" TIMESTAMP(3),
    "end_at" TIMESTAMP(3),
    "sort_order" INTEGER NOT NULL DEFAULT 1,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "banners_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "banners_placement_deleted_at_is_active_start_at_end_at_sort_idx" ON "banners"("placement", "deleted_at", "is_active", "start_at", "end_at", "sort_order");
