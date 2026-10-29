-- CreateEnum
CREATE TYPE "AuthorStatus" AS ENUM ('pending', 'approved', 'rejected', 'unpublished');

-- CreateEnum
CREATE TYPE "WorkType" AS ENUM ('book', 'article', 'poem', 'story', 'other');

-- CreateEnum
CREATE TYPE "MessageDeliveryStatus" AS ENUM ('sent', 'failed');

-- AlterTable
ALTER TABLE "user_profiles" ADD COLUMN     "is_admin" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "authors" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "bio" TEXT,
    "photo" TEXT,
    "area" TEXT,
    "languages" TEXT[],
    "genres" TEXT[],
    "links" JSONB,
    "status" "AuthorStatus" NOT NULL DEFAULT 'pending',
    "rejection_reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "authors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "works" (
    "id" TEXT NOT NULL,
    "author_id" TEXT NOT NULL,
    "type" "WorkType" NOT NULL,
    "title" TEXT NOT NULL,
    "cover" TEXT,
    "description" TEXT,
    "year" INTEGER,
    "external_url" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "works_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "author_messages" (
    "id" TEXT NOT NULL,
    "author_id" TEXT NOT NULL,
    "from_user_id" TEXT NOT NULL,
    "work_id" TEXT,
    "message" TEXT NOT NULL,
    "delivery_status" "MessageDeliveryStatus" NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "author_messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "authors_user_id_key" ON "authors"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "authors_slug_key" ON "authors"("slug");

-- CreateIndex
CREATE INDEX "authors_status_idx" ON "authors"("status");

-- CreateIndex
CREATE INDEX "works_author_id_idx" ON "works"("author_id");

-- CreateIndex
CREATE INDEX "author_messages_author_id_idx" ON "author_messages"("author_id");

-- CreateIndex
CREATE INDEX "author_messages_from_user_id_idx" ON "author_messages"("from_user_id");

-- AddForeignKey
ALTER TABLE "authors" ADD CONSTRAINT "authors_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "works" ADD CONSTRAINT "works_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "authors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "author_messages" ADD CONSTRAINT "author_messages_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "authors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "author_messages" ADD CONSTRAINT "author_messages_from_user_id_fkey" FOREIGN KEY ("from_user_id") REFERENCES "user_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "author_messages" ADD CONSTRAINT "author_messages_work_id_fkey" FOREIGN KEY ("work_id") REFERENCES "works"("id") ON DELETE SET NULL ON UPDATE CASCADE;

