import { NextResponse } from "next/server";
import { ApprovalStatus, Prisma, QuotationStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth/session";
import {
  canOverrideRates,
  canViewAllQuotations,
  sanitizeQuotationForRole,
} from "@/lib/auth/permissions";
import { quotationPayloadSchema } from "@/lib/validation/schemas";
import { normalizeWhatsAppNumber } from "@/lib/utils/phone";
import { calculateQuotation } from "@/lib/costing/engine";
import {
  generateNextQuoteId,
  loadPricingConfigFromDb,
  logAudit,
} from "@/lib/pricing-loader";
import { parseISODateUTC } from "@/lib/utils/format";

export async function GET(request: Request) {
  const { session, errorResponse } = await requireApiSession();
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim();
  const status = searchParams.get("status")?.trim();
  const executiveId = searchParams.get("executiveId")?.trim();
  const includeArchived = searchParams.get("includeArchived") === "true";
  const quoteFrom = searchParams.get("quoteFrom")?.trim();
  const quoteTo = searchParams.get("quoteTo")?.trim();
  const travelFrom = searchParams.get("travelFrom")?.trim();
  const travelTo = searchParams.get("travelTo")?.trim();
  const limit = Math.min(200, Math.max(10, Number(searchParams.get("limit") || 100)));

  const where: Prisma.QuotationWhereInput = {
    isArchived: includeArchived ? undefined : false,
  };

  if (!canViewAllQuotations(session.role)) {
    where.createdById = session.userId;
  } else if (executiveId) {
    where.createdById = executiveId;
  }

  if (status && status !== "ALL" && status in QuotationStatus) {
    where.status = status as QuotationStatus;
  }

  if (q) {
    where.OR = [
      { quoteId: { contains: q, mode: "insensitive" } },
      { guestName: { contains: q, mode: "insensitive" } },
      { whatsappNumber: { contains: q, mode: "insensitive" } },
      { phoneE164: { contains: q, mode: "insensitive" } },
      { primaryDestination: { contains: q, mode: "insensitive" } },
      { primaryState: { contains: q, mode: "insensitive" } },
    ];
  }

  if (quoteFrom || quoteTo) {
    where.createdAt = {
      ...(quoteFrom ? { gte: new Date(`${quoteFrom}T00:00:00+05:30`) } : {}),
      ...(quoteTo ? { lte: new Date(`${quoteTo}T23:59:59+05:30`) } : {}),
    };
  }

  if (travelFrom || travelTo) {
    where.checkInDate = {
      ...(travelFrom ? { gte: parseISODateUTC(travelFrom) ?? undefined } : {}),
      ...(travelTo ? { lte: parseISODateUTC(travelTo) ?? undefined } : {}),
    };
  }

  const rows = await prisma.quotation.findMany({
    where,
    include: {
      createdBy: { select: { id: true, name: true, email: true, role: true } },
    },
    orderBy: { createdAt: "desc" },
    take: limit,
  });

  const sanitized = rows.map((row) =>
    sanitizeQuotationForRole(row as unknown as Record<string, unknown>, session.role)
  );

  return NextResponse.json({ quotations: sanitized });
}

export async function POST(request: Request) {
  const { session, errorResponse } = await requireApiSession();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = quotationPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid quotation input." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const phone = normalizeWhatsAppNumber(d.countryCode, d.whatsappNumber);
    if (!phone.valid && !d.saveAsDraft) {
      return NextResponse.json(
        { error: phone.error ?? "Invalid WhatsApp number." },
        { status: 400 }
      );
    }

    const config = await loadPricingConfigFromDb();

    // Only authorized users may override base rates
    const requestedOverride =
      (d.roomRateOverride !== undefined && d.roomRateOverride !== null) ||
      (d.vehicleRateOverride !== undefined && d.vehicleRateOverride !== null) ||
      (d.extraBedRateOverride !== undefined && d.extraBedRateOverride !== null);

    if (requestedOverride && !canOverrideRates(session.role)) {
      return NextResponse.json(
        { error: "Only Managers or Super Admins can apply manual rate overrides." },
        { status: 403 }
      );
    }

    const calc = calculateQuotation(
      {
        adults: d.adults,
        children: d.children,
        childAges: d.childAges,
        destinations: d.destinations,
        states: d.states,
        pickupPoint: d.pickupPoint,
        dropPoint: d.dropPoint,
        checkInDate: d.checkInDate,
        checkOutDate: d.checkOutDate,
        nights: d.nights,
        days: d.days,
        roomCount: d.roomCount,
        occupancyType: d.occupancyType,
        singleRooms: d.singleRooms,
        doubleRooms: d.doubleRooms,
        tripleRooms: d.tripleRooms,
        accommodationCategoryCode: d.accommodationCategoryCode,
        roomRateOverride: d.roomRateOverride,
        mealPlan: d.mealPlan,
        roomType: d.roomType,
        extraBeds: d.extraBeds,
        extraBedRateOverride: d.extraBedRateOverride,
        vehicleCategoryCode: d.vehicleCategoryCode,
        vehicleCount: d.vehicleCount,
        vehicleRateOverride: d.vehicleRateOverride,
        overrideIncludesRegionalSurcharge: d.overrideIncludesRegionalSurcharge,
        vehicleType: d.vehicleType,
        transportInclusions: d.transportInclusions,
        additionalCosts: d.additionalCosts,
        discountType: d.discountType,
        discountValue: d.discountValue,
      },
      config
    );

    if (!calc.valid && !d.saveAsDraft) {
      return NextResponse.json(
        { error: calc.errors[0]?.message ?? "Quotation validation failed.", errors: calc.errors },
        { status: 400 }
      );
    }

    const e164 = phone.e164 || `${d.countryCode}${d.whatsappNumber.replace(/[^\d]/g, "")}`;

    // Upsert guest by normalized phoneE164 to prevent duplicates
    const guest = await prisma.guest.upsert({
      where: { phoneE164: e164 },
      update: {
        name: d.guestName,
        email: d.guestEmail || undefined,
        lastEnquiryAt: new Date(),
      },
      create: {
        name: d.guestName,
        countryCode: phone.countryCode || d.countryCode,
        whatsappNumber: phone.nationalNumber || d.whatsappNumber,
        phoneE164: e164,
        email: d.guestEmail || null,
        assignedExecutiveId: session.userId,
        lastEnquiryAt: new Date(),
      },
    });

    const quoteId = await generateNextQuoteId(config.quoteIdPrefix);
    const validityHours = d.validityHours || config.defaultValidityHours;
    const expiresAt = new Date(Date.now() + validityHours * 60 * 60 * 1000);

    const discountApprovalStatus: ApprovalStatus = calc.requiresAdminApprovalForDiscount
      ? session.role === "SUPER_ADMIN"
        ? ApprovalStatus.APPROVED
        : ApprovalStatus.PENDING
      : ApprovalStatus.NOT_REQUIRED;

    const rateOverrideApprovalStatus: ApprovalStatus = requestedOverride
      ? ApprovalStatus.APPROVED
      : ApprovalStatus.NOT_REQUIRED;

    // Immutable commercial snapshot so future admin edits never mutate historical quotes
    const pricingSnapshot = {
      capturedAt: new Date().toISOString(),
      companyName: config.companyName,
      logoPath: config.logoPath,
      contactNumbers: config.contactNumbers,
      termsUrl: config.termsUrl,
      regularMarkupPercent: config.regularMarkupPercent,
      blackoutMarkupPercent: config.blackoutMarkupPercent,
      gstPercent: config.gstPercent,
      cardChargePercent: config.cardChargePercent,
      appliedRoomRate: calc.appliedRoomRate,
      baseRoomRate: calc.baseRoomRate,
      baseExtraBedRate: calc.baseExtraBedRate,
      appliedExtraBedRate: calc.appliedExtraBedRate,
      baseVehicleDailyRate: calc.baseVehicleDailyRate,
      adjustedVehicleDailyRate: calc.adjustedVehicleDailyRate,
      regionalSurchargePercent: calc.regionalSurchargePercent,
      appliedMarkupPercent: calc.appliedMarkupPercent,
      blackoutRuleNames: calc.blackoutRuleNames,
    };

    const baseCreateData = {
        quoteId,
        version: 1,
        rootQuoteId: quoteId,
        duplicatedFromQuoteId: d.duplicatedFromQuoteId ?? null,
        guestId: guest.id,
        guestName: d.guestName,
        countryCode: phone.countryCode || d.countryCode,
        whatsappNumber: phone.nationalNumber || d.whatsappNumber,
        phoneE164: e164,
        guestEmail: d.guestEmail || null,
        adults: d.adults,
        children: d.children,
        childAges: d.childAges,
        totalPax: calc.totalPax,
        destinations: d.destinations,
        primaryDestination: d.destinations[0],
        states: d.states,
        primaryState: d.states[0],
        isMultiState: calc.isMultiState,
        isSpecialDestination: calc.isSpecialDestination,
        pickupPoint: d.pickupPoint,
        dropPoint: d.samePickupDrop ? d.pickupPoint : d.dropPoint,
        samePickupDrop: d.samePickupDrop,
        checkInDate: parseISODateUTC(d.checkInDate) ?? new Date(),
        checkOutDate: parseISODateUTC(d.checkOutDate) ?? new Date(),
        nights: calc.nights,
        days: calc.days,
        roomCount: d.roomCount,
        occupancyType: d.occupancyType,
        singleRooms: d.singleRooms,
        doubleRooms: d.doubleRooms,
        tripleRooms: d.tripleRooms,
        accommodationCategoryCode: d.accommodationCategoryCode,
        accommodationCategoryName: calc.accommodationCategoryName,
        mealPlan: d.mealPlan,
        roomType: d.roomType,
        extraBeds: d.extraBeds,
        vehicleCategoryCode: d.vehicleCategoryCode,
        vehicleCategoryName: calc.vehicleCategoryName,
        vehicleCount: d.vehicleCount,
        vehicleType: d.vehicleType,
        transportInclusions: d.transportInclusions as object,
        additionalCosts: calc.additionalCostItems as unknown as object,
        pricingSnapshot: pricingSnapshot as object,
        costingSnapshot: calc as unknown as object,

        accommodationCost: calc.accommodationCost,
        extraBedCost: calc.extraBedCost,
        mealPlanCost: calc.mealPlanCost,
        baseVehicleDailyRate: calc.baseVehicleDailyRate,
        adjustedVehicleDailyRate: calc.adjustedVehicleDailyRate,
        regionalSurchargePercent: calc.regionalSurchargePercent,
        regionalSurchargeAmount: calc.regionalSurchargeAmount,
        transportCost: calc.transportCost,
        additionalCostTotal: calc.additionalCostTotal,
        internalCost: calc.internalCost,

        isBlackoutApplied: calc.isBlackoutApplied,
        isRegionalSurchargeApplied: calc.isRegionalSurchargeApplied,
        blackoutRuleNames: calc.blackoutRuleNames,
        appliedMarkupPercent: calc.appliedMarkupPercent,
        markupAmount: calc.markupAmount,
        grossQuotation: calc.grossQuotation,

        discountType: d.discountType,
        discountValue: calc.discountValue,
        discountAmount: calc.discountAmount,
        discountApprovalStatus,
        discountApprovedById:
          discountApprovalStatus === ApprovalStatus.APPROVED ? session.userId : null,

        netQuotation: calc.netQuotation,
        gstPercent: calc.gstPercent,
        gstAmount: calc.gstAmount,
        finalPayable: calc.finalPayable,
        perPersonCost: calc.perPersonCost,
        perPersonWithGst: calc.perPersonWithGst,
        grossProfit: calc.grossProfit,
        grossProfitMargin: calc.grossProfitMargin,
        actualMarkupPercent: calc.actualMarkupPercent,

        rateOverrideDetails: requestedOverride
          ? {
              roomRateOverride: d.roomRateOverride ?? null,
              vehicleRateOverride: d.vehicleRateOverride ?? null,
              extraBedRateOverride: d.extraBedRateOverride ?? null,
              overrideIncludesRegionalSurcharge: d.overrideIncludesRegionalSurcharge ?? false,
              reason: d.overrideReason ?? null,
              overriddenBy: session.email,
              at: new Date().toISOString(),
            }
          : Prisma.JsonNull,
        rateOverrideApprovalStatus,
        rateOverrideApprovedById: requestedOverride ? session.userId : null,

        status: d.saveAsDraft ? QuotationStatus.DRAFT : QuotationStatus.UNDER_DISCUSSION,
        validityHours,
        expiresAt,
        specialRemarks: d.specialRemarks || null,
        createdById: session.userId,
    };

    const created = await prisma.quotation
      .create({
        data: {
          ...baseCreateData,
          ...(d.stayDays.length > 0
            ? {
                stayDays: {
                  create: [...d.stayDays]
                    .sort((a, b) => a.stayDate.localeCompare(b.stayDate))
                    .map((sd, idx) => ({
                      dayNumber: idx + 1,
                      stayDate: parseISODateUTC(sd.stayDate) ?? new Date(),
                      destination: sd.destination,
                      propertyName: sd.propertyName,
                      roomType: sd.roomType,
                      notes: sd.notes ?? null,
                    })),
                },
              }
            : {}),
        },
        include: {
          createdBy: { select: { id: true, name: true, email: true, role: true } },
          stayDays: { orderBy: [{ stayDate: "asc" }, { dayNumber: "asc" }] },
        },
      })
      .catch(async (err: { name?: string; code?: string }) => {
        if (err?.name === "PrismaClientValidationError" || err?.code === "P2021") {
          const base = await prisma.quotation.create({
            data: baseCreateData,
            include: {
              createdBy: { select: { id: true, name: true, email: true, role: true } },
            },
          });
          return { ...base, stayDays: [] };
        }
        throw err;
      });

    await logAudit({
      actorId: session.userId,
      actorEmail: session.email,
      actorRole: session.role,
      action: d.saveAsDraft ? "QUOTATION_DRAFT_SAVED" : "QUOTATION_CREATED",
      entityType: "Quotation",
      entityId: created.id,
      summary: `${d.saveAsDraft ? "Saved draft" : "Created"} quotation ${created.quoteId} for ${created.guestName} (${created.primaryDestination}).`,
    });

    return NextResponse.json(
      {
        quotation: sanitizeQuotationForRole(
          created as unknown as Record<string, unknown>,
          session.role
        ),
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    console.error("Create quotation error:", err);
    const prismaErr = err as { code?: string; name?: string; message?: string };
    const detail =
      prismaErr?.code === "P2002"
        ? "Duplicate quotation reference conflict. Please retry saving."
        : prismaErr?.code === "P2003"
          ? "Account or guest reference not found. Please sign in again."
          : prismaErr?.code === "P2021"
            ? "Database table missing. Please run `npm run prisma:deploy`."
            : prismaErr?.code === "P1001"
              ? "Cannot reach PostgreSQL database server."
              : prismaErr?.code
                ? `Database error (${prismaErr.code}). Failed to save quotation.`
                : prismaErr?.name === "PrismaClientValidationError"
                  ? "Prisma client is out of date. Please restart `npm run dev`."
                  : "Failed to save quotation.";
    return NextResponse.json({ error: detail }, { status: 500 });
  }
}
