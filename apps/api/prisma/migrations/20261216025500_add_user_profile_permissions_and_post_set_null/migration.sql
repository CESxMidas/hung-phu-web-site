-- DropForeignKey
ALTER TABLE "posts" DROP CONSTRAINT "posts_author_id_fkey";

-- AlterTable
ALTER TABLE "posts" ALTER COLUMN "author_id" DROP NOT NULL;

-- AlterTable
ALTER TABLE "users"
ADD COLUMN "avatar_url" TEXT,
ADD COLUMN "date_of_birth" TIMESTAMP(3),
ADD COLUMN "permissions" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN "phone" TEXT,
ADD COLUMN "profile_completed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "slug" TEXT,
ALTER COLUMN "password_hash" DROP NOT NULL;

-- Backfill slug and profile_completed for existing accounts
UPDATE "users"
SET
  "slug" = 'user-' || left("id"::text, 8),
  "profile_completed" = CASE WHEN "role" = 'ADMIN' THEN true ELSE false END
WHERE "slug" IS NULL;

ALTER TABLE "users" ALTER COLUMN "slug" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "users_slug_key" ON "users"("slug");

-- AddForeignKey
ALTER TABLE "posts" ADD CONSTRAINT "posts_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
