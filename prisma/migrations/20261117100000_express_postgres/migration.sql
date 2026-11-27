-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "admins" (
    "id" UUID NOT NULL,
    "avatar" TEXT,
    "userName" TEXT,
    "lastName" TEXT,
    "firstName" TEXT,
    "password" TEXT,
    "role" UUID,
    "isSuperAdmin" BOOLEAN NOT NULL DEFAULT false,
    "sessionScope" TEXT NOT NULL DEFAULT 'NONE',
    "warehouseIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "email" TEXT,
    "phone" TEXT,
    "userSuspended" BOOLEAN NOT NULL DEFAULT false,
    "userStatus" TEXT NOT NULL DEFAULT 'ACTIVE',
    "hasPasswordValidated" BOOLEAN NOT NULL DEFAULT false,
    "deletedAt" TIMESTAMP(3),
    "deletedBy" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "admins_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "roles" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "status" BOOLEAN NOT NULL DEFAULT true,
    "createdBy" UUID,
    "updatedBy" UUID,
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "permissions" (
    "id" UUID NOT NULL,
    "role" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "isFull" BOOLEAN NOT NULL DEFAULT false,
    "isRead" BOOLEAN NOT NULL DEFAULT false,
    "isWrite" BOOLEAN NOT NULL DEFAULT false,
    "isEdit" BOOLEAN NOT NULL DEFAULT false,
    "isRemove" BOOLEAN NOT NULL DEFAULT false,
    "isExport" BOOLEAN NOT NULL DEFAULT false,
    "isApprove" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "permissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customers" (
    "id" UUID NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "cargoCode" TEXT NOT NULL,
    "countryCode" TEXT NOT NULL DEFAULT 'MN',
    "city" TEXT NOT NULL DEFAULT '',
    "addressLine" TEXT NOT NULL DEFAULT '',
    "preferredCurrency" TEXT NOT NULL DEFAULT 'USD',
    "notes" TEXT,
    "createdBy" UUID,
    "deletedAt" TIMESTAMP(3),
    "deletedBy" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "customers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "warehouses" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "countryCode" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "addressLine" TEXT NOT NULL DEFAULT '',
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Ulaanbaatar',
    "type" TEXT NOT NULL,
    "phone" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdBy" UUID,
    "deletedAt" TIMESTAMP(3),
    "deletedBy" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "warehouses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "routes" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "originWarehouse" UUID NOT NULL,
    "destinationWarehouse" UUID NOT NULL,
    "originCountry" TEXT NOT NULL,
    "destinationCountry" TEXT NOT NULL,
    "estimatedTransitDays" INTEGER,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdBy" UUID,
    "deletedAt" TIMESTAMP(3),
    "deletedBy" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "routes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tariffs" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "route" UUID NOT NULL,
    "serviceType" TEXT NOT NULL DEFAULT 'STANDARD',
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "pricePerKg" DOUBLE PRECISION NOT NULL,
    "volumetricDivisor" INTEGER NOT NULL DEFAULT 5000,
    "chargeableWeightBasis" TEXT NOT NULL DEFAULT 'GREATER_OF',
    "minimumCharge" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "extraFees" JSONB NOT NULL DEFAULT '[]',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdBy" UUID,
    "deletedAt" TIMESTAMP(3),
    "deletedBy" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tariffs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "packages" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "customer" UUID NOT NULL,
    "originWarehouse" UUID NOT NULL,
    "currentWarehouse" UUID NOT NULL,
    "destinationWarehouse" UUID NOT NULL,
    "shipment" UUID,
    "tariff" UUID,
    "status" TEXT NOT NULL DEFAULT 'RECEIVED_AT_ORIGIN',
    "description" TEXT,
    "trackingNumber" TEXT,
    "weightKg" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "lengthCm" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "widthCm" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "heightCm" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "volumetricWeightKg" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "chargeableWeightKg" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "pricePerKg" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "freightAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "feesTotal" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "extraFees" JSONB NOT NULL DEFAULT '[]',
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "createdBy" UUID,
    "deletedAt" TIMESTAMP(3),
    "deletedBy" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "packages_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipments" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "route" UUID NOT NULL,
    "originWarehouse" UUID NOT NULL,
    "destinationWarehouse" UUID NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "notes" TEXT,
    "packageIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "departureAt" TIMESTAMP(3),
    "arrivedAt" TIMESTAMP(3),
    "createdBy" UUID,
    "deletedAt" TIMESTAMP(3),
    "deletedBy" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shipments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "invoices" (
    "id" UUID NOT NULL,
    "number" TEXT NOT NULL,
    "customer" UUID NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'UNPAID',
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "lines" JSONB NOT NULL DEFAULT '[]',
    "packageIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "subtotal" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "feesTotal" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "total" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "amountPaid" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "outstanding" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "dueAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdBy" UUID,
    "deletedAt" TIMESTAMP(3),
    "deletedBy" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "invoices_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payments" (
    "id" UUID NOT NULL,
    "customer" UUID NOT NULL,
    "invoice" UUID NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "method" TEXT NOT NULL,
    "notes" TEXT,
    "recordedBy" UUID,
    "deletedAt" TIMESTAMP(3),
    "deletedBy" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notifications" (
    "id" UUID NOT NULL,
    "customer" UUID,
    "channel" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'SENT',
    "sentAt" TIMESTAMP(3),
    "createdBy" UUID,
    "deletedAt" TIMESTAMP(3),
    "deletedBy" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "settings" (
    "id" UUID NOT NULL,
    "companyName" TEXT NOT NULL DEFAULT 'Cargo',
    "phone" TEXT NOT NULL DEFAULT '',
    "email" TEXT NOT NULL DEFAULT '',
    "address" TEXT NOT NULL DEFAULT '',
    "defaultCurrency" TEXT NOT NULL DEFAULT 'USD',
    "defaultVolumetricDivisor" INTEGER NOT NULL DEFAULT 5000,
    "requirePaymentBeforeRelease" BOOLEAN NOT NULL DEFAULT false,
    "smsEnabled" BOOLEAN NOT NULL DEFAULT false,
    "pushEnabled" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "images" (
    "id" UUID NOT NULL,
    "name" TEXT,
    "url" TEXT,
    "key" TEXT,
    "blurHash" TEXT,
    "height" INTEGER NOT NULL DEFAULT 0,
    "width" INTEGER NOT NULL DEFAULT 0,
    "size" INTEGER NOT NULL DEFAULT 0,
    "mime" TEXT,
    "deletedAt" TIMESTAMP(3),
    "deletedBy" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "images_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "last_codes" (
    "id" UUID NOT NULL,
    "type" TEXT NOT NULL,
    "lastCode" TEXT,
    "sequence" INTEGER NOT NULL DEFAULT 100,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "last_codes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "admins_email_idx" ON "admins"("email");

-- CreateIndex
CREATE INDEX "permissions_role_idx" ON "permissions"("role");

-- CreateIndex
CREATE INDEX "customers_email_idx" ON "customers"("email");

-- CreateIndex
CREATE INDEX "customers_cargoCode_idx" ON "customers"("cargoCode");

-- CreateIndex
CREATE INDEX "warehouses_code_idx" ON "warehouses"("code");

-- CreateIndex
CREATE INDEX "routes_code_idx" ON "routes"("code");

-- CreateIndex
CREATE INDEX "tariffs_code_idx" ON "tariffs"("code");

-- CreateIndex
CREATE INDEX "tariffs_route_idx" ON "tariffs"("route");

-- CreateIndex
CREATE INDEX "packages_code_idx" ON "packages"("code");

-- CreateIndex
CREATE INDEX "packages_customer_idx" ON "packages"("customer");

-- CreateIndex
CREATE INDEX "packages_status_idx" ON "packages"("status");

-- CreateIndex
CREATE INDEX "shipments_code_idx" ON "shipments"("code");

-- CreateIndex
CREATE INDEX "shipments_status_idx" ON "shipments"("status");

-- CreateIndex
CREATE INDEX "invoices_number_idx" ON "invoices"("number");

-- CreateIndex
CREATE INDEX "invoices_customer_status_idx" ON "invoices"("customer", "status");

-- CreateIndex
CREATE INDEX "payments_invoice_idx" ON "payments"("invoice");

-- CreateIndex
CREATE INDEX "payments_customer_idx" ON "payments"("customer");

-- CreateIndex
CREATE INDEX "notifications_customer_idx" ON "notifications"("customer");

-- CreateIndex
CREATE UNIQUE INDEX "last_codes_type_key" ON "last_codes"("type");


-- Soft-deleted rows may reuse a code or email. Uniqueness applies only to live rows.
CREATE UNIQUE INDEX "admins_email_active_key" ON "admins" ("email") WHERE "deletedAt" IS NULL AND "email" IS NOT NULL;
CREATE UNIQUE INDEX "customers_email_active_key" ON "customers" ("email") WHERE "deletedAt" IS NULL;
CREATE UNIQUE INDEX "customers_cargo_code_active_key" ON "customers" ("cargoCode") WHERE "deletedAt" IS NULL;
CREATE UNIQUE INDEX "warehouses_code_active_key" ON "warehouses" ("code") WHERE "deletedAt" IS NULL;
CREATE UNIQUE INDEX "routes_code_active_key" ON "routes" ("code") WHERE "deletedAt" IS NULL;
CREATE UNIQUE INDEX "tariffs_code_active_key" ON "tariffs" ("code") WHERE "deletedAt" IS NULL;
CREATE UNIQUE INDEX "packages_code_active_key" ON "packages" ("code") WHERE "deletedAt" IS NULL;
CREATE UNIQUE INDEX "shipments_code_active_key" ON "shipments" ("code") WHERE "deletedAt" IS NULL;
CREATE UNIQUE INDEX "invoices_number_active_key" ON "invoices" ("number") WHERE "deletedAt" IS NULL;
