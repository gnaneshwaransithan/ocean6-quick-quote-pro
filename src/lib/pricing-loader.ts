import { prisma } from "@/lib/prisma";
import {
  DEFAULT_ACCOMMODATIONS,
  DEFAULT_BLACKOUT_RULES,
  DEFAULT_PRICING_SETTINGS,
  DEFAULT_REGIONAL_SURCHARGES,
  DEFAULT_VEHICLES,
} from "@/lib/constants/pricing-defaults";
import type { PricingRuleContext } from "@/lib/costing/engine";
import { IST_TIMEZONE, toISODateUTC } from "@/lib/utils/format";

export interface FullPricingConfig extends PricingRuleContext {
  companyName: string;
  logoPath: string;
  defaultValidityHours: number;
  quoteIdPrefix: string;
  contactNumbers: string;
  termsUrl: string;
  defaultInclusions: string[];
  defaultExclusions: string[];
  defaultNotes: string[];
  dataRetentionDays: number;
}

const PRICING_CACHE_TTL_MS = 30_000; // 30s TTL for global non-user-specific reference data
let cachedPricingConfig: { data: FullPricingConfig; expiresAt: number } | null = null;

export function invalidatePricingConfigCache(): void {
  cachedPricingConfig = null;
}

export async function loadPricingConfigFromDb(options?: {
  skipCache?: boolean;
}): Promise<FullPricingConfig> {
  if (
    !options?.skipCache &&
    cachedPricingConfig &&
    Date.now() < cachedPricingConfig.expiresAt
  ) {
    return cachedPricingConfig.data;
  }

  try {
    const [settings, accommodations, vehicles, regionalSurcharges, blackoutRules] =
      await Promise.all([
        prisma.pricingSettings.findUnique({ where: { id: "default" } }),
        prisma.accommodationCategory.findMany({
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
        }),
        prisma.vehicleCategory.findMany({
          where: { isActive: true },
          orderBy: { sortOrder: "asc" },
        }),
        prisma.regionalSurchargeRule.findMany({
          orderBy: { stateName: "asc" },
        }),
        prisma.blackoutRule.findMany({
          orderBy: { createdAt: "desc" },
        }),
      ]);

    const result: FullPricingConfig = {
      companyName: settings?.companyName ?? DEFAULT_PRICING_SETTINGS.companyName,
      logoPath: settings?.logoPath ?? DEFAULT_PRICING_SETTINGS.logoPath,
      regularMarkupPercent: settings
        ? Number(settings.regularMarkupPercent)
        : DEFAULT_PRICING_SETTINGS.regularMarkupPercent,
      blackoutMarkupPercent: settings
        ? Number(settings.blackoutMarkupPercent)
        : DEFAULT_PRICING_SETTINGS.blackoutMarkupPercent,
      gstPercent: settings ? Number(settings.gstPercent) : DEFAULT_PRICING_SETTINGS.gstPercent,
      cardChargePercent: settings
        ? Number(settings.cardChargePercent)
        : DEFAULT_PRICING_SETTINGS.cardChargePercent,
      maxDiscountPercent: settings
        ? Number(settings.maxDiscountPercent)
        : DEFAULT_PRICING_SETTINGS.maxDiscountPercent,
      defaultValidityHours:
        settings?.defaultValidityHours ?? DEFAULT_PRICING_SETTINGS.defaultValidityHours,
      quoteIdPrefix: settings?.quoteIdPrefix ?? DEFAULT_PRICING_SETTINGS.quoteIdPrefix,
      contactNumbers: settings?.contactNumbers ?? DEFAULT_PRICING_SETTINGS.contactNumbers,
      termsUrl: settings?.termsUrl ?? DEFAULT_PRICING_SETTINGS.termsUrl,
      defaultInclusions: Array.isArray(settings?.defaultInclusions)
        ? (settings!.defaultInclusions as string[])
        : DEFAULT_PRICING_SETTINGS.defaultInclusions,
      defaultExclusions: Array.isArray(settings?.defaultExclusions)
        ? (settings!.defaultExclusions as string[])
        : DEFAULT_PRICING_SETTINGS.defaultExclusions,
      defaultNotes: Array.isArray(settings?.defaultNotes)
        ? (settings!.defaultNotes as string[])
        : DEFAULT_PRICING_SETTINGS.defaultNotes,
      dataRetentionDays: settings?.dataRetentionDays ?? 1095,

      accommodations:
        accommodations.length > 0
          ? accommodations.map((a) => ({
              code: a.code,
              name: a.name,
              ratePerNight: Number(a.ratePerNight),
              extraBedRate: Number(a.extraBedRate),
              mealPlanEpDelta: Number(a.mealPlanEpDelta),
              mealPlanCpDelta: Number(a.mealPlanCpDelta),
              mealPlanMapDelta: Number(a.mealPlanMapDelta),
              mealPlanApDelta: Number(a.mealPlanApDelta),
              defaultRoomType: a.defaultRoomType,
            }))
          : DEFAULT_ACCOMMODATIONS,

      vehicles:
        vehicles.length > 0
          ? vehicles.map((v) => ({
              code: v.code,
              name: v.name,
              capacity: v.capacity,
              dailyRate: Number(v.dailyRate),
              defaultVehicleType: v.defaultVehicleType,
            }))
          : DEFAULT_VEHICLES,

      regionalSurcharges:
        regionalSurcharges.length > 0
          ? regionalSurcharges.map((r) => ({
              stateName: r.stateName,
              surchargePercent: Number(r.surchargePercent),
              isActive: r.isActive,
            }))
          : DEFAULT_REGIONAL_SURCHARGES,

      blackoutRules:
        blackoutRules.length > 0
          ? blackoutRules.map((b) => ({
              id: b.id,
              name: b.name,
              startDate: b.startDate ? toISODateUTC(b.startDate) : null,
              endDate: b.endDate ? toISODateUTC(b.endDate) : null,
              startMonth: b.startMonth,
              startDay: b.startDay,
              endMonth: b.endMonth,
              endDay: b.endDay,
              isRecurringAnnual: b.isRecurringAnnual,
              applicableState: b.applicableState,
              applicableDestination: b.applicableDestination,
              markupPercent: Number(b.markupPercent),
              isActive: b.isActive,
            }))
          : DEFAULT_BLACKOUT_RULES,
    };
    cachedPricingConfig = {
      data: result,
      expiresAt: Date.now() + PRICING_CACHE_TTL_MS,
    };
    return result;
  } catch {
    return {
      ...DEFAULT_PRICING_SETTINGS,
      dataRetentionDays: 1095,
      accommodations: DEFAULT_ACCOMMODATIONS,
      vehicles: DEFAULT_VEHICLES,
      regionalSurcharges: DEFAULT_REGIONAL_SURCHARGES,
      blackoutRules: DEFAULT_BLACKOUT_RULES,
    };
  }
}

export async function generateNextQuoteId(prefix = "O6H"): Promise<string> {
  const yearStr = new Intl.DateTimeFormat("en-US", {
    timeZone: IST_TIMEZONE,
    year: "numeric",
  }).format(new Date());
  const year = Number(yearStr) || new Date().getFullYear();

  const seq = await prisma.quoteSequence.upsert({
    where: { year },
    update: { lastNumber: { increment: 1 } },
    create: { year, lastNumber: 1 },
  });

  return `${prefix}-${year}-${String(seq.lastNumber).padStart(5, "0")}`;
}

export async function logAudit(params: {
  actorId?: string | null;
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  summary: string;
  beforeJson?: unknown;
  afterJson?: unknown;
}) {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: params.actorId ?? null,
        actorEmail: params.actorEmail,
        actorRole: params.actorRole,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        summary: params.summary,
        beforeJson: params.beforeJson ? (params.beforeJson as object) : undefined,
        afterJson: params.afterJson ? (params.afterJson as object) : undefined,
      },
    });
  } catch (err) {
    console.error("Failed to write audit log:", err);
  }
}
