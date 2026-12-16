-- AlterTable
ALTER TABLE "brands" ADD COLUMN     "gallery_urls" TEXT[] DEFAULT ARRAY[]::TEXT[];
