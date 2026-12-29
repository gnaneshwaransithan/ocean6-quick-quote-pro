import Decimal from "decimal.js";
import {
  DEFAULT_ACCOMMODATIONS,
  DEFAULT_BLACKOUT_RULES,
  DEFAULT_PRICING_SETTINGS,
  DEFAULT_REGIONAL_SURCHARGES,
  DEFAULT_VEHICLES,
  type AccommodationRuleInput,
  type BlackoutRuleInput,
  type RegionalSurchargeRuleInput,
  type VehicleRuleInput,
} from "@/lib/constants/pricing-defaults";
import { SPECIAL_DESTINATIONS } from "@/lib/constants/india";
import { evaluateBlackoutRules } from "@/lib/costing/blackout";
import { diffDaysISO, parseISODateUTC, todayISOInIST } from "@/lib/utils/format";

Decimal.set({ precision: 20, rounding: Decimal.ROUND_HALF_UP });

export type OccupancyTypeInput = "SINGLE" | "DOUBLE" | "TRIPLE" | "MIXED";
export type MealPlanInput = "EP" | "CP" | "MAP" | "AP";
export type DiscountTypeInput = "NONE" | "FIXED" | "PERCENTAGE";
export type ChargingMethodInput =
  | "PER_PERSON"
  | "PER_ROOM"
  | "PER_VEHICLE"
  | "PER_DAY"
  | "PER_NIGHT"
  | "FIXED";

export interface AdditionalCostItemInput {
  id: string;
  name: string;
  unitPrice: number;
  quantity: number;
  unitsDuration?: number; // days or nights if relevant, defaults to nights/days automatically when omitted
  chargingMethod: ChargingMethodInput;
  includeInMarkup: boolean;
}

export interface CalculatedAdditionalCostItem extends AdditionalCostItemInput {
  computedUnits: number;
  totalAmount: number;
}

export interface TransportInclusionsInput {
  driverAllowance: boolean;
  toll: boolean;
  parking: boolean;
  fuel: boolean;
  interstateTaxes: boolean;
}

export interface QuoteCalculationInput {
  // Guest
  adults: number;
  children: number;
  childAges?: number[];

  // Destination & Travel
  destinations: string[];
  states: string[];
  pickupPoint?: string;
  dropPoint?: string;
  checkInDate: string; // YYYY-MM-DD
  checkOutDate: string; // YYYY-MM-DD
  nights?: number; // optional validation cross-check
  days?: number;   // optional validation cross-check

  // Accommodation
  roomCount: number;
  occupancyType: OccupancyTypeInput;
  singleRooms?: number;
  doubleRooms?: number;
  tripleRooms?: number;
  accommodationCategoryCode: string;
  roomRateOverride?: number | null;
  mealPlan: MealPlanInput;
  roomType: string;
  extraBeds: number;
  extraBedRateOverride?: number | null;

  // Transportation
  vehicleCategoryCode: string;
  vehicleCount: number;
  vehicleRateOverride?: number | null;
  overrideIncludesRegionalSurcharge?: boolean;
  vehicleType: string;
  transportInclusions?: TransportInclusionsInput;

  // Additional Costs
  additionalCosts: AdditionalCostItemInput[];

  // Commercials
  discountType: DiscountTypeInput;
  discountValue: number;

  // Override reference date for deterministic tests (defaults to today in IST)
  referenceTodayISO?: string;
  // Relaxed date rule when editing existing quotations (never alters New Quote default)
  allowPastCheckInDate?: boolean;
  includeTransport?: boolean;
}

export interface PricingRuleContext {
  accommodations: AccommodationRuleInput[];
  vehicles: VehicleRuleInput[];
  regionalSurcharges: RegionalSurchargeRuleInput[];
  blackoutRules: BlackoutRuleInput[];
  regularMarkupPercent: number;
  blackoutMarkupPercent: number;
  gstPercent: number;
  cardChargePercent: number;
  maxDiscountPercent: number;
}

export const DEFAULT_PRICING_CONTEXT: PricingRuleContext = {
  accommodations: DEFAULT_ACCOMMODATIONS,
  vehicles: DEFAULT_VEHICLES,
  regionalSurcharges: DEFAULT_REGIONAL_SURCHARGES,
  blackoutRules: DEFAULT_BLACKOUT_RULES,
  regularMarkupPercent: DEFAULT_PRICING_SETTINGS.regularMarkupPercent,
  blackoutMarkupPercent: DEFAULT_PRICING_SETTINGS.blackoutMarkupPercent,
  gstPercent: DEFAULT_PRICING_SETTINGS.gstPercent,
  cardChargePercent: DEFAULT_PRICING_SETTINGS.cardChargePercent,
  maxDiscountPercent: DEFAULT_PRICING_SETTINGS.maxDiscountPercent,
};

export interface ValidationIssue {
  field: string;
  message: string;
}

export interface QuoteCalculationResult {
  valid: boolean;
  errors: ValidationIssue[];
  warnings: string[];

  totalPax: number;
  nights: number;
  days: number;
  isMultiState: boolean;
  isSpecialDestination: boolean;
  specialDestinationNotes: string[];

  recommendedVehicleCode: string;
  recommendedVehicleLabel: string;
  totalVehicleCapacity: number;
  totalRoomCapacity: number;

  // Accommodation breakdown
  accommodationCategoryName: string;
  baseRoomRate: number;
  appliedRoomRate: number;
  isRoomRateOverridden: boolean;
  accommodationCost: number;
  mealPlanDeltaPerRoomNight: number;
  mealPlanCost: number;
  baseExtraBedRate: number;
  appliedExtraBedRate: number;
  extraBedCost: number;

  // Transportation breakdown
  vehicleCategoryName: string;
  vehicleCapacity: number;
  baseVehicleDailyRate: number;
  isVehicleRateOverridden: boolean;
  isRegionalSurchargeApplied: boolean;
  regionalSurchargePercent: number;
  regionalSurchargeStates: string[];
  regionalSurchargePerVehicleDay: number;
  adjustedVehicleDailyRate: number;
  regionalSurchargeAmount: number;
  transportCost: number;

  // Additional costs
  additionalCostItems: CalculatedAdditionalCostItem[];
  additionalCostsMarkupEligible: number;
  additionalCostsNonMarkup: number;
  additionalCostTotal: number;

  // Totals & Markup
  markupEligibleCost: number;
  nonMarkupCost: number;
  internalCost: number;

  isBlackoutApplied: boolean;
  blackoutRuleNames: string[];
  appliedMarkupPercent: number;
  appliedMultiplier: number;
  markupAmount: number;
  grossQuotation: number;

  // Discount & GST
  discountType: DiscountTypeInput;
  discountValue: number;
  discountAmount: number;
  requiresAdminApprovalForDiscount: boolean;
  netQuotation: number;
  gstPercent: number;
  gstAmount: number;
  finalPayable: number;

  // Per person & Profitability
  perPersonCost: number;
  perPersonWithGst: number;
  grossProfit: number;
  grossProfitMargin: number;
  actualMarkupPercent: number;
}

function round2(d: Decimal): number {
  return d.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber();
}

export function recommendVehicleForPax(
  totalPax: number,
  vehicles: VehicleRuleInput[] = DEFAULT_VEHICLES
): { code: string; label: string; suggestedCount: number } {
  const byCode = (code: string) => vehicles.find((v) => v.code === code);
  if (totalPax <= 4) {
    const v = byCode("ETIOS_DZIRE") ?? vehicles[0];
    return { code: v.code, label: v.name, suggestedCount: 1 };
  }
  if (totalPax <= 6) {
    const v = byCode("ERTIGA_BOLERO") ?? vehicles[1] ?? vehicles[0];
    return { code: v.code, label: "Ertiga / Bolero or Innova / Xylo", suggestedCount: 1 };
  }
  if (totalPax <= 12) {
    const v = byCode("TRAVELLER_12") ?? vehicles[3] ?? vehicles[0];
    return { code: v.code, label: v.name, suggestedCount: 1 };
  }
  if (totalPax <= 17) {
    const v = byCode("TRAVELLER_17") ?? vehicles[4] ?? vehicles[0];
    return { code: v.code, label: v.name, suggestedCount: 1 };
  }
  const v = byCode("TRAVELLER_17") ?? vehicles[vehicles.length - 1];
  const suggestedCount = Math.ceil(totalPax / (v.capacity || 17));
  return {
    code: v.code,
    label: `Multiple vehicles (${suggestedCount} × ${v.name})`,
    suggestedCount,
  };
}

export function computeRoomCapacity(input: {
  roomCount: number;
  occupancyType: OccupancyTypeInput;
  singleRooms?: number;
  doubleRooms?: number;
  tripleRooms?: number;
  extraBeds: number;
}): { roomCapacity: number; mixedRoomSum: number } {
  let baseCapacity = 0;
  let mixedRoomSum = input.roomCount;

  switch (input.occupancyType) {
    case "SINGLE":
      baseCapacity = input.roomCount * 1;
      break;
    case "DOUBLE":
      baseCapacity = input.roomCount * 2;
      break;
    case "TRIPLE":
      baseCapacity = input.roomCount * 3;
      break;
    case "MIXED": {
      const s = Math.max(0, input.singleRooms ?? 0);
      const d = Math.max(0, input.doubleRooms ?? 0);
      const t = Math.max(0, input.tripleRooms ?? 0);
      mixedRoomSum = s + d + t;
      baseCapacity = s * 1 + d * 2 + t * 3;
      break;
    }
  }

  return {
    roomCapacity: baseCapacity + Math.max(0, input.extraBeds),
    mixedRoomSum,
  };
}

export function calculateQuotation(
  input: QuoteCalculationInput,
  ctx: PricingRuleContext = DEFAULT_PRICING_CONTEXT
): QuoteCalculationResult {
  const errors: ValidationIssue[] = [];
  const warnings: string[] = [];

  const adults = Math.floor(Number(input.adults) || 0);
  const children = Math.floor(Number(input.children) || 0);
  const totalPax = adults + children;

  if (adults < 1) {
    errors.push({ field: "adults", message: "At least 1 adult is required." });
  }
  if (children < 0) {
    errors.push({ field: "children", message: "Children count cannot be negative." });
  }
  if (totalPax < 1) {
    errors.push({ field: "totalPax", message: "Total guest count must be at least 1." });
  }

  const cleanDestinations = input.destinations.map((d) => d.trim()).filter(Boolean);
  const cleanStates = input.states.map((s) => s.trim()).filter(Boolean);

  if (cleanDestinations.length === 0) {
    errors.push({ field: "destinations", message: "At least one destination is required." });
  }
  if (cleanStates.length === 0) {
    errors.push({ field: "states", message: "State / UT selection is mandatory." });
  }

  const isMultiState = new Set(cleanStates.map((s) => s.toLowerCase())).size > 1;
  if (isMultiState) {
    warnings.push(
      "Multi-state tour detected. Verify regional vehicle surcharge and interstate permit costing manually."
    );
  }

  const specialDestinationNotes: string[] = [];
  for (const sp of SPECIAL_DESTINATIONS) {
    const matchState = cleanStates.some((s) => s.toLowerCase() === sp.stateName.toLowerCase());
    const matchDest = cleanDestinations.some((d) =>
      d.toLowerCase().includes(sp.destinationName.toLowerCase())
    );
    if (matchDest || (matchState && (sp.stateName === "Ladakh" || sp.stateName === "Sikkim" || sp.stateName === "Arunachal Pradesh" || sp.stateName === "Lakshadweep" || sp.stateName === "Andaman and Nicobar Islands"))) {
      specialDestinationNotes.push(`${sp.destinationName}: ${sp.notes} Suggested: ${sp.suggestedPermits}`);
    }
  }
  const isSpecialDestination = specialDestinationNotes.length > 0;
  if (isSpecialDestination) {
    warnings.push(
      "Special destination selected: default rates are indicative. Review permits, local vehicle restrictions, and peak supplements."
    );
  }

  // Date validation
  const todayISO = input.referenceTodayISO ?? todayISOInIST();
  const checkInParsed = parseISODateUTC(input.checkInDate);
  const checkOutParsed = parseISODateUTC(input.checkOutDate);

  if (!checkInParsed) {
    errors.push({ field: "checkInDate", message: "Invalid check-in date." });
  } else if (!input.allowPastCheckInDate && input.checkInDate <= todayISO) {
    errors.push({
      field: "checkInDate",
      message: "Check-in date must be tomorrow or later.",
    });
  }

  if (!checkOutParsed) {
    errors.push({ field: "checkOutDate", message: "Invalid check-out date." });
  }

  const nights =
    checkInParsed && checkOutParsed
      ? diffDaysISO(input.checkInDate, input.checkOutDate)
      : 0;
  const days = nights > 0 ? nights + 1 : 0;

  if (checkInParsed && checkOutParsed && nights < 1) {
    errors.push({
      field: "checkOutDate",
      message: "Check-out date must be at least 1 night after check-in date.",
    });
  }

  if (input.nights !== undefined && input.nights !== nights) {
    errors.push({
      field: "nights",
      message: `Nights (${input.nights}) do not match travel dates (${nights}).`,
    });
  }
  if (input.days !== undefined && input.days !== nights + 1 && nights >= 1) {
    errors.push({
      field: "days",
      message: `Days (${input.days}) must equal Nights + 1 (${nights + 1}).`,
    });
  }

  // Accommodation validation
  const roomCount = Math.floor(Number(input.roomCount) || 0);
  const extraBeds = Math.floor(Number(input.extraBeds) || 0);

  if (roomCount < 1) {
    errors.push({ field: "roomCount", message: "At least 1 room is required." });
  }
  if (extraBeds < 0) {
    errors.push({ field: "extraBeds", message: "Extra beds cannot be negative." });
  }

  const { roomCapacity: totalRoomCapacity, mixedRoomSum } = computeRoomCapacity({
    roomCount,
    occupancyType: input.occupancyType,
    singleRooms: input.singleRooms,
    doubleRooms: input.doubleRooms,
    tripleRooms: input.tripleRooms,
    extraBeds,
  });

  if (input.occupancyType === "MIXED" && mixedRoomSum !== roomCount) {
    errors.push({
      field: "occupancyType",
      message: `Mixed occupancy rooms (${mixedRoomSum}) must equal total room count (${roomCount}).`,
    });
  }

  if (roomCount >= 1 && totalPax >= 1 && totalRoomCapacity < totalPax) {
    errors.push({
      field: "roomCount",
      message: `Insufficient room capacity: ${totalRoomCapacity} bed(s) for ${totalPax} guest(s). Add rooms, upgrade occupancy, or add extra beds.`,
    });
  }

  const accRule =
    ctx.accommodations.find((a) => a.code === input.accommodationCategoryCode) ??
    DEFAULT_ACCOMMODATIONS[1];

  const baseRoomRateDec = new Decimal(accRule.ratePerNight);
  const isRoomRateOverridden =
    input.roomRateOverride !== undefined && input.roomRateOverride !== null;
  if (isRoomRateOverridden && input.roomRateOverride! < 0) {
    errors.push({ field: "roomRateOverride", message: "Room rate cannot be negative." });
  }
  const appliedRoomRateDec = isRoomRateOverridden
    ? new Decimal(Math.max(0, input.roomRateOverride!))
    : baseRoomRateDec;

  if (isRoomRateOverridden) {
    warnings.push("Manual accommodation rate override applied.");
  }

  const effectiveNights = Math.max(0, nights);
  const effectiveDays = Math.max(0, days);

  const accommodationCostDec = appliedRoomRateDec
    .times(Math.max(0, roomCount))
    .times(effectiveNights);

  // Meal plan delta (per room per night, configurable in admin; default 0)
  const mealDeltaValue =
    input.mealPlan === "EP"
      ? accRule.mealPlanEpDelta
      : input.mealPlan === "CP"
        ? accRule.mealPlanCpDelta
        : input.mealPlan === "MAP"
          ? accRule.mealPlanMapDelta
          : accRule.mealPlanApDelta;
  const mealPlanCostDec = new Decimal(mealDeltaValue)
    .times(Math.max(0, roomCount))
    .times(effectiveNights);

  const baseExtraBedRateDec = new Decimal(accRule.extraBedRate);
  const isExtraBedOverridden =
    input.extraBedRateOverride !== undefined && input.extraBedRateOverride !== null;
  if (isExtraBedOverridden && input.extraBedRateOverride! < 0) {
    errors.push({ field: "extraBedRateOverride", message: "Extra bed rate cannot be negative." });
  }
  const appliedExtraBedRateDec = isExtraBedOverridden
    ? new Decimal(Math.max(0, input.extraBedRateOverride!))
    : baseExtraBedRateDec;

  const extraBedCostDec = appliedExtraBedRateDec
    .times(Math.max(0, extraBeds))
    .times(effectiveNights);

  // Vehicle validation & calculation (optional for accommodation-only quotes)
  const includeTransport = input.includeTransport !== false;
  const vehRule =
    ctx.vehicles.find((v) => v.code === input.vehicleCategoryCode) ?? DEFAULT_VEHICLES[1];
  const vehicleCount = includeTransport ? Math.floor(Number(input.vehicleCount) || 0) : 0;
  if (includeTransport && vehicleCount < 1) {
    errors.push({ field: "vehicleCount", message: "At least 1 vehicle is required." });
  }

  const totalVehicleCapacity = vehRule.capacity * Math.max(0, vehicleCount);
  if (includeTransport && vehicleCount >= 1 && totalPax >= 1 && totalVehicleCapacity < totalPax) {
    errors.push({
      field: "vehicleCount",
      message: `Insufficient vehicle capacity: ${vehicleCount} × ${vehRule.name} holds ${totalVehicleCapacity} guest(s), need ${totalPax}.`,
    });
  }

  const recommendation = recommendVehicleForPax(totalPax, ctx.vehicles);

  // Regional surcharge based strictly on selected state(s)
  const matchingSurchargeRules = includeTransport
    ? ctx.regionalSurcharges.filter(
        (r) =>
          r.isActive &&
          cleanStates.some((s) => s.toLowerCase() === r.stateName.trim().toLowerCase())
      )
    : [];
  const highestSurchargeRule = matchingSurchargeRules.reduce<RegionalSurchargeRuleInput | null>(
    (best, r) => (!best || r.surchargePercent > best.surchargePercent ? r : best),
    null
  );

  const isVehicleRateOverridden =
    includeTransport &&
    input.vehicleRateOverride !== undefined &&
    input.vehicleRateOverride !== null;
  if (isVehicleRateOverridden && input.vehicleRateOverride! < 0) {
    errors.push({ field: "vehicleRateOverride", message: "Vehicle rate cannot be negative." });
  }

  const baseVehicleDailyRateDec = !includeTransport
    ? new Decimal(0)
    : isVehicleRateOverridden
      ? new Decimal(Math.max(0, input.vehicleRateOverride!))
      : new Decimal(vehRule.dailyRate);

  const shouldApplyRegionalSurcharge =
    highestSurchargeRule !== null &&
    !(isVehicleRateOverridden && input.overrideIncludesRegionalSurcharge === true);

  const regionalSurchargePercentDec = shouldApplyRegionalSurcharge
    ? new Decimal(highestSurchargeRule!.surchargePercent)
    : new Decimal(0);

  const adjustedVehicleDailyRateDec = shouldApplyRegionalSurcharge
    ? baseVehicleDailyRateDec.times(new Decimal(1).plus(regionalSurchargePercentDec.div(100)))
    : baseVehicleDailyRateDec;

  const regionalSurchargePerVehicleDayDec = adjustedVehicleDailyRateDec.minus(
    baseVehicleDailyRateDec
  );

  const regionalSurchargeAmountDec = regionalSurchargePerVehicleDayDec
    .times(Math.max(0, vehicleCount))
    .times(effectiveDays);

  const transportCostDec = adjustedVehicleDailyRateDec
    .times(Math.max(0, vehicleCount))
    .times(effectiveDays);

  if (highestSurchargeRule) {
    if (shouldApplyRegionalSurcharge) {
      warnings.push(
        `Regional surcharge of ${highestSurchargeRule.surchargePercent}% applied for ${matchingSurchargeRules
          .map((r) => r.stateName)
          .join(", ")}.`
      );
    } else {
      warnings.push(
        `Manual vehicle rate override marked as already including regional surcharge for ${matchingSurchargeRules
          .map((r) => r.stateName)
          .join(", ")}.`
      );
    }
  }
  if (isVehicleRateOverridden) {
    warnings.push("Manual vehicle rate override applied.");
  }

  // Additional costs
  let additionalMarkupEligibleDec = new Decimal(0);
  let additionalNonMarkupDec = new Decimal(0);
  const additionalCostItems: CalculatedAdditionalCostItem[] = [];

  for (const item of input.additionalCosts) {
    const unitPrice = Number(item.unitPrice) || 0;
    const quantity = Number(item.quantity) || 0;
    if (unitPrice < 0 || quantity < 0) {
      errors.push({
        field: "additionalCosts",
        message: `Additional cost "${item.name || "Item"}" cannot have negative price or quantity.`,
      });
    }

    let computedUnits = Math.max(0, quantity);
    switch (item.chargingMethod) {
      case "PER_PERSON":
        computedUnits = totalPax * Math.max(0, quantity) * (item.unitsDuration ?? 1);
        break;
      case "PER_ROOM":
        computedUnits = Math.max(0, roomCount) * Math.max(0, quantity) * (item.unitsDuration ?? 1);
        break;
      case "PER_VEHICLE":
        computedUnits = Math.max(0, vehicleCount) * Math.max(0, quantity) * (item.unitsDuration ?? 1);
        break;
      case "PER_DAY":
        computedUnits = effectiveDays * Math.max(0, quantity);
        break;
      case "PER_NIGHT":
        computedUnits = effectiveNights * Math.max(0, quantity);
        break;
      case "FIXED":
        computedUnits = Math.max(0, quantity);
        break;
    }

    const totalDec = new Decimal(Math.max(0, unitPrice)).times(computedUnits);
    if (item.includeInMarkup) {
      additionalMarkupEligibleDec = additionalMarkupEligibleDec.plus(totalDec);
    } else {
      additionalNonMarkupDec = additionalNonMarkupDec.plus(totalDec);
    }

    additionalCostItems.push({
      ...item,
      computedUnits,
      totalAmount: round2(totalDec),
    });
  }

  const additionalCostTotalDec = additionalMarkupEligibleDec.plus(additionalNonMarkupDec);

  // Blackout evaluation (independent from regional vehicle surcharge)
  const blackoutEval = evaluateBlackoutRules({
    checkInDate: input.checkInDate,
    checkOutDate: input.checkOutDate,
    states: cleanStates,
    destinations: cleanDestinations,
    rules: ctx.blackoutRules,
  });

  const appliedMarkupPercentDec = blackoutEval.isBlackoutApplied
    ? new Decimal(
        Math.max(blackoutEval.highestMarkupPercent ?? ctx.blackoutMarkupPercent, ctx.regularMarkupPercent)
      )
    : new Decimal(ctx.regularMarkupPercent);

  if (blackoutEval.isBlackoutApplied) {
    warnings.push(
      `Peak blackout pricing (${appliedMarkupPercentDec.toFixed(0)}% markup) applied: ${blackoutEval.matchedRules
        .map((r) => r.name)
        .join("; ")}.`
    );
  }

  const appliedMultiplierDec = new Decimal(1).plus(appliedMarkupPercentDec.div(100));

  const markupEligibleCostDec = accommodationCostDec
    .plus(mealPlanCostDec)
    .plus(extraBedCostDec)
    .plus(transportCostDec)
    .plus(additionalMarkupEligibleDec);

  const nonMarkupCostDec = additionalNonMarkupDec;
  const internalCostDec = markupEligibleCostDec.plus(nonMarkupCostDec);

  const grossQuotationDec = markupEligibleCostDec
    .times(appliedMultiplierDec)
    .plus(nonMarkupCostDec);

  const markupAmountDec = grossQuotationDec.minus(internalCostDec);

  // Discount validation & calculation
  const rawDiscountValue = Number(input.discountValue) || 0;
  if (rawDiscountValue < 0) {
    errors.push({ field: "discountValue", message: "Discount cannot be negative." });
  }

  let discountAmountDec = new Decimal(0);
  if (input.discountType === "FIXED") {
    discountAmountDec = new Decimal(Math.max(0, rawDiscountValue));
  } else if (input.discountType === "PERCENTAGE") {
    if (rawDiscountValue > 100) {
      errors.push({ field: "discountValue", message: "Percentage discount cannot exceed 100%." });
    }
    discountAmountDec = grossQuotationDec.times(Math.max(0, rawDiscountValue)).div(100);
  }

  if (discountAmountDec.gt(grossQuotationDec)) {
    errors.push({
      field: "discountValue",
      message: "Discount cannot exceed the gross quotation amount.",
    });
  }

  const safeDiscountDec = discountAmountDec.gt(grossQuotationDec)
    ? grossQuotationDec
    : discountAmountDec;

  const netQuotationDec = grossQuotationDec.minus(safeDiscountDec);
  const requiresAdminApprovalForDiscount =
    netQuotationDec.lt(internalCostDec) && internalCostDec.gt(0);

  if (requiresAdminApprovalForDiscount) {
    warnings.push(
      "Discount reduces net quotation below internal cost. Administrator approval is required."
    );
  }

  const gstPercentDec = new Decimal(ctx.gstPercent);
  const gstAmountDec = netQuotationDec.times(gstPercentDec).div(100);
  const finalPayableDec = netQuotationDec.plus(gstAmountDec);

  const paxDivisor = totalPax > 0 ? new Decimal(totalPax) : new Decimal(1);
  const perPersonCostDec = netQuotationDec.div(paxDivisor);
  const perPersonWithGstDec = finalPayableDec.div(paxDivisor);

  const grossProfitDec = netQuotationDec.minus(internalCostDec);
  const grossProfitMarginDec = netQuotationDec.gt(0)
    ? grossProfitDec.div(netQuotationDec).times(100)
    : new Decimal(0);
  const actualMarkupPercentDec = internalCostDec.gt(0)
    ? grossProfitDec.div(internalCostDec).times(100)
    : new Decimal(0);

  return {
    valid: errors.length === 0,
    errors,
    warnings,

    totalPax,
    nights: effectiveNights,
    days: effectiveDays,
    isMultiState,
    isSpecialDestination,
    specialDestinationNotes,

    recommendedVehicleCode: recommendation.code,
    recommendedVehicleLabel: recommendation.label,
    totalVehicleCapacity,
    totalRoomCapacity,

    accommodationCategoryName: accRule.name,
    baseRoomRate: round2(baseRoomRateDec),
    appliedRoomRate: round2(appliedRoomRateDec),
    isRoomRateOverridden,
    accommodationCost: round2(accommodationCostDec),
    mealPlanDeltaPerRoomNight: round2(new Decimal(mealDeltaValue)),
    mealPlanCost: round2(mealPlanCostDec),
    baseExtraBedRate: round2(baseExtraBedRateDec),
    appliedExtraBedRate: round2(appliedExtraBedRateDec),
    extraBedCost: round2(extraBedCostDec),

    vehicleCategoryName: vehRule.name,
    vehicleCapacity: vehRule.capacity,
    baseVehicleDailyRate: round2(baseVehicleDailyRateDec),
    isVehicleRateOverridden,
    isRegionalSurchargeApplied: shouldApplyRegionalSurcharge,
    regionalSurchargePercent: round2(regionalSurchargePercentDec),
    regionalSurchargeStates: matchingSurchargeRules.map((r) => r.stateName),
    regionalSurchargePerVehicleDay: round2(regionalSurchargePerVehicleDayDec),
    adjustedVehicleDailyRate: round2(adjustedVehicleDailyRateDec),
    regionalSurchargeAmount: round2(regionalSurchargeAmountDec),
    transportCost: round2(transportCostDec),

    additionalCostItems,
    additionalCostsMarkupEligible: round2(additionalMarkupEligibleDec),
    additionalCostsNonMarkup: round2(additionalNonMarkupDec),
    additionalCostTotal: round2(additionalCostTotalDec),

    markupEligibleCost: round2(markupEligibleCostDec),
    nonMarkupCost: round2(nonMarkupCostDec),
    internalCost: round2(internalCostDec),

    isBlackoutApplied: blackoutEval.isBlackoutApplied,
    blackoutRuleNames: blackoutEval.matchedRules.map((r) => r.name),
    appliedMarkupPercent: round2(appliedMarkupPercentDec),
    appliedMultiplier: appliedMultiplierDec.toNumber(),
    markupAmount: round2(markupAmountDec),
    grossQuotation: round2(grossQuotationDec),

    discountType: input.discountType,
    discountValue: round2(new Decimal(Math.max(0, rawDiscountValue))),
    discountAmount: round2(safeDiscountDec),
    requiresAdminApprovalForDiscount,
    netQuotation: round2(netQuotationDec),
    gstPercent: round2(gstPercentDec),
    gstAmount: round2(gstAmountDec),
    finalPayable: round2(finalPayableDec),

    perPersonCost: round2(perPersonCostDec),
    perPersonWithGst: round2(perPersonWithGstDec),
    grossProfit: round2(grossProfitDec),
    grossProfitMargin: round2(grossProfitMarginDec),
    actualMarkupPercent: round2(actualMarkupPercentDec),
  };
}
