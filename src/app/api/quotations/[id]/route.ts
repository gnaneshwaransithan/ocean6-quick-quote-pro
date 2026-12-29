import { NextResponse } from "next/server";
import { ApprovalStatus, Prisma, QuotationStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth/session";
import {
  canApproveDiscount,
  canArchiveQuotations,
  canOverrideRates,
  canViewAllQuotations,
  sanitizeQuotationForRole,
} from "@/lib/auth/permissions";
import { loadPricingConfigFromDb, logAudit } from "@/lib/pricing-loader";
import { quotationPayloadSchema } from "@/lib/validation/schemas";
import { normalizeWhatsAppNumber } from "@/lib/utils/phone";
import { calculateQuotation } from "@/lib/costing/engine";
import { parseISODateUTC } from "@/lib/utils/format";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireApiSession();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const quote = await prisma.quotation
    .findUnique({
      where: { id },
      include: {
        createdBy: { select: { id: true, name: true, email: true, role: true } },
        shareLogs: {
          orderBy: { createdAt: "desc" },
          include: { sharedBy: { select: { name: true, email: true } } },
        },
        stayDays: {
          orderBy: [{ stayDate: "asc" }, { dayNumber: "asc" }],
        },
      },
    })
    .catch(async (err: { name?: string; code?: string }) => {
      if (err?.name === "PrismaClientValidationError" || err?.code === "P2021") {
        const base = await prisma.quotation.findUnique({
          where: { id },
          include: {
            createdBy: { select: { id: true, name: true, email: true, role: true } },
            shareLogs: {
              orderBy: { createdAt: "desc" },
              include: { sharedBy: { select: { name: true, email: true } } },
            },
          },
        });
        return base ? { ...base, stayDays: [] } : null;
      }
      throw err;
    });

  if (!quote) {
    return NextResponse.json({ error: "Quotation not found." }, { status: 404 });
  }

  if (!canViewAllQuotations(session.role) && quote.createdById !== session.userId) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  return NextResponse.json({
    quotation: sanitizeQuotationForRole(
      quote as unknown as Record<string, unknown>,
      session.role
    ),
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireApiSession();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const existing = await prisma.quotation.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Quotation not found." }, { status: 404 });
  }

  if (!canViewAllQuotations(session.role) && existing.createdById !== session.userId) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const body = await request.json();
  const data: Record<string, unknown> = {};
  const actions: string[] = [];

  if (typeof body.status === "string" && body.status in QuotationStatus) {
    data.status = body.status as QuotationStatus;
    actions.push(`status -> ${body.status}`);
  }

  if (typeof body.specialRemarks === "string") {
    data.specialRemarks = body.specialRemarks.slice(0, 2000);
    actions.push("updated remarks");
  }

  if (typeof body.isArchived === "boolean") {
    if (!canArchiveQuotations(session.role)) {
      return NextResponse.json(
        { error: "Only Managers or Super Admins can archive quotations." },
        { status: 403 }
      );
    }
    data.isArchived = body.isArchived;
    actions.push(body.isArchived ? "archived" : "unarchived");
  }

  if (typeof body.discountApprovalStatus === "string") {
    if (!canApproveDiscount(session.role)) {
      return NextResponse.json(
        { error: "Only Managers or Super Admins can approve or reject discounts." },
        { status: 403 }
      );
    }
    if (body.discountApprovalStatus in ApprovalStatus) {
      data.discountApprovalStatus = body.discountApprovalStatus as ApprovalStatus;
      data.discountApprovedById = session.userId;
      actions.push(`discount approval -> ${body.discountApprovalStatus}`);
    }
  }

  const updated = await prisma.quotation.update({
    where: { id },
    data,
    include: {
      createdBy: { select: { id: true, name: true, email: true, role: true } },
    },
  });

  await logAudit({
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    action: "QUOTATION_UPDATED",
    entityType: "Quotation",
    entityId: id,
    summary: `Updated ${existing.quoteId}: ${actions.join(", ") || "metadata updated"}.`,
  });

  return NextResponse.json({
    quotation: sanitizeQuotationForRole(
      updated as unknown as Record<string, unknown>,
      session.role
    ),
  });
}

/**
 * Updates an EXISTING quotation record in place (preserving quoteId, version, and audit trail).
 * Never creates a duplicate quotation record.
 */
export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireApiSession();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  if (!id || typeof id !== "string") {
    return NextResponse.json({ error: "Invalid quotation ID." }, { status: 400 });
  }

  try {
    let stayDaysAvailable = true;
    const existing = await prisma.quotation
      .findUnique({
        where: { id },
        include: { stayDays: { orderBy: [{ stayDate: "asc" }, { dayNumber: "asc" }] } },
      })
      .catch(async (err: { name?: string; code?: string }) => {
        if (err?.name === "PrismaClientValidationError" || err?.code === "P2021") {
          stayDaysAvailable = false;
          const base = await prisma.quotation.findUnique({ where: { id } });
          return base ? { ...base, stayDays: [] } : null;
        }
        throw err;
      });

    if (!existing) {
      return NextResponse.json({ error: "Quotation not found." }, { status: 404 });
    }

    if (!canViewAllQuotations(session.role) && existing.createdById !== session.userId) {
      return NextResponse.json({ error: "Forbidden." }, { status: 403 });
    }

    const body = await request.json();
    const parsed = quotationPayloadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid quotation update payload." },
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
        dropPoint: d.samePickupDrop ? d.pickupPoint : d.dropPoint,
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
        allowPastCheckInDate: true,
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

    const existingSnap = (existing.pricingSnapshot ?? {}) as Record<string, unknown>;
    const pricingSnapshot = {
      ...existingSnap,
      updatedAt: new Date().toISOString(),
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

    const discountApprovalStatus: ApprovalStatus = calc.requiresAdminApprovalForDiscount
      ? session.role === "SUPER_ADMIN"
        ? ApprovalStatus.APPROVED
        : ApprovalStatus.PENDING
      : ApprovalStatus.NOT_REQUIRED;

    const rateOverrideApprovalStatus: ApprovalStatus = requestedOverride
      ? ApprovalStatus.APPROVED
      : ApprovalStatus.NOT_REQUIRED;

    const validityHours = d.validityHours || existing.validityHours;
    const expiresAt = new Date(Date.now() + validityHours * 60 * 60 * 1000);

    const sortedStayDays = [...d.stayDays].sort((a, b) =>
      a.stayDate.localeCompare(b.stayDate)
    );

    const updated = await prisma.$transaction(async (tx) => {
      // Replace stayDays cleanly inside the transaction when the table/client supports it
      if (stayDaysAvailable) {
        await tx.quotationStayDay.deleteMany({ where: { quotationId: id } });
      }

      // Update guest contact details without creating duplicates
      await tx.guest.update({
        where: { id: existing.guestId },
        data: {
          name: d.guestName,
          email: d.guestEmail || undefined,
          lastEnquiryAt: new Date(),
        },
      });

      const baseUpdateData = {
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
          checkInDate: parseISODateUTC(d.checkInDate) ?? existing.checkInDate,
          checkOutDate: parseISODateUTC(d.checkOutDate) ?? existing.checkOutDate,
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

          validityHours,
          expiresAt,
          specialRemarks: d.specialRemarks || null,
      };

      if (stayDaysAvailable) {
        return tx.quotation.update({
          where: { id },
          data: {
            ...baseUpdateData,
            ...(sortedStayDays.length > 0
              ? {
                  stayDays: {
                    create: sortedStayDays.map((sd, idx) => ({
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
        });
      }

      return tx.quotation.update({
        where: { id },
        data: baseUpdateData,
        include: {
          createdBy: { select: { id: true, name: true, email: true, role: true } },
        },
      });
    });

    await logAudit({
      actorId: session.userId,
      actorEmail: session.email,
      actorRole: session.role,
      action: "QUOTATION_EDITED",
      entityType: "Quotation",
      entityId: existing.id,
      summary: `Edited quotation ${existing.quoteId} (${existing.nights}N/${existing.days}D → ${calc.nights}N/${calc.days}D, payable ₹${Number(existing.finalPayable).toFixed(2)} → ₹${calc.finalPayable.toFixed(2)}).`,
    });

    return NextResponse.json({
      quotation: sanitizeQuotationForRole(
        updated as unknown as Record<string, unknown>,
        session.role
      ),
    });
  } catch (err) {
    console.error("Edit quotation error:", err);
    return NextResponse.json({ error: "Failed to update quotation." }, { status: 500 });
  }
}
