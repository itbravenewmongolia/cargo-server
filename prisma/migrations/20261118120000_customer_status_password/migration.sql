ALTER TABLE "customers" ADD COLUMN "password" TEXT;
ALTER TABLE "customers" ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT true;
