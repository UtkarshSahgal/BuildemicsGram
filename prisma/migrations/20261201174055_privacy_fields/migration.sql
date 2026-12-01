-- AlterTable
ALTER TABLE "Profile" ADD COLUMN     "contactEmail" TEXT,
ADD COLUMN     "hideGrade" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "hideLinks" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "showContactEmail" BOOLEAN NOT NULL DEFAULT false;
