-- CreateEnum
CREATE TYPE "MeetupStatus" AS ENUM ('proposed', 'accepted', 'declined');

-- AlterTable
ALTER TABLE "books" ADD COLUMN     "area_label" TEXT;

-- AlterTable
ALTER TABLE "transactions" ADD COLUMN     "meetup_at" TIMESTAMP(3),
ADD COLUMN     "meetup_latitude" DOUBLE PRECISION,
ADD COLUMN     "meetup_longitude" DOUBLE PRECISION,
ADD COLUMN     "meetup_note" TEXT,
ADD COLUMN     "meetup_place" TEXT,
ADD COLUMN     "meetup_proposed_by_id" TEXT,
ADD COLUMN     "meetup_status" "MeetupStatus",
ADD COLUMN     "meetup_updated_at" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "user_profiles" ADD COLUMN     "area_label" TEXT,
ADD COLUMN     "location_updated_at" TIMESTAMP(3);
