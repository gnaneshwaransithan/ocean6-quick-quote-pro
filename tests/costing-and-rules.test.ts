import { describe, expect, it } from "vitest";
import {
  calculateQuotation,
  DEFAULT_PRICING_CONTEXT,
  type QuoteCalculationInput,
} from "@/lib/costing/engine";
import {
  buildWhatsAppClickToChatUrl,
  formatOccupancyLabel,
  generateClientQuotationText,
} from "@/lib/costing/client-quote";
import { evaluateBlackoutRules } from "@/lib/costing/blackout";
import { normalizeWhatsAppNumber } from "@/lib/utils/phone";
import { sanitizeQuotationForRole } from "@/lib/auth/permissions";
import { generateQuotationPdfBuffer } from "@/lib/pdf/generator";
import { formatDateIN, formatINR } from "@/lib/utils/format";

function baseInput(overrides: Partial<QuoteCalculationInput> = {}): QuoteCalculationInput {
  return {
    adults: 4,
    children: 0,
    childAges: [],
    destinations: ["Darjeeling"],
    states: ["West Bengal"],
    pickupPoint: "Bagdogra Airport (IXB)",
    dropPoint: "Bagdogra Airport (IXB)",
    checkInDate: "2027-03-10",
    checkOutDate: "2027-03-12",
    roomCount: 2,
    occupancyType: "DOUBLE",
    accommodationCategoryCode: "DELUXE",
    mealPlan: "CP",
    roomType: "AC",
    extraBeds: 0,
    vehicleCategoryCode: "ERTIGA_BOLERO",
    vehicleCount: 1,
    vehicleType: "AC",
    additionalCosts: [],
    discountType: "NONE",
    discountValue: 0,
    referenceTodayISO: "2026-12-28",
    ...overrides,
  };
}

describe("Ocean6 Holidays – Quick Quote Pro Costing & Business Rules (All 25 Cases)", () => {
  it("Mandatory Section 13 verification: Darjeeling 2N/3D, 4 Pax, 2 Deluxe rooms, 1 Ertiga", () => {
    const res = calculateQuotation(baseInput(), DEFAULT_PRICING_CONTEXT);
    expect(res.valid).toBe(true);
    expect(res.nights).toBe(2);
    expect(res.days).toBe(3);
    expect(res.accommodationCost).toBe(14000);
    expect(res.transportCost).toBe(15000);
    expect(res.internalCost).toBe(29000);
    expect(res.appliedMarkupPercent).toBe(25);
    expect(res.markupAmount).toBe(7250);
    expect(res.grossQuotation).toBe(36250);
    expect(res.gstAmount).toBe(1812.5);
    expect(res.finalPayable).toBe(38062.5);
    expect(res.perPersonCost).toBe(9062.5);
    expect(res.perPersonWithGst).toBe(9515.63);
    expect(formatINR(res.finalPayable)).toBe("₹38,062.50");
  });

  it("Case 1: Regular markup (25%) for non-blackout dates", () => {
    const res = calculateQuotation(
      baseInput({ checkInDate: "2026-12-10", checkOutDate: "2026-12-15", referenceTodayISO: "2026-12-01" })
    );
    expect(res.isBlackoutApplied).toBe(false);
    expect(res.appliedMarkupPercent).toBe(25);
  });

  it("Case 2: Blackout markup (35%) when travel overlaps 20 Dec – 5 Jan", () => {
    const res = calculateQuotation(
      baseInput({ checkInDate: "2026-12-18", checkOutDate: "2026-12-22", referenceTodayISO: "2026-12-01" })
    );
    expect(res.isBlackoutApplied).toBe(true);
    expect(res.appliedMarkupPercent).toBe(35);
    // 4 nights deluxe * 2 rooms * 3500 = 28000; 5 days ertiga * 5000 = 25000; internal = 53000
    expect(res.internalCost).toBe(53000);
    expect(res.grossQuotation).toBe(71550);
  });

  it("Case 3: Rajasthan 20% regional vehicle surcharge (by state, not destination name)", () => {
    const res = calculateQuotation(
      baseInput({
        destinations: ["Jaipur"],
        states: ["Rajasthan"],
        vehicleCategoryCode: "ETIOS_DZIRE",
      })
    );
    expect(res.isRegionalSurchargeApplied).toBe(true);
    expect(res.baseVehicleDailyRate).toBe(3500);
    expect(res.adjustedVehicleDailyRate).toBe(4200);
    expect(res.transportCost).toBe(12600);
  });

  it("Case 4: Gujarat 20% regional vehicle surcharge", () => {
    const res = calculateQuotation(
      baseInput({
        destinations: ["Dwarka"],
        states: ["Gujarat"],
        vehicleCategoryCode: "INNOVA_XYLO",
      })
    );
    expect(res.isRegionalSurchargeApplied).toBe(true);
    expect(res.adjustedVehicleDailyRate).toBe(7200);
    expect(res.transportCost).toBe(21600);
  });

  it("Case 5: Ladakh 20% regional vehicle surcharge & special destination notice", () => {
    const res = calculateQuotation(
      baseInput({
        destinations: ["Leh"],
        states: ["Ladakh"],
        vehicleCategoryCode: "TRAVELLER_12",
      })
    );
    expect(res.isRegionalSurchargeApplied).toBe(true);
    expect(res.adjustedVehicleDailyRate).toBe(8400);
    expect(res.isSpecialDestination).toBe(true);
  });

  it("Case 6: Regional surcharge combined independently with blackout markup", () => {
    const res = calculateQuotation(
      baseInput({
        destinations: ["Udaipur"],
        states: ["Rajasthan"],
        checkInDate: "2026-12-25",
        checkOutDate: "2027-01-02",
        referenceTodayISO: "2026-12-01",
      })
    );
    expect(res.isRegionalSurchargeApplied).toBe(true);
    expect(res.isBlackoutApplied).toBe(true);
    expect(res.adjustedVehicleDailyRate).toBe(6000); // 5000 * 1.20
    expect(res.appliedMarkupPercent).toBe(35);
    // 8 nights * 2 rooms * 3500 = 56000; 9 days * 6000 = 54000; internal = 110000
    expect(res.internalCost).toBe(110000);
    expect(res.grossQuotation).toBe(148500);
  });

  it("Case 7: Multiple rooms (3 rooms, mixed occupancy)", () => {
    const res = calculateQuotation(
      baseInput({
        adults: 6,
        roomCount: 3,
        occupancyType: "MIXED",
        singleRooms: 1,
        doubleRooms: 1,
        tripleRooms: 1,
      })
    );
    expect(res.valid).toBe(true);
    expect(res.totalRoomCapacity).toBe(6);
    expect(res.accommodationCost).toBe(21000); // 3500 * 3 * 2
  });

  it("Case 8: Multiple vehicles for 18+ pax", () => {
    const res = calculateQuotation(
      baseInput({
        adults: 20,
        roomCount: 10,
        vehicleCategoryCode: "TRAVELLER_12",
        vehicleCount: 2,
      })
    );
    expect(res.valid).toBe(true);
    expect(res.totalVehicleCapacity).toBe(24);
    expect(res.transportCost).toBe(42000); // 7000 * 2 * 3
  });

  it("Case 9: Extra beds calculated by nights", () => {
    const res = calculateQuotation(
      baseInput({
        adults: 5,
        roomCount: 2,
        occupancyType: "DOUBLE",
        extraBeds: 1,
        extraBedRateOverride: 1000,
      })
    );
    expect(res.valid).toBe(true);
    expect(res.totalRoomCapacity).toBe(5);
    expect(res.extraBedCost).toBe(2000); // 1000 * 1 * 2
  });

  it("Case 10: Markup-inclusive additional costs", () => {
    const res = calculateQuotation(
      baseInput({
        additionalCosts: [
          {
            id: "1",
            name: "Safari Permit",
            unitPrice: 1000,
            quantity: 1,
            chargingMethod: "PER_PERSON",
            includeInMarkup: true,
          },
        ],
      })
    );
    expect(res.additionalCostsMarkupEligible).toBe(4000);
    expect(res.internalCost).toBe(33000);
    expect(res.grossQuotation).toBe(41250); // 33000 * 1.25
  });

  it("Case 11: Markup-exclusive additional costs", () => {
    const res = calculateQuotation(
      baseInput({
        additionalCosts: [
          {
            id: "2",
            name: "Ferry Pass-Through",
            unitPrice: 4000,
            quantity: 1,
            chargingMethod: "FIXED",
            includeInMarkup: false,
          },
        ],
      })
    );
    expect(res.additionalCostsNonMarkup).toBe(4000);
    expect(res.internalCost).toBe(33000);
    // (29000 * 1.25) + 4000 = 36250 + 4000 = 40250
    expect(res.grossQuotation).toBe(40250);
  });

  it("Case 12: Fixed and percentage discounts applied before GST + approval flag", () => {
    const fixed = calculateQuotation(
      baseInput({ discountType: "FIXED", discountValue: 1250 })
    );
    expect(fixed.netQuotation).toBe(35000);
    expect(fixed.gstAmount).toBe(1750);
    expect(fixed.finalPayable).toBe(36750);
    expect(fixed.requiresAdminApprovalForDiscount).toBe(false);

    const pctBelowCost = calculateQuotation(
      baseInput({ discountType: "PERCENTAGE", discountValue: 30 })
    );
    expect(pctBelowCost.requiresAdminApprovalForDiscount).toBe(true);
    expect(pctBelowCost.grossProfit).toBeLessThan(0);

    const excessive = calculateQuotation(
      baseInput({ discountType: "FIXED", discountValue: 50000 })
    );
    expect(excessive.valid).toBe(false);
  });

  it("Case 13: GST 5% rounding accuracy", () => {
    const res = calculateQuotation(baseInput());
    expect(res.gstPercent).toBe(5);
    expect(res.gstAmount).toBe(1812.5);
  });

  it("Case 14: Per-person pricing accuracy", () => {
    const res = calculateQuotation(baseInput());
    expect(res.perPersonCost).toBe(9062.5);
    expect(res.perPersonWithGst).toBe(9515.63);
  });

  it("Case 15: Invalid travel dates blocked", () => {
    const today = calculateQuotation(
      baseInput({ checkInDate: "2026-12-28", checkOutDate: "2026-12-30", referenceTodayISO: "2026-12-28" })
    );
    expect(today.valid).toBe(false);

    const sameDay = calculateQuotation(
      baseInput({ checkInDate: "2027-03-10", checkOutDate: "2027-03-10" })
    );
    expect(sameDay.valid).toBe(false);

    // Edit workflow allows past check-in dates while recalculating accurately
    const editPast = calculateQuotation(
      baseInput({
        checkInDate: "2026-12-20",
        checkOutDate: "2026-12-24",
        referenceTodayISO: "2026-12-29",
        allowPastCheckInDate: true,
      })
    );
    expect(editPast.valid).toBe(true);
    expect(editPast.nights).toBe(4);
    expect(editPast.days).toBe(5);
  });

  it("Case 16: Year-crossing blackout dates (3–8 Jan blackout, 6–10 Jan regular)", () => {
    const rules = DEFAULT_PRICING_CONTEXT.blackoutRules;
    const hit = evaluateBlackoutRules({
      checkInDate: "2027-01-03",
      checkOutDate: "2027-01-08",
      states: ["West Bengal"],
      destinations: ["Darjeeling"],
      rules,
    });
    expect(hit.isBlackoutApplied).toBe(true);

    const miss = evaluateBlackoutRules({
      checkInDate: "2027-01-06",
      checkOutDate: "2027-01-10",
      states: ["West Bengal"],
      destinations: ["Darjeeling"],
      rules,
    });
    expect(miss.isBlackoutApplied).toBe(false);
  });

  it("Case 17: Leap-year date handling (Feb 28 -> Mar 1 2028 = 2 nights)", () => {
    const res = calculateQuotation(
      baseInput({
        checkInDate: "2028-02-28",
        checkOutDate: "2028-03-01",
        referenceTodayISO: "2028-02-01",
      })
    );
    expect(res.valid).toBe(true);
    expect(res.nights).toBe(2);
    expect(res.days).toBe(3);
  });

  it("Case 18: Insufficient vehicle capacity blocked", () => {
    const res = calculateQuotation(
      baseInput({
        adults: 7,
        roomCount: 4,
        vehicleCategoryCode: "ERTIGA_BOLERO",
        vehicleCount: 1,
      })
    );
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.field === "vehicleCount")).toBe(true);
  });

  it("Case 19: Invalid room occupancy blocked", () => {
    const res = calculateQuotation(
      baseInput({
        adults: 5,
        roomCount: 2,
        occupancyType: "DOUBLE",
        extraBeds: 0,
      })
    );
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => e.field === "roomCount")).toBe(true);
  });

  it("Case 20: International WhatsApp phone validation & normalization", () => {
    const india = normalizeWhatsAppNumber("+91", "98743 61951");
    expect(india.valid).toBe(true);
    expect(india.e164).toBe("+919874361951");
    expect(india.digitsOnly).toBe("919874361951");

    const uae = normalizeWhatsAppNumber("+971", "50 123 4567");
    expect(uae.valid).toBe(true);
    expect(uae.e164).toBe("+971501234567");

    const invalid = normalizeWhatsAppNumber("+91", "123");
    expect(invalid.valid).toBe(false);
  });

  it("Case 21: WhatsApp formatting and encoding (no internal cost leakage)", () => {
    const msg = generateClientQuotationText(
      {
        quoteId: "O6H-2027-00001",
        quotationDate: "2027-01-10",
        guestName: "Rahul Sharma",
        destinations: ["Darjeeling"],
        states: ["West Bengal"],
        pickupPoint: "Bagdogra",
        dropPoint: "Bagdogra",
        checkInDate: "2027-03-10",
        checkOutDate: "2027-03-12",
        nights: 2,
        days: 3,
        adults: 4,
        children: 0,
        totalPax: 4,
        roomCount: 2,
        accommodationCategoryName: "Deluxe",
        roomType: "Non-AC",
        occupancyLabel: formatOccupancyLabel({ occupancyType: "DOUBLE" }),
        mealPlan: "CP",
        extraBeds: 0,
        vehicleCategoryName: "Ertiga / Bolero",
        vehicleCount: 1,
        vehicleType: "Non-AC",
        transportInclusions: {
          driverAllowance: true,
          toll: true,
          parking: true,
          fuel: true,
          interstateTaxes: false,
        },
        netQuotation: 36250,
        perPersonCost: 9062.5,
        gstPercent: 5,
        gstAmount: 1812.5,
        finalPayable: 38062.5,
        perPersonWithGst: 9515.63,
        validityHours: 48,
        contactNumbers: "+91 98743 61951 / +91 98742 84569",
        termsUrl: "https://www.ocean6holidays.com/faqs",
        cardChargePercent: 3,
      },
      true
    );

    expect(msg).toContain("*OCEAN6 HOLIDAYS*");
    expect(msg).toContain("Non-AC");
    expect(msg).not.toContain("Internal Cost");
    expect(msg).not.toContain("Gross Profit");
    expect(msg).not.toContain("Markup");
    const url = buildWhatsAppClickToChatUrl("919874361951", msg);
    expect(url.startsWith("https://wa.me/919874361951?text=")).toBe(true);
    expect(url).toContain(encodeURIComponent("O6H-2027-00001"));
  });

  it("Case 22: PDF generation returns valid PDF binary", async () => {
    const bytes = await generateQuotationPdfBuffer({
      quoteId: "O6H-2027-00001",
      quotationDate: "2027-01-10",
      guestName: "Rahul Sharma",
      destinations: ["Darjeeling"],
      states: ["West Bengal"],
      pickupPoint: "Bagdogra Airport",
      dropPoint: "Bagdogra Airport",
      checkInDate: "2027-03-10",
      checkOutDate: "2027-03-12",
      nights: 2,
      days: 3,
      adults: 4,
      children: 0,
      totalPax: 4,
      roomCount: 2,
      accommodationCategoryName: "Deluxe",
      roomType: "AC",
      occupancyLabel: "Double Sharing",
      mealPlan: "CP",
      extraBeds: 0,
      vehicleCategoryName: "Ertiga / Bolero",
      vehicleCount: 1,
      vehicleType: "AC",
      transportInclusions: {
        driverAllowance: true,
        toll: true,
        parking: true,
        fuel: true,
        interstateTaxes: false,
      },
      netQuotation: 36250,
      perPersonCost: 9062.5,
      gstPercent: 5,
      gstAmount: 1812.5,
      finalPayable: 38062.5,
      perPersonWithGst: 9515.63,
      specialRemarks: "Early check-in subject to hotel availability.",
      stayDays: [
        {
          dayNumber: 1,
          stayDate: "2027-01-05",
          destination: "Kochi",
          propertyName: "Grand Hyatt Kochi Bolgatty",
          roomType: "Deluxe Room",
          notes: "Arrival and local sightseeing.",
        },
        {
          dayNumber: 2,
          stayDate: "2027-01-06",
          destination: "Munnar",
          propertyName: "Munnar Resort",
          roomType: "Premium Room",
          notes: "Transfer from Kochi to Munnar.",
        },
        {
          dayNumber: 3,
          stayDate: "2027-01-07",
          destination: "Munnar",
          propertyName: "Munnar Resort",
          roomType: "Premium Room",
          notes: "Munnar sightseeing.",
        },
        {
          dayNumber: 4,
          stayDate: "2027-01-08",
          destination: "Thekkady",
          propertyName: "Thekkady Resort",
          roomType: "Deluxe Room",
          notes: "Transfer and sightseeing.",
        },
        {
          dayNumber: 5,
          stayDate: "2027-01-09",
          destination: "Thekkady",
          propertyName: "",
          roomType: "",
          notes: "Checkout and airport drop.",
        },
      ],
      validityHours: 48,
      contactNumbers: "+91 98743 61951 / +91 98742 84569",
      termsUrl: "https://www.ocean6holidays.com/faqs",
      cardChargePercent: 3,
    });
    expect(bytes.byteLength).toBeGreaterThan(1500);
    const header = new TextDecoder().decode(bytes.slice(0, 5));
    expect(header).toBe("%PDF-");
  });

  it("Case 23: Overlapping blackout rules pick highest markup (never combine)", () => {
    const evalRes = evaluateBlackoutRules({
      checkInDate: "2027-12-22",
      checkOutDate: "2027-12-26",
      states: ["West Bengal"],
      destinations: ["Darjeeling"],
      rules: [
        {
          name: "Year-End Peak",
          startMonth: 12,
          startDay: 20,
          endMonth: 1,
          endDay: 5,
          isRecurringAnnual: true,
          markupPercent: 35,
          isActive: true,
        },
        {
          name: "Christmas Special",
          startDate: "2027-12-24",
          endDate: "2027-12-26",
          isRecurringAnnual: false,
          markupPercent: 45,
          isActive: true,
        },
      ],
    });
    expect(evalRes.isBlackoutApplied).toBe(true);
    expect(evalRes.highestMarkupPercent).toBe(45);
    expect(evalRes.matchedRules).toHaveLength(2);
  });

  it("Case 24: Role-based sanitization strips confidential financials for SALES_EXECUTIVE", () => {
    const raw = {
      quoteId: "O6H-2027-00001",
      netQuotation: 36250,
      internalCost: 29000,
      grossProfit: 7250,
      appliedMarkupPercent: 25,
      grossProfitMargin: 20,
      costingSnapshot: { secret: true },
    };
    const salesView = sanitizeQuotationForRole(raw, "SALES_EXECUTIVE");
    expect(salesView.quoteId).toBe("O6H-2027-00001");
    expect(salesView.netQuotation).toBe(36250);
    expect("internalCost" in salesView).toBe(false);
    expect("grossProfit" in salesView).toBe(false);
    expect("appliedMarkupPercent" in salesView).toBe(false);
    expect("costingSnapshot" in salesView).toBe(false);

    const adminView = sanitizeQuotationForRole(raw, "SUPER_ADMIN");
    expect(adminView.internalCost).toBe(29000);
    expect(adminView.grossProfit).toBe(7250);
  });

  it("Case 25: Date formatting DD/MM/YYYY for India timezone", () => {
    expect(formatDateIN("2027-03-10")).toBe("10/03/2027");
    expect(formatDateIN("2028-02-29")).toBe("29/02/2028");
  });
});
