-- AlterEnum
ALTER TYPE "PostStatus" ADD VALUE 'REJECTED';

-- AlterTable
ALTER TABLE "brands" ADD COLUMN     "deleted_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "posts" ADD COLUMN     "rejection_reason" TEXT;

-- CreateIndex
CREATE INDEX "brands_is_active_scheduled_at_deleted_at_idx" ON "brands"("is_active", "scheduled_at", "deleted_at");
