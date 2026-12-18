-- CreateTable
CREATE TABLE "about_page" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "hero_image_url" TEXT NOT NULL,
    "hero_title_vi" TEXT NOT NULL,
    "hero_title_en" TEXT NOT NULL,
    "hero_subtitle_vi" TEXT NOT NULL,
    "hero_subtitle_en" TEXT NOT NULL,
    "story_title_vi" TEXT NOT NULL,
    "story_title_en" TEXT NOT NULL,
    "story_content_vi" TEXT NOT NULL,
    "story_content_en" TEXT NOT NULL,
    "story_image_url" TEXT NOT NULL,
    "stats" JSONB NOT NULL,
    "vision_title_vi" TEXT NOT NULL,
    "vision_title_en" TEXT NOT NULL,
    "vision_body_vi" TEXT NOT NULL,
    "vision_body_en" TEXT NOT NULL,
    "mission_title_vi" TEXT NOT NULL,
    "mission_title_en" TEXT NOT NULL,
    "mission_body_vi" TEXT NOT NULL,
    "mission_body_en" TEXT NOT NULL,
    "core_values" JSONB NOT NULL,
    "future_plans" JSONB NOT NULL,
    "updated_by_id" UUID,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "about_page_pkey" PRIMARY KEY ("id")
);
