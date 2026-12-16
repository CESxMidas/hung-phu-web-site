-- CreateEnum
CREATE TYPE "PostDraftStatus" AS ENUM ('DRAFT', 'PENDING_REVIEW', 'REJECTED');

-- DropIndex
DROP INDEX "posts_status_published_at_idx";

-- AlterTable
ALTER TABLE "posts" ADD COLUMN     "deleted_at" TIMESTAMP(3),
ADD COLUMN     "updated_by_id" UUID,
ADD COLUMN     "version" INTEGER NOT NULL DEFAULT 1;

-- CreateTable
CREATE TABLE "post_drafts" (
    "id" UUID NOT NULL,
    "post_id" UUID NOT NULL,
    "title_vi" TEXT NOT NULL,
    "title_en" TEXT NOT NULL,
    "excerpt_vi" TEXT,
    "excerpt_en" TEXT,
    "content_vi" TEXT NOT NULL,
    "content_en" TEXT NOT NULL,
    "thumbnail_url" TEXT,
    "brand_id" UUID,
    "status" "PostDraftStatus" NOT NULL DEFAULT 'DRAFT',
    "rejection_reason" TEXT,
    "base_version" INTEGER NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_by_id" UUID,
    "updated_by_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "post_drafts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "post_revisions" (
    "id" UUID NOT NULL,
    "post_id" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "actor_id" UUID,
    "action" TEXT NOT NULL,
    "snapshot" JSONB NOT NULL,
    "changed_fields" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "note" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "post_revisions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "post_drafts_post_id_key" ON "post_drafts"("post_id");

-- CreateIndex
CREATE INDEX "post_revisions_post_id_created_at_idx" ON "post_revisions"("post_id", "created_at");

-- CreateIndex
CREATE INDEX "posts_deleted_at_status_published_at_idx" ON "posts"("deleted_at", "status", "published_at");

-- AddForeignKey
ALTER TABLE "posts" ADD CONSTRAINT "posts_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "post_drafts" ADD CONSTRAINT "post_drafts_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "post_drafts" ADD CONSTRAINT "post_drafts_brand_id_fkey" FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "post_drafts" ADD CONSTRAINT "post_drafts_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "post_drafts" ADD CONSTRAINT "post_drafts_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "post_revisions" ADD CONSTRAINT "post_revisions_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "post_revisions" ADD CONSTRAINT "post_revisions_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Backfill initial revision for existing posts
INSERT INTO "post_revisions" (
    "id",
    "post_id",
    "version",
    "actor_id",
    "action",
    "snapshot",
    "changed_fields",
    "created_at"
)
SELECT
    gen_random_uuid(),
    p."id",
    1,
    p."author_id",
    'CREATE',
    jsonb_build_object(
        'slug', p."slug",
        'titleVi', p."title_vi",
        'titleEn', p."title_en",
        'excerptVi', p."excerpt_vi",
        'excerptEn', p."excerpt_en",
        'contentVi', p."content_vi",
        'contentEn', p."content_en",
        'thumbnailUrl', p."thumbnail_url",
        'brandId', p."brand_id",
        'status', p."status",
        'rejectionReason', p."rejection_reason",
        'publishedAt', p."published_at",
        'scheduledAt', p."scheduled_at",
        'version', p."version"
    ),
    ARRAY['titleVi', 'titleEn', 'excerptVi', 'excerptEn', 'contentVi', 'contentEn', 'thumbnailUrl', 'brandId']::TEXT[],
    p."created_at"
FROM "posts" p
WHERE NOT EXISTS (
    SELECT 1 FROM "post_revisions" r WHERE r."post_id" = p."id"
);
