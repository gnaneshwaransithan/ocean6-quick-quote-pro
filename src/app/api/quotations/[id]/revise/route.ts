import { NextResponse } from "next/server";
import { QuotationStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth/session";
import { canViewAllQuotations, sanitizeQuotationForRole } from "@/lib/auth/permissions";
import { logAudit } from "@/lib/pricing-loader";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireApiSession();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const source = await prisma.quotation.findUnique({
    where: { id },
    include: { stayDays: { orderBy: [{ stayDate: "asc" }, { dayNumber: "asc" }] } },
  });
  if (!source) {
    return NextResponse.json({ error: "Quotation not found." }, { status: 404 });
  }
  if (!canViewAllQuotations(session.role) && source.createdById !== session.userId) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const root = source.rootQuoteId ?? source.quoteId.replace(/-R\d+$/, "");
  const count = await prisma.quotation.count({
    where: { rootQuoteId: root },
  });
  const nextVersion = Math.max(source.version + 1, count + 1);
  const revisedQuoteId = `${root}-R${nextVersion}`;

  // Mark previous version as REVISED while preserving its snapshot intact
  await prisma.quotation.update({
    where: { id: source.id },
    data: { status: QuotationStatus.REVISED },
  });

  const revised = await prisma.quotation.create({
    data: {
      quoteId: revisedQuoteId,
      version: nextVersion,
      rootQuoteId: root,
      parentQuotationId: source.id,
      guestId: source.guestId,
      guestName: source.guestName,
      countryCode: source.countryCode,
      whatsappNumber: source.whatsappNumber,
      phoneE164: source.phoneE164,
      guestEmail: source.guestEmail,
      adults: source.adults,
      children: source.children,
      childAges: source.childAges,
      totalPax: source.totalPax,
      destinations: source.destinations,
      primaryDestination: source.primaryDestination,
      states: source.states,
      primaryState: source.primaryState,
      isMultiState: source.isMultiState,
      isSpecialDestination: source.isSpecialDestination,
      pickupPoint: source.pickupPoint,
      dropPoint: source.dropPoint,
      samePickupDrop: source.samePickupDrop,
      checkInDate: source.checkInDate,
      checkOutDate: source.checkOutDate,
      nights: source.nights,
      days: source.days,
      roomCount: source.roomCount,
      occupancyType: source.occupancyType,
      singleRooms: source.singleRooms,
      doubleRooms: source.doubleRooms,
      tripleRooms: source.tripleRooms,
      accommodationCategoryCode: source.accommodationCategoryCode,
      accommodationCategoryName: source.accommodationCategoryName,
      mealPlan: source.mealPlan,
      roomType: source.roomType,
      extraBeds: source.extraBeds,
      vehicleCategoryCode: source.vehicleCategoryCode,
      vehicleCategoryName: source.vehicleCategoryName,
      vehicleCount: source.vehicleCount,
      vehicleType: source.vehicleType,
      transportInclusions: source.transportInclusions as object,
      additionalCosts: source.additionalCosts as object,
      pricingSnapshot: source.pricingSnapshot as object,
      costingSnapshot: source.costingSnapshot as object,
      accommodationCost: source.accommodationCost,
      extraBedCost: source.extraBedCost,
      mealPlanCost: source.mealPlanCost,
      baseVehicleDailyRate: source.baseVehicleDailyRate,
      adjustedVehicleDailyRate: source.adjustedVehicleDailyRate,
      regionalSurchargePercent: source.regionalSurchargePercent,
      regionalSurchargeAmount: source.regionalSurchargeAmount,
      transportCost: source.transportCost,
      additionalCostTotal: source.additionalCostTotal,
      internalCost: source.internalCost,
      isBlackoutApplied: source.isBlackoutApplied,
      isRegionalSurchargeApplied: source.isRegionalSurchargeApplied,
      blackoutRuleNames: source.blackoutRuleNames,
      appliedMarkupPercent: source.appliedMarkupPercent,
      markupAmount: source.markupAmount,
      grossQuotation: source.grossQuotation,
      discountType: source.discountType,
      discountValue: source.discountValue,
      discountAmount: source.discountAmount,
      discountApprovalStatus: source.discountApprovalStatus,
      netQuotation: source.netQuotation,
      gstPercent: source.gstPercent,
      gstAmount: source.gstAmount,
      finalPayable: source.finalPayable,
      perPersonCost: source.perPersonCost,
      perPersonWithGst: source.perPersonWithGst,
      grossProfit: source.grossProfit,
      grossProfitMargin: source.grossProfitMargin,
      actualMarkupPercent: source.actualMarkupPercent,
      status: QuotationStatus.DRAFT,
      validityHours: source.validityHours,
      expiresAt: new Date(Date.now() + source.validityHours * 60 * 60 * 1000),
      specialRemarks: source.specialRemarks,
      createdById: session.userId,
      ...(source.stayDays.length > 0
        ? {
            stayDays: {
              create: source.stayDays.map((sd, idx) => ({
                dayNumber: idx + 1,
                stayDate: sd.stayDate,
                destination: sd.destination,
                propertyName: sd.propertyName,
                roomType: sd.roomType,
                notes: sd.notes,
              })),
            },
          }
        : {}),
    },
  });

  await logAudit({
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    action: "QUOTATION_REVISED",
    entityType: "Quotation",
    entityId: revised.id,
    summary: `Created revision ${revised.quoteId} from ${source.quoteId}.`,
  });

  return NextResponse.json(
    {
      quotation: sanitizeQuotationForRole(
        revised as unknown as Record<string, unknown>,
        session.role
      ),
    },
    { status: 201 }
  );
}
