-- Additive-only migration for Day-wise Stay Plan & reusable master data.
-- Does not drop, truncate, or modify any existing tables or data.

CREATE TABLE IF NOT EXISTS "MasterDestination" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "stateName" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MasterDestination_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "MasterProperty" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "destinationName" TEXT NOT NULL DEFAULT '',
    "defaultRoomType" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MasterProperty_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "MasterRoomType" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MasterRoomType_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "QuotationStayDay" (
    "id" TEXT NOT NULL,
    "quotationId" TEXT NOT NULL,
    "dayNumber" INTEGER NOT NULL,
    "stayDate" DATE NOT NULL,
    "destination" TEXT NOT NULL,
    "propertyName" TEXT NOT NULL,
    "roomType" TEXT NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "QuotationStayDay_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "MasterDestination_name_key" ON "MasterDestination"("name");
CREATE INDEX IF NOT EXISTS "MasterDestination_isActive_name_idx" ON "MasterDestination"("isActive", "name");

CREATE UNIQUE INDEX IF NOT EXISTS "MasterProperty_name_destinationName_key" ON "MasterProperty"("name", "destinationName");
CREATE INDEX IF NOT EXISTS "MasterProperty_isActive_destinationName_idx" ON "MasterProperty"("isActive", "destinationName");

CREATE UNIQUE INDEX IF NOT EXISTS "MasterRoomType_name_key" ON "MasterRoomType"("name");
CREATE INDEX IF NOT EXISTS "MasterRoomType_isActive_name_idx" ON "MasterRoomType"("isActive", "name");

CREATE INDEX IF NOT EXISTS "QuotationStayDay_quotationId_stayDate_idx" ON "QuotationStayDay"("quotationId", "stayDate");

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'QuotationStayDay_quotationId_fkey'
    ) THEN
        ALTER TABLE "QuotationStayDay"
        ADD CONSTRAINT "QuotationStayDay_quotationId_fkey"
        FOREIGN KEY ("quotationId") REFERENCES "Quotation"("id")
        ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
