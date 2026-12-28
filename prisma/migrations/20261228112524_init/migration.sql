-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('SUPER_ADMIN', 'MANAGER', 'SALES_EXECUTIVE');

-- CreateEnum
CREATE TYPE "QuotationStatus" AS ENUM ('DRAFT', 'SHARED', 'UNDER_DISCUSSION', 'REVISED', 'ACCEPTED', 'BOOKING_CONFIRMED', 'LOST', 'EXPIRED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "OccupancyType" AS ENUM ('SINGLE', 'DOUBLE', 'TRIPLE', 'MIXED');

-- CreateEnum
CREATE TYPE "MealPlan" AS ENUM ('EP', 'CP', 'MAP', 'AP');

-- CreateEnum
CREATE TYPE "DiscountType" AS ENUM ('NONE', 'FIXED', 'PERCENTAGE');

-- CreateEnum
CREATE TYPE "ApprovalStatus" AS ENUM ('NOT_REQUIRED', 'PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "ShareStatus" AS ENUM ('OPENED', 'CONFIRMED_SHARED');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "passwordHash" TEXT NOT NULL,
    "role" "UserRole" NOT NULL DEFAULT 'SALES_EXECUTIVE',
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "maxDiscountPercent" DECIMAL(5,2) NOT NULL DEFAULT 5.00,
    "maxRateOverridePercent" DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    "lastLoginAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Guest" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "countryCode" TEXT NOT NULL DEFAULT '+91',
    "whatsappNumber" TEXT NOT NULL,
    "phoneE164" TEXT NOT NULL,
    "email" TEXT,
    "notes" TEXT,
    "assignedExecutiveId" TEXT,
    "lastEnquiryAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Guest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AccommodationCategory" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "ratePerNight" DECIMAL(12,2) NOT NULL,
    "extraBedRate" DECIMAL(12,2) NOT NULL DEFAULT 1200.00,
    "mealPlanEpDelta" DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    "mealPlanCpDelta" DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    "mealPlanMapDelta" DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    "mealPlanApDelta" DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    "defaultRoomType" TEXT NOT NULL DEFAULT 'AC',
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AccommodationCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VehicleCategory" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "capacity" INTEGER NOT NULL,
    "dailyRate" DECIMAL(12,2) NOT NULL,
    "defaultVehicleType" TEXT NOT NULL DEFAULT 'AC',
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VehicleCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RegionalSurchargeRule" (
    "id" TEXT NOT NULL,
    "stateName" TEXT NOT NULL,
    "surchargePercent" DECIMAL(5,2) NOT NULL DEFAULT 20.00,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RegionalSurchargeRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BlackoutRule" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "startDate" DATE,
    "endDate" DATE,
    "startMonth" INTEGER,
    "startDay" INTEGER,
    "endMonth" INTEGER,
    "endDay" INTEGER,
    "isRecurringAnnual" BOOLEAN NOT NULL DEFAULT false,
    "applicableState" TEXT,
    "applicableDestination" TEXT,
    "markupPercent" DECIMAL(5,2) NOT NULL DEFAULT 35.00,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BlackoutRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DestinationRule" (
    "id" TEXT NOT NULL,
    "destinationName" TEXT NOT NULL,
    "stateName" TEXT NOT NULL,
    "requiresManualCosting" BOOLEAN NOT NULL DEFAULT false,
    "suggestedPermits" TEXT,
    "notes" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DestinationRule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PricingSettings" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "companyName" TEXT NOT NULL DEFAULT 'Ocean6 Holidays',
    "logoPath" TEXT NOT NULL DEFAULT '/ocean6-logo.png',
    "regularMarkupPercent" DECIMAL(5,2) NOT NULL DEFAULT 25.00,
    "blackoutMarkupPercent" DECIMAL(5,2) NOT NULL DEFAULT 35.00,
    "gstPercent" DECIMAL(5,2) NOT NULL DEFAULT 5.00,
    "cardChargePercent" DECIMAL(5,2) NOT NULL DEFAULT 3.00,
    "maxDiscountPercent" DECIMAL(5,2) NOT NULL DEFAULT 15.00,
    "defaultValidityHours" INTEGER NOT NULL DEFAULT 48,
    "quoteIdPrefix" TEXT NOT NULL DEFAULT 'O6H',
    "contactNumbers" TEXT NOT NULL DEFAULT '+91 98743 61951 / +91 98742 84569',
    "termsUrl" TEXT NOT NULL DEFAULT 'https://www.ocean6holidays.com/faqs',
    "defaultInclusions" JSONB NOT NULL,
    "defaultExclusions" JSONB NOT NULL,
    "defaultNotes" JSONB NOT NULL,
    "dataRetentionDays" INTEGER NOT NULL DEFAULT 1095,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PricingSettings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuoteSequence" (
    "year" INTEGER NOT NULL,
    "lastNumber" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "QuoteSequence_pkey" PRIMARY KEY ("year")
);

-- CreateTable
CREATE TABLE "Quotation" (
    "id" TEXT NOT NULL,
    "quoteId" TEXT NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "rootQuoteId" TEXT,
    "parentQuotationId" TEXT,
    "duplicatedFromQuoteId" TEXT,
    "guestId" TEXT NOT NULL,
    "guestName" TEXT NOT NULL,
    "countryCode" TEXT NOT NULL DEFAULT '+91',
    "whatsappNumber" TEXT NOT NULL,
    "phoneE164" TEXT NOT NULL,
    "guestEmail" TEXT,
    "adults" INTEGER NOT NULL,
    "children" INTEGER NOT NULL DEFAULT 0,
    "childAges" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "totalPax" INTEGER NOT NULL,
    "destinations" TEXT[],
    "primaryDestination" TEXT NOT NULL,
    "states" TEXT[],
    "primaryState" TEXT NOT NULL,
    "isMultiState" BOOLEAN NOT NULL DEFAULT false,
    "isSpecialDestination" BOOLEAN NOT NULL DEFAULT false,
    "pickupPoint" TEXT NOT NULL,
    "dropPoint" TEXT NOT NULL,
    "samePickupDrop" BOOLEAN NOT NULL DEFAULT true,
    "checkInDate" DATE NOT NULL,
    "checkOutDate" DATE NOT NULL,
    "nights" INTEGER NOT NULL,
    "days" INTEGER NOT NULL,
    "roomCount" INTEGER NOT NULL,
    "occupancyType" "OccupancyType" NOT NULL DEFAULT 'DOUBLE',
    "singleRooms" INTEGER NOT NULL DEFAULT 0,
    "doubleRooms" INTEGER NOT NULL DEFAULT 1,
    "tripleRooms" INTEGER NOT NULL DEFAULT 0,
    "accommodationCategoryCode" TEXT NOT NULL,
    "accommodationCategoryName" TEXT NOT NULL,
    "mealPlan" "MealPlan" NOT NULL DEFAULT 'CP',
    "roomType" TEXT NOT NULL DEFAULT 'AC',
    "extraBeds" INTEGER NOT NULL DEFAULT 0,
    "vehicleCategoryCode" TEXT NOT NULL,
    "vehicleCategoryName" TEXT NOT NULL,
    "vehicleCount" INTEGER NOT NULL DEFAULT 1,
    "vehicleType" TEXT NOT NULL DEFAULT 'AC',
    "transportInclusions" JSONB NOT NULL,
    "additionalCosts" JSONB NOT NULL DEFAULT '[]',
    "pricingSnapshot" JSONB NOT NULL,
    "costingSnapshot" JSONB NOT NULL,
    "accommodationCost" DECIMAL(14,2) NOT NULL,
    "extraBedCost" DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    "mealPlanCost" DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    "baseVehicleDailyRate" DECIMAL(14,2) NOT NULL,
    "adjustedVehicleDailyRate" DECIMAL(14,2) NOT NULL,
    "regionalSurchargePercent" DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    "regionalSurchargeAmount" DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    "transportCost" DECIMAL(14,2) NOT NULL,
    "additionalCostTotal" DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    "internalCost" DECIMAL(14,2) NOT NULL,
    "isBlackoutApplied" BOOLEAN NOT NULL DEFAULT false,
    "isRegionalSurchargeApplied" BOOLEAN NOT NULL DEFAULT false,
    "blackoutRuleNames" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "appliedMarkupPercent" DECIMAL(5,2) NOT NULL,
    "markupAmount" DECIMAL(14,2) NOT NULL,
    "grossQuotation" DECIMAL(14,2) NOT NULL,
    "discountType" "DiscountType" NOT NULL DEFAULT 'NONE',
    "discountValue" DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    "discountAmount" DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    "discountApprovalStatus" "ApprovalStatus" NOT NULL DEFAULT 'NOT_REQUIRED',
    "discountApprovedById" TEXT,
    "netQuotation" DECIMAL(14,2) NOT NULL,
    "gstPercent" DECIMAL(5,2) NOT NULL DEFAULT 5.00,
    "gstAmount" DECIMAL(14,2) NOT NULL,
    "finalPayable" DECIMAL(14,2) NOT NULL,
    "perPersonCost" DECIMAL(14,2) NOT NULL,
    "perPersonWithGst" DECIMAL(14,2) NOT NULL,
    "grossProfit" DECIMAL(14,2) NOT NULL,
    "grossProfitMargin" DECIMAL(6,2) NOT NULL,
    "actualMarkupPercent" DECIMAL(6,2) NOT NULL,
    "rateOverrideDetails" JSONB,
    "rateOverrideApprovalStatus" "ApprovalStatus" NOT NULL DEFAULT 'NOT_REQUIRED',
    "rateOverrideApprovedById" TEXT,
    "status" "QuotationStatus" NOT NULL DEFAULT 'DRAFT',
    "isArchived" BOOLEAN NOT NULL DEFAULT false,
    "validityHours" INTEGER NOT NULL DEFAULT 48,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "specialRemarks" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Quotation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuotationShareLog" (
    "id" TEXT NOT NULL,
    "quotationId" TEXT NOT NULL,
    "channel" TEXT NOT NULL DEFAULT 'WHATSAPP',
    "phoneE164" TEXT NOT NULL,
    "generatedUrl" TEXT NOT NULL,
    "messagePreview" TEXT NOT NULL,
    "status" "ShareStatus" NOT NULL DEFAULT 'OPENED',
    "sharedById" TEXT NOT NULL,
    "confirmedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QuotationShareLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "actorId" TEXT,
    "actorEmail" TEXT NOT NULL,
    "actorRole" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "summary" TEXT NOT NULL,
    "beforeJson" JSONB,
    "afterJson" JSONB,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ActivityLog" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "action" TEXT NOT NULL,
    "details" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ActivityLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_role_isActive_idx" ON "User"("role", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "Guest_phoneE164_key" ON "Guest"("phoneE164");

-- CreateIndex
CREATE INDEX "Guest_name_idx" ON "Guest"("name");

-- CreateIndex
CREATE INDEX "Guest_assignedExecutiveId_idx" ON "Guest"("assignedExecutiveId");

-- CreateIndex
CREATE INDEX "Guest_lastEnquiryAt_idx" ON "Guest"("lastEnquiryAt");

-- CreateIndex
CREATE UNIQUE INDEX "AccommodationCategory_code_key" ON "AccommodationCategory"("code");

-- CreateIndex
CREATE UNIQUE INDEX "VehicleCategory_code_key" ON "VehicleCategory"("code");

-- CreateIndex
CREATE UNIQUE INDEX "RegionalSurchargeRule_stateName_key" ON "RegionalSurchargeRule"("stateName");

-- CreateIndex
CREATE INDEX "BlackoutRule_isActive_isRecurringAnnual_idx" ON "BlackoutRule"("isActive", "isRecurringAnnual");

-- CreateIndex
CREATE UNIQUE INDEX "DestinationRule_destinationName_stateName_key" ON "DestinationRule"("destinationName", "stateName");

-- CreateIndex
CREATE UNIQUE INDEX "Quotation_quoteId_key" ON "Quotation"("quoteId");

-- CreateIndex
CREATE INDEX "Quotation_quoteId_idx" ON "Quotation"("quoteId");

-- CreateIndex
CREATE INDEX "Quotation_status_isArchived_idx" ON "Quotation"("status", "isArchived");

-- CreateIndex
CREATE INDEX "Quotation_createdById_idx" ON "Quotation"("createdById");

-- CreateIndex
CREATE INDEX "Quotation_guestId_idx" ON "Quotation"("guestId");

-- CreateIndex
CREATE INDEX "Quotation_checkInDate_idx" ON "Quotation"("checkInDate");

-- CreateIndex
CREATE INDEX "Quotation_createdAt_idx" ON "Quotation"("createdAt");

-- CreateIndex
CREATE INDEX "Quotation_primaryState_idx" ON "Quotation"("primaryState");

-- CreateIndex
CREATE INDEX "QuotationShareLog_quotationId_idx" ON "QuotationShareLog"("quotationId");

-- CreateIndex
CREATE INDEX "AuditLog_entityType_createdAt_idx" ON "AuditLog"("entityType", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_actorId_idx" ON "AuditLog"("actorId");

-- CreateIndex
CREATE INDEX "ActivityLog_userId_createdAt_idx" ON "ActivityLog"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "Guest" ADD CONSTRAINT "Guest_assignedExecutiveId_fkey" FOREIGN KEY ("assignedExecutiveId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Quotation" ADD CONSTRAINT "Quotation_guestId_fkey" FOREIGN KEY ("guestId") REFERENCES "Guest"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Quotation" ADD CONSTRAINT "Quotation_discountApprovedById_fkey" FOREIGN KEY ("discountApprovedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Quotation" ADD CONSTRAINT "Quotation_rateOverrideApprovedById_fkey" FOREIGN KEY ("rateOverrideApprovedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Quotation" ADD CONSTRAINT "Quotation_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuotationShareLog" ADD CONSTRAINT "QuotationShareLog_quotationId_fkey" FOREIGN KEY ("quotationId") REFERENCES "Quotation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuotationShareLog" ADD CONSTRAINT "QuotationShareLog_sharedById_fkey" FOREIGN KEY ("sharedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActivityLog" ADD CONSTRAINT "ActivityLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
