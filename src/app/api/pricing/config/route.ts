import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireApiRole, requireApiSession } from "@/lib/auth/session";
import {
  invalidatePricingConfigCache,
  loadPricingConfigFromDb,
  logAudit,
} from "@/lib/pricing-loader";
import { pricingSettingsUpdateSchema } from "@/lib/validation/schemas";

export async function GET() {
  const { session, errorResponse } = await requireApiSession();
  if (errorResponse) return errorResponse;

  const config = await loadPricingConfigFromDb();

  // SALES_EXECUTIVE receives builder options without confidential internal markup settings
  if (session.role === "SALES_EXECUTIVE") {
    return NextResponse.json({
      companyName: config.companyName,
      logoPath: config.logoPath,
      gstPercent: config.gstPercent,
      cardChargePercent: config.cardChargePercent,
      defaultValidityHours: config.defaultValidityHours,
      contactNumbers: config.contactNumbers,
      termsUrl: config.termsUrl,
      accommodations: config.accommodations.map((a) => ({
        code: a.code,
        name: a.name,
        defaultRoomType: a.defaultRoomType,
      })),
      vehicles: config.vehicles.map((v) => ({
        code: v.code,
        name: v.name,
        capacity: v.capacity,
        defaultVehicleType: v.defaultVehicleType,
      })),
      regionalSurcharges: config.regionalSurcharges
        .filter((r) => r.isActive)
        .map((r) => ({ stateName: r.stateName, isActive: r.isActive })),
      blackoutRules: config.blackoutRules
        .filter((b) => b.isActive)
        .map((b) => ({
          id: b.id,
          name: b.name,
          isRecurringAnnual: b.isRecurringAnnual,
          startMonth: b.startMonth,
          startDay: b.startDay,
          endMonth: b.endMonth,
          endDay: b.endDay,
          startDate: b.startDate,
          endDate: b.endDate,
          applicableState: b.applicableState,
          applicableDestination: b.applicableDestination,
          isActive: b.isActive,
        })),
    });
  }

  return NextResponse.json(config);
}

const patchBodySchema = z.object({
  settings: pricingSettingsUpdateSchema.optional(),
  accommodation: z
    .object({
      code: z.string().min(1),
      name: z.string().min(1),
      ratePerNight: z.coerce.number().min(0),
      extraBedRate: z.coerce.number().min(0),
      mealPlanEpDelta: z.coerce.number().min(0).default(0),
      mealPlanCpDelta: z.coerce.number().min(0).default(0),
      mealPlanMapDelta: z.coerce.number().min(0).default(0),
      mealPlanApDelta: z.coerce.number().min(0).default(0),
      defaultRoomType: z.string().default("AC"),
      isActive: z.boolean().default(true),
    })
    .optional(),
  vehicle: z
    .object({
      code: z.string().min(1),
      name: z.string().min(1),
      capacity: z.coerce.number().int().min(1),
      dailyRate: z.coerce.number().min(0),
      defaultVehicleType: z.string().default("AC"),
      isActive: z.boolean().default(true),
    })
    .optional(),
  regionalSurcharge: z
    .object({
      stateName: z.string().min(2),
      surchargePercent: z.coerce.number().min(0).max(200),
      isActive: z.boolean().default(true),
      notes: z.string().optional().nullable(),
    })
    .optional(),
  deleteRegionalSurchargeState: z.string().optional(),
});

export async function PATCH(request: Request) {
  const { session, errorResponse } = await requireApiRole(["SUPER_ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = patchBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid pricing update payload." },
        { status: 400 }
      );
    }

    const { settings, accommodation, vehicle, regionalSurcharge, deleteRegionalSurchargeState } =
      parsed.data;

    if (settings) {
      const before = await prisma.pricingSettings.findUnique({ where: { id: "default" } });
      const updated = await prisma.pricingSettings.upsert({
        where: { id: "default" },
        update: settings,
        create: {
          id: "default",
          defaultInclusions: settings.defaultInclusions ?? [],
          defaultExclusions: settings.defaultExclusions ?? [],
          defaultNotes: settings.defaultNotes ?? [],
          ...settings,
        },
      });
      await logAudit({
        actorId: session.userId,
        actorEmail: session.email,
        actorRole: session.role,
        action: "PRICING_SETTINGS_UPDATED",
        entityType: "PricingSettings",
        entityId: "default",
        summary: "Updated global pricing & branding configuration.",
        beforeJson: before,
        afterJson: updated,
      });
    }

    if (accommodation) {
      const before = await prisma.accommodationCategory.findUnique({
        where: { code: accommodation.code },
      });
      const updated = await prisma.accommodationCategory.upsert({
        where: { code: accommodation.code },
        update: accommodation,
        create: accommodation,
      });
      await logAudit({
        actorId: session.userId,
        actorEmail: session.email,
        actorRole: session.role,
        action: "ACCOMMODATION_RATE_UPDATED",
        entityType: "AccommodationCategory",
        entityId: updated.id,
        summary: `Updated accommodation category ${updated.name} (₹${accommodation.ratePerNight}/night).`,
        beforeJson: before,
        afterJson: updated,
      });
    }

    if (vehicle) {
      const before = await prisma.vehicleCategory.findUnique({
        where: { code: vehicle.code },
      });
      const updated = await prisma.vehicleCategory.upsert({
        where: { code: vehicle.code },
        update: vehicle,
        create: vehicle,
      });
      await logAudit({
        actorId: session.userId,
        actorEmail: session.email,
        actorRole: session.role,
        action: "VEHICLE_RATE_UPDATED",
        entityType: "VehicleCategory",
        entityId: updated.id,
        summary: `Updated vehicle category ${updated.name} (₹${vehicle.dailyRate}/day).`,
        beforeJson: before,
        afterJson: updated,
      });
    }

    if (regionalSurcharge) {
      const before = await prisma.regionalSurchargeRule.findUnique({
        where: { stateName: regionalSurcharge.stateName },
      });
      const updated = await prisma.regionalSurchargeRule.upsert({
        where: { stateName: regionalSurcharge.stateName },
        update: regionalSurcharge,
        create: regionalSurcharge,
      });
      await logAudit({
        actorId: session.userId,
        actorEmail: session.email,
        actorRole: session.role,
        action: "REGIONAL_SURCHARGE_UPDATED",
        entityType: "RegionalSurchargeRule",
        entityId: updated.id,
        summary: `Updated regional surcharge for ${updated.stateName}: ${regionalSurcharge.surchargePercent}%.`,
        beforeJson: before,
        afterJson: updated,
      });
    }

    if (deleteRegionalSurchargeState) {
      const before = await prisma.regionalSurchargeRule.findUnique({
        where: { stateName: deleteRegionalSurchargeState },
      });
      if (before) {
        await prisma.regionalSurchargeRule.delete({
          where: { stateName: deleteRegionalSurchargeState },
        });
        await logAudit({
          actorId: session.userId,
          actorEmail: session.email,
          actorRole: session.role,
          action: "REGIONAL_SURCHARGE_DELETED",
          entityType: "RegionalSurchargeRule",
          entityId: before.id,
          summary: `Removed regional surcharge rule for ${deleteRegionalSurchargeState}.`,
          beforeJson: before,
        });
      }
    }

    invalidatePricingConfigCache();
    const refreshed = await loadPricingConfigFromDb({ skipCache: true });
    return NextResponse.json(refreshed);
  } catch (err) {
    console.error("Pricing update error:", err);
    return NextResponse.json({ error: "Failed to update pricing configuration." }, { status: 500 });
  }
}
