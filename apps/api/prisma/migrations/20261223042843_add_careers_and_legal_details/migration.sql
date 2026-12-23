-- CreateEnum
CREATE TYPE "JobEmploymentType" AS ENUM ('FULL_TIME', 'PART_TIME', 'INTERNSHIP');

-- CreateEnum
CREATE TYPE "JobApplicationStatus" AS ENUM ('NEW', 'REVIEWING', 'INTERVIEW', 'HIRED', 'REJECTED');

-- CreateTable
CREATE TABLE "job_postings" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "title_vi" TEXT NOT NULL,
    "title_en" TEXT NOT NULL,
    "department_vi" TEXT NOT NULL,
    "department_en" TEXT NOT NULL,
    "employment_type" "JobEmploymentType" NOT NULL DEFAULT 'FULL_TIME',
    "location_vi" TEXT NOT NULL,
    "location_en" TEXT NOT NULL,
    "salary_range_vi" TEXT,
    "salary_range_en" TEXT,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "deadline" TIMESTAMP(3),
    "summary_vi" TEXT NOT NULL,
    "summary_en" TEXT NOT NULL,
    "description_vi" TEXT NOT NULL,
    "description_en" TEXT NOT NULL,
    "requirements_vi" TEXT NOT NULL,
    "requirements_en" TEXT NOT NULL,
    "benefits_vi" TEXT NOT NULL,
    "benefits_en" TEXT NOT NULL,
    "thumbnail_url" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" INTEGER NOT NULL DEFAULT 1,
    "deleted_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "job_postings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_applications" (
    "id" UUID NOT NULL,
    "job_id" UUID NOT NULL,
    "full_name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "date_of_birth" TIMESTAMP(3),
    "cover_note" TEXT,
    "cv_file_url" TEXT,
    "cv_file_name" TEXT,
    "cv_link_url" TEXT,
    "consent_accepted" BOOLEAN NOT NULL,
    "status" "JobApplicationStatus" NOT NULL DEFAULT 'NEW',
    "admin_note" TEXT,
    "ip_address" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "job_applications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "job_postings_slug_key" ON "job_postings"("slug");

-- CreateIndex
CREATE INDEX "job_postings_deleted_at_is_active_deadline_sort_order_idx" ON "job_postings"("deleted_at", "is_active", "deadline", "sort_order");

-- CreateIndex
CREATE INDEX "job_applications_job_id_status_created_at_idx" ON "job_applications"("job_id", "status", "created_at");

-- CreateIndex
CREATE INDEX "job_applications_status_created_at_idx" ON "job_applications"("status", "created_at");

-- AddForeignKey
ALTER TABLE "job_applications" ADD CONSTRAINT "job_applications_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "job_postings"("id") ON DELETE CASCADE ON UPDATE CASCADE;
