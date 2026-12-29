import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth/session";
import { canViewAllQuotations } from "@/lib/auth/permissions";
import {
  formatOccupancyLabel,
  type ClientQuotationPayload,
} from "@/lib/costing/client-quote";
import { generateQuotationPdfBuffer } from "@/lib/pdf/generator";
import { sanitizeFilenamePart, toISODateUTC } from "@/lib/utils/format";
import type { TransportInclusionsInput } from "@/lib/costing/engine";
import { DEFAULT_PRICING_SETTINGS } from "@/lib/constants/pricing-defaults";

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
  const transportInc = (quote.transportInclusions ?? {
    driverAllowance: true,
    toll: true,
    parking: true,
    fuel: true,
    interstateTaxes: false,
  }) as unknown as TransportInclusionsInput;

  const payload: ClientQuotationPayload = {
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
    transportInclusions: transportInc,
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
  };

  const pdfBytes = await generateQuotationPdfBuffer(
    payload,
    typeof snap.logoPath === "string" ? snap.logoPath : "/ocean6-logo.png"
  );

  const filename = `Ocean6-Quotation-${sanitizeFilenamePart(quote.quoteId)}-${sanitizeFilenamePart(quote.guestName)}.pdf`;
  const { searchParams } = new URL(_request.url);
  const disposition = searchParams.get("inline") === "1" ? "inline" : "attachment";

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${disposition}; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
