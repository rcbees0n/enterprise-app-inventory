-- CreateEnum
CREATE TYPE "RenewalPlan" AS ENUM ('RENEW', 'AUTO_RENEW', 'RE_EVALUATE', 'RENEGOTIATE', 'TERMINATE', 'NOT_APPLICABLE');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "LicenseType" ADD VALUE 'MONTH_TO_MONTH';
ALTER TYPE "LicenseType" ADD VALUE 'ONE_TIME';

-- AlterTable
ALTER TABLE "Application" ADD COLUMN     "location" TEXT;

-- AlterTable
ALTER TABLE "Contract" ADD COLUMN     "notificationDate" TIMESTAMP(3),
ADD COLUMN     "notifyContacts" TEXT,
ADD COLUMN     "paymentMethod" TEXT,
ADD COLUMN     "quantity" INTEGER,
ADD COLUMN     "renewalPlan" "RenewalPlan",
ADD COLUMN     "termMonths" INTEGER,
ADD COLUMN     "unitCost" DECIMAL(14,2);
