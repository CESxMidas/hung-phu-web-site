-- CreateEnum
CREATE TYPE "ContentWorkflowStatus" AS ENUM ('DRAFT', 'PENDING_REVIEW', 'REJECTED', 'PUBLISHED');

-- DropIndex
DROP INDEX "banners_placement_deleted_at_is_active_start_at_end_at_sort_idx";

-- DropIndex
DROP INDEX "brands_is_active_scheduled_at_deleted_at_idx";

-- DropIndex
DROP INDEX "job_postings_deleted_at_is_active_deadline_sort_order_idx";

-- DropIndex
DROP INDEX "posts_deleted_at_status_published_at_idx";

-- AlterTable
ALTER TABLE "about_page" ADD COLUMN     "draft_approved_to_apply_at" TIMESTAMP(3),
ADD COLUMN     "draft_auto_returned_reason" TEXT,
ADD COLUMN     "draft_rejection_reason" TEXT,
ADD COLUMN     "draft_review_expires_at" TIMESTAMP(3),
ADD COLUMN     "draft_scheduled_at" TIMESTAMP(3),
ADD COLUMN     "draft_status" "PostDraftStatus",
ADD COLUMN     "draft_submitted_at" TIMESTAMP(3),
ADD COLUMN     "draft_updated_by_id" UUID,
ADD COLUMN     "pending_draft" JSONB;

-- AlterTable
ALTER TABLE "banners" ADD COLUMN     "auto_returned_reason" TEXT,
ADD COLUMN     "created_by_id" UUID,
ADD COLUMN     "published_at" TIMESTAMP(3),
ADD COLUMN     "rejection_reason" TEXT,
ADD COLUMN     "review_expires_at" TIMESTAMP(3),
ADD COLUMN     "status" "ContentWorkflowStatus" NOT NULL DEFAULT 'DRAFT',
ADD COLUMN     "submitted_at" TIMESTAMP(3),
ADD COLUMN     "updated_by_id" UUID;

-- AlterTable
ALTER TABLE "brands" ADD COLUMN     "auto_returned_reason" TEXT,
ADD COLUMN     "created_by_id" UUID,
ADD COLUMN     "published_at" TIMESTAMP(3),
ADD COLUMN     "rejection_reason" TEXT,
ADD COLUMN     "review_expires_at" TIMESTAMP(3),
ADD COLUMN     "status" "ContentWorkflowStatus" NOT NULL DEFAULT 'DRAFT',
ADD COLUMN     "submitted_at" TIMESTAMP(3),
ADD COLUMN     "updated_by_id" UUID;

-- AlterTable
ALTER TABLE "job_postings" ADD COLUMN     "auto_returned_reason" TEXT,
ADD COLUMN     "created_by_id" UUID,
ADD COLUMN     "published_at" TIMESTAMP(3),
ADD COLUMN     "rejection_reason" TEXT,
ADD COLUMN     "review_expires_at" TIMESTAMP(3),
ADD COLUMN     "scheduled_at" TIMESTAMP(3),
ADD COLUMN     "status" "ContentWorkflowStatus" NOT NULL DEFAULT 'DRAFT',
ADD COLUMN     "submitted_at" TIMESTAMP(3),
ADD COLUMN     "updated_by_id" UUID;

-- AlterTable
ALTER TABLE "post_drafts" ADD COLUMN     "auto_returned_reason" TEXT,
ADD COLUMN     "review_expires_at" TIMESTAMP(3),
ADD COLUMN     "scheduled_at" TIMESTAMP(3),
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "posts" ADD COLUMN     "auto_returned_reason" TEXT,
ADD COLUMN     "is_active" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "review_expires_at" TIMESTAMP(3),
ADD COLUMN     "submitted_at" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "banners_placement_status_is_active_deleted_at_start_at_end__idx" ON "banners"("placement", "status", "is_active", "deleted_at", "start_at", "end_at", "sort_order");

-- CreateIndex
CREATE INDEX "banners_status_review_expires_at_idx" ON "banners"("status", "review_expires_at");

-- CreateIndex
CREATE INDEX "brands_status_is_active_scheduled_at_deleted_at_idx" ON "brands"("status", "is_active", "scheduled_at", "deleted_at");

-- CreateIndex
CREATE INDEX "brands_status_review_expires_at_idx" ON "brands"("status", "review_expires_at");

-- CreateIndex
CREATE INDEX "job_postings_deleted_at_status_is_active_scheduled_at_deadl_idx" ON "job_postings"("deleted_at", "status", "is_active", "scheduled_at", "deadline", "sort_order");

-- CreateIndex
CREATE INDEX "job_postings_status_review_expires_at_idx" ON "job_postings"("status", "review_expires_at");

-- CreateIndex
CREATE INDEX "posts_deleted_at_status_is_active_published_at_idx" ON "posts"("deleted_at", "status", "is_active", "published_at");

-- CreateIndex
CREATE INDEX "posts_status_review_expires_at_idx" ON "posts"("status", "review_expires_at");

-- AddForeignKey
ALTER TABLE "brands" ADD CONSTRAINT "brands_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "brands" ADD CONSTRAINT "brands_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "about_page" ADD CONSTRAINT "about_page_draft_updated_by_id_fkey" FOREIGN KEY ("draft_updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "banners" ADD CONSTRAINT "banners_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "banners" ADD CONSTRAINT "banners_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_postings" ADD CONSTRAINT "job_postings_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "job_postings" ADD CONSTRAINT "job_postings_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Backfill existing rows safely so previously active content stays PUBLISHED and inactive becomes DRAFT
UPDATE "brands"
SET
  "status" = CASE WHEN "is_active" = true THEN 'PUBLISHED'::"ContentWorkflowStatus" ELSE 'DRAFT'::"ContentWorkflowStatus" END,
  "published_at" = CASE WHEN "is_active" = true THEN COALESCE("scheduled_at", "created_at") ELSE NULL END;

UPDATE "banners"
SET
  "status" = CASE WHEN "is_active" = true THEN 'PUBLISHED'::"ContentWorkflowStatus" ELSE 'DRAFT'::"ContentWorkflowStatus" END,
  "published_at" = CASE WHEN "is_active" = true THEN COALESCE("start_at", "created_at") ELSE NULL END;

UPDATE "job_postings"
SET
  "status" = CASE WHEN "is_active" = true THEN 'PUBLISHED'::"ContentWorkflowStatus" ELSE 'DRAFT'::"ContentWorkflowStatus" END,
  "published_at" = CASE WHEN "is_active" = true THEN "created_at" ELSE NULL END;
