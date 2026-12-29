import { NextResponse } from "next/server";
import { QuotationStatus, ShareStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth/session";
import { canViewAllQuotations } from "@/lib/auth/permissions";
import {
  buildWhatsAppClickToChatUrl,
  formatOccupancyLabel,
  generateClientQuotationText,
} from "@/lib/costing/client-quote";
import { DEFAULT_PRICING_SETTINGS } from "@/lib/constants/pricing-defaults";
import { toISODateUTC } from "@/lib/utils/format";
import type { TransportInclusionsInput } from "@/lib/costing/engine";
import { logAudit } from "@/lib/pricing-loader";

/**
 * Logs a WhatsApp click-to-chat sharing attempt (status = OPENED).
 * Does NOT claim delivery until staff manually confirm via PATCH.
 */
export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireApiSession();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const quote = await prisma.quotation
    .findUnique({
      where: { id },
      include: { stayDays: { orderBy: [{ stayDate: "asc" }, { dayNumber: "asc" }] } },
    })
    .catch(async (err: { name?: string; code?: string }) => {
      if (err?.name === "PrismaClientValidationError" || err?.code === "P2021") {
        const base = await prisma.quotation.findUnique({ where: { id } });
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

  const snap = (quote.pricingSnapshot ?? {}) as Record<string, unknown>;
  const message = generateClientQuotationText(
    {
      quoteId: quote.quoteId,
      quotationDate: quote.createdAt,
      guestName: quote.guestName,
      destinations: quote.destinations,
      states: quote.states,
      pickupPoint: quote.pickupPoint,
      dropPoint: quote.dropPoint,
      checkInDate: toISODateUTC(quote.checkInDate),
      checkOutDate: toISODateUTC(quote.checkOutDate),
      nights: quote.nights,
      days: quote.days,
      adults: quote.adults,
      children: quote.children,
      totalPax: quote.totalPax,
      roomCount: quote.roomCount,
      accommodationCategoryName: quote.accommodationCategoryName,
      roomType: quote.roomType,
      occupancyLabel: formatOccupancyLabel({
        occupancyType: quote.occupancyType,
        singleRooms: quote.singleRooms,
        doubleRooms: quote.doubleRooms,
        tripleRooms: quote.tripleRooms,
      }),
      mealPlan: quote.mealPlan,
      extraBeds: quote.extraBeds,
      vehicleCategoryName: quote.vehicleCategoryName,
      vehicleCount: quote.vehicleCount,
      vehicleType: quote.vehicleType,
      transportInclusions: (quote.transportInclusions ?? {
        driverAllowance: true,
        toll: true,
        parking: true,
        fuel: true,
        interstateTaxes: false,
      }) as unknown as TransportInclusionsInput,
      netQuotation: Number(quote.netQuotation),
      perPersonCost: Number(quote.perPersonCost),
      gstPercent: Number(quote.gstPercent),
      gstAmount: Number(quote.gstAmount),
      finalPayable: Number(quote.finalPayable),
      perPersonWithGst: Number(quote.perPersonWithGst),
      specialRemarks: quote.specialRemarks,
      stayDays: quote.stayDays.map((sd, idx) => ({
        dayNumber: idx + 1,
        stayDate: toISODateUTC(sd.stayDate),
        destination: sd.destination,
        propertyName: sd.propertyName,
        roomType: sd.roomType,
        notes: sd.notes,
      })),
      validityHours: quote.validityHours,
      contactNumbers:
        typeof snap.contactNumbers === "string"
          ? snap.contactNumbers
          : DEFAULT_PRICING_SETTINGS.contactNumbers,
      termsUrl:
        typeof snap.termsUrl === "string" ? snap.termsUrl : DEFAULT_PRICING_SETTINGS.termsUrl,
      cardChargePercent:
        typeof snap.cardChargePercent === "number"
          ? snap.cardChargePercent
          : DEFAULT_PRICING_SETTINGS.cardChargePercent,
    },
    true
  );

  const digits = quote.phoneE164.replace(/[^\d]/g, "");
  const url = buildWhatsAppClickToChatUrl(digits, message);

  const shareLog = await prisma.quotationShareLog.create({
    data: {
      quotationId: quote.id,
      channel: "WHATSAPP",
      phoneE164: quote.phoneE164,
      generatedUrl: url,
      messagePreview: message,
      status: ShareStatus.OPENED,
      sharedById: session.userId,
    },
  });

  return NextResponse.json({ shareLog, whatsappUrl: url, message });
}

/**
 * Staff manually confirms the quotation was actually sent on WhatsApp.
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireApiSession();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const body = await request.json();
  const shareLogId = typeof body.shareLogId === "string" ? body.shareLogId : null;

  const quote = await prisma.quotation
    .findUnique({
      where: { id },
      include: { stayDays: { orderBy: [{ stayDate: "asc" }, { dayNumber: "asc" }] } },
    })
    .catch(async (err: { name?: string; code?: string }) => {
      if (err?.name === "PrismaClientValidationError" || err?.code === "P2021") {
        const base = await prisma.quotation.findUnique({ where: { id } });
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

  if (shareLogId) {
    await prisma.quotationShareLog.update({
      where: { id: shareLogId },
      data: {
        status: ShareStatus.CONFIRMED_SHARED,
        confirmedAt: new Date(),
      },
    });
  }

  await prisma.quotation.update({
    where: { id },
    data: {
      status: QuotationStatus.SHARED,
    },
  });

  await logAudit({
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    action: "QUOTATION_SHARE_CONFIRMED",
    entityType: "Quotation",
    entityId: quote.id,
    summary: `Staff confirmed quotation ${quote.quoteId} was shared via WhatsApp.`,
  });

  return NextResponse.json({ success: true });
}
