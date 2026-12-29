import React from "react";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/auth/session";
import { canViewAllQuotations } from "@/lib/auth/permissions";
import { loadPricingConfigFromDb } from "@/lib/pricing-loader";
import { toISODateUTC } from "@/lib/utils/format";
import {
  QuoteBuilder,
  type EditableQuotationData,
} from "@/components/quotes/QuoteBuilder";
import type {
  AdditionalCostItemInput,
  DiscountTypeInput,
  MealPlanInput,
  OccupancyTypeInput,
  TransportInclusionsInput,
} from "@/lib/costing/engine";

export const dynamic = "force-dynamic";

export default async function EditQuotePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/login");

  const { id } = await params;
  if (!id || typeof id !== "string") {
    notFound();
  }

  const [quote, config] = await Promise.all([
    prisma.quotation
      .findUnique({
        where: { id },
        include: {
          stayDays: {
            orderBy: [{ stayDate: "asc" }, { dayNumber: "asc" }],
          },
        },
      })
      .catch(async (err: { name?: string; code?: string }) => {
        // Fallback if dev server holds a stale pre-generate PrismaClient singleton
        // or the additive QuotationStayDay migration hasn't been applied yet.
        if (err?.name === "PrismaClientValidationError" || err?.code === "P2021") {
          const base = await prisma.quotation.findUnique({ where: { id } });
          return base ? { ...base, stayDays: [] } : null;
        }
        throw err;
      }),
    loadPricingConfigFromDb(),
  ]);

  if (!quote) {
    notFound();
  }

  if (!canViewAllQuotations(session.role) && quote.createdById !== session.userId) {
    redirect("/quotes");
  }

  const override = (quote.rateOverrideDetails ?? null) as Record<string, unknown> | null;
  const transportInc = (quote.transportInclusions ?? {
    driverAllowance: true,
    toll: true,
    parking: true,
    fuel: true,
    interstateTaxes: false,
  }) as unknown as TransportInclusionsInput;

  const rawAdditional = Array.isArray(quote.additionalCosts)
    ? (quote.additionalCosts as unknown as AdditionalCostItemInput[])
    : [];

  const initialQuote: EditableQuotationData = {
    id: quote.id,
    quoteId: quote.quoteId,
    guestName: quote.guestName,
    countryCode: quote.countryCode,
    whatsappNumber: quote.whatsappNumber,
    guestEmail: quote.guestEmail ?? "",
    adults: quote.adults,
    children: quote.children,
    childAges: quote.childAges ?? [],
    destinations: quote.destinations ?? [],
    states: quote.states ?? [],
    pickupPoint: quote.pickupPoint,
    dropPoint: quote.dropPoint,
    samePickupDrop: quote.samePickupDrop,
    checkInDate: toISODateUTC(quote.checkInDate),
    checkOutDate: toISODateUTC(quote.checkOutDate),
    roomCount: quote.roomCount,
    occupancyType: quote.occupancyType as OccupancyTypeInput,
    singleRooms: quote.singleRooms,
    doubleRooms: quote.doubleRooms,
    tripleRooms: quote.tripleRooms,
    accommodationCategoryCode: quote.accommodationCategoryCode,
    mealPlan: quote.mealPlan as MealPlanInput,
    roomType: quote.roomType,
    extraBeds: quote.extraBeds,
    roomRateOverride:
      override && typeof override.roomRateOverride === "number"
        ? String(override.roomRateOverride)
        : "",
    extraBedRateOverride:
      override && typeof override.extraBedRateOverride === "number"
        ? String(override.extraBedRateOverride)
        : "",
    vehicleCategoryCode: quote.vehicleCategoryCode,
    vehicleCount: quote.vehicleCount,
    vehicleType: quote.vehicleType,
    vehicleRateOverride:
      override && typeof override.vehicleRateOverride === "number"
        ? String(override.vehicleRateOverride)
        : "",
    overrideIncludesRegionalSurcharge: Boolean(
      override?.overrideIncludesRegionalSurcharge
    ),
    overrideReason: typeof override?.reason === "string" ? override.reason : "",
    transportInclusions: transportInc,
    additionalCosts: rawAdditional.map((c) => ({
      id: c.id || crypto.randomUUID(),
      name: c.name ?? "",
      unitPrice: Number(c.unitPrice) || 0,
      quantity: Number(c.quantity) || 1,
      unitsDuration: c.unitsDuration,
      chargingMethod: c.chargingMethod ?? "FIXED",
      includeInMarkup: Boolean(c.includeInMarkup),
    })),
    stayDays: quote.stayDays.map((sd) => ({
      id: sd.id,
      stayDate: toISODateUTC(sd.stayDate),
      destination: sd.destination,
      propertyName: sd.propertyName,
      roomType: sd.roomType,
      notes: sd.notes ?? "",
    })),
    discountType: quote.discountType as DiscountTypeInput,
    discountValue: Number(quote.discountValue) || 0,
    validityHours: quote.validityHours,
    specialRemarks: quote.specialRemarks ?? "",
  };

  return (
    <QuoteBuilder
      pricingConfig={config}
      userRole={session.role}
      userName={session.name}
      initialQuote={initialQuote}
    />
  );
}
