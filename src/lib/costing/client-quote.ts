import { MEAL_PLAN_LABELS } from "@/lib/constants/india";
import type { TransportInclusionsInput } from "@/lib/costing/engine";
import { formatDateIN, formatINR } from "@/lib/utils/format";

export interface StayDayEntry {
  dayNumber: number;
  stayDate: string; // YYYY-MM-DD (Check-in Date)
  checkOutDate?: string | null; // YYYY-MM-DD (Check-out Date)
  destination: string;
  propertyName: string;
  roomType: string;
  notes?: string | null;
}

export interface ClientQuotationPayload {
  quoteId: string;
  quotationDate: string | Date;
  guestName: string;
  destinations: string[];
  states: string[];
  pickupPoint: string;
  dropPoint: string;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  days: number;
  adults: number;
  children: number;
  totalPax: number;
  roomCount: number;
  accommodationCategoryName: string;
  roomType: string;
  occupancyLabel: string;
  mealPlan: string;
  extraBeds: number;
  vehicleCategoryName: string;
  vehicleCount: number;
  vehicleType: string;
  transportInclusions: TransportInclusionsInput;
  netQuotation: number;
  perPersonCost: number;
  gstPercent: number;
  gstAmount: number;
  finalPayable: number;
  perPersonWithGst: number;
  specialRemarks?: string | null;
  stayDays?: StayDayEntry[];
  validityHours: number;
  contactNumbers: string;
  termsUrl: string;
  cardChargePercent: number;
}

export function formatOccupancyLabel(params: {
  occupancyType: string;
  singleRooms?: number;
  doubleRooms?: number;
  tripleRooms?: number;
}): string {
  switch (params.occupancyType) {
    case "SINGLE":
      return "Single Sharing";
    case "DOUBLE":
      return "Double Sharing";
    case "TRIPLE":
      return "Triple Sharing";
    case "MIXED": {
      const parts: string[] = [];
      if ((params.singleRooms ?? 0) > 0) parts.push(`${params.singleRooms} Single`);
      if ((params.doubleRooms ?? 0) > 0) parts.push(`${params.doubleRooms} Double`);
      if ((params.tripleRooms ?? 0) > 0) parts.push(`${params.tripleRooms} Triple`);
      return parts.length > 0 ? `Mixed (${parts.join(", ")})` : "Mixed Occupancy";
    }
    default:
      return params.occupancyType;
  }
}

export function buildDynamicInclusionsAndExclusions(q: ClientQuotationPayload): {
  inclusions: string[];
  exclusions: string[];
  notes: string[];
} {
  const mealInfo = MEAL_PLAN_LABELS[q.mealPlan] ?? MEAL_PLAN_LABELS.CP;

  const inclusions: string[] = [
    `Assistance at nearest airport / railway station (${q.pickupPoint || "as specified"})`,
    `${q.roomCount} ${q.accommodationCategoryName} room(s) (${q.roomType}) for ${q.nights} night(s)`,
    `${q.occupancyLabel}${q.extraBeds > 0 ? ` + ${q.extraBeds} Extra Bed(s)` : ""}`,
  ];

  if (q.mealPlan === "AP") {
    inclusions.push("Daily Breakfast, Lunch & Dinner (AP)");
  } else if (q.mealPlan === "MAP") {
    inclusions.push("Daily Breakfast & Dinner (MAP)");
  } else if (mealInfo.includesBreakfast) {
    inclusions.push("Daily Breakfast (CP)");
  }

  const includedTransportItems: string[] = [];
  if (q.transportInclusions.driverAllowance) includedTransportItems.push("driver allowance");
  if (q.transportInclusions.toll) includedTransportItems.push("toll");
  if (q.transportInclusions.parking) includedTransportItems.push("parking");
  if (q.transportInclusions.fuel) includedTransportItems.push("fuel");
  if (q.transportInclusions.interstateTaxes) includedTransportItems.push("interstate taxes");

  const transportSuffix =
    includedTransportItems.length > 0
      ? ` (includes ${includedTransportItems.join(", ")})`
      : "";

  inclusions.push(
    `${q.vehicleCount} × ${q.vehicleCategoryName} (${q.vehicleType})${transportSuffix}`
  );
  inclusions.push("Confirmed sightseeing as per itinerary");
  inclusions.push(`Selected transfers (${q.pickupPoint} to ${q.dropPoint})`);

  const exclusions: string[] = [
    `${q.gstPercent}% GST on total invoice amount`,
    `${q.cardChargePercent}% card charges, if applicable`,
  ];

  if (q.mealPlan === "EP") {
    exclusions.push("All meals (accommodation only — EP)");
  }

  const excludedTransportItems: string[] = [];
  if (!q.transportInclusions.driverAllowance) excludedTransportItems.push("driver allowance");
  if (!q.transportInclusions.toll) excludedTransportItems.push("toll charges");
  if (!q.transportInclusions.parking) excludedTransportItems.push("parking fees");
  if (!q.transportInclusions.fuel) excludedTransportItems.push("fuel charges");
  if (!q.transportInclusions.interstateTaxes) excludedTransportItems.push("interstate taxes");

  if (excludedTransportItems.length > 0) {
    exclusions.push(`Transport extras: ${excludedTransportItems.join(", ")}`);
  }

  exclusions.push(
    "Airfare / train fare",
    "Entrance / activity / permit fees (unless specifically added)",
    "Travel insurance",
    "Contingency & personal expenses",
    "Anything not mentioned in inclusions"
  );

  const notes: string[] = [
    `Quote validity: ${q.validityHours} hours from issue date.`,
    "Prices are subject to availability at the time of booking confirmation.",
    "No accommodation or vehicle is currently blocked.",
    "Changes in travel dates, guests, room category or itinerary may affect pricing.",
    `${q.gstPercent}% GST is applicable on the total invoice amount as clearly stated above.`,
  ];

  return { inclusions, exclusions, notes };
}

/**
 * Generates clean, client-safe quotation text formatted for clipboard copy or WhatsApp Click-to-Chat.
 * NEVER includes internal cost, markup, profit, or supplier rates.
 */
export function generateClientQuotationText(
  q: ClientQuotationPayload,
  forWhatsApp = false
): string {
  const b = (text: string) => (forWhatsApp ? `*${text}*` : text);
  const { inclusions, exclusions, notes } = buildDynamicInclusionsAndExclusions(q);
  const mealInfo = MEAL_PLAN_LABELS[q.mealPlan] ?? MEAL_PLAN_LABELS.CP;

  const lines: string[] = [
    b("OCEAN6 HOLIDAYS"),
    b("CUSTOMISED HOLIDAY QUOTATION"),
    "",
    `${b("Quote Reference:")} ${q.quoteId}`,
    `${b("Quotation Date:")} ${formatDateIN(q.quotationDate)}`,
    "",
    `Dear ${q.guestName},`,
    "",
    "Greetings from Ocean6 Holidays!",
    "",
    "We are delighted to share your customised holiday package quotation.",
    "",
    b("TOUR DETAILS:"),
    `• Destination: ${q.destinations.join(", ")} (${q.states.join(", ")})`,
    `• Pickup Point: ${q.pickupPoint}`,
    `• Drop Point: ${q.dropPoint}`,
    `• Check-in: ${formatDateIN(q.checkInDate)}`,
    `• Check-out: ${formatDateIN(q.checkOutDate)}`,
    `• Duration: ${q.nights} Nights / ${q.days} Days`,
    `• Total Guests: ${q.totalPax} (${q.adults} Adult${q.adults > 1 ? "s" : ""}${q.children > 0 ? `, ${q.children} Child${q.children > 1 ? "ren" : ""}` : ""})`,
    `• Rooms: ${q.roomCount}${q.extraBeds > 0 ? ` + ${q.extraBeds} Extra Bed(s)` : ""}`,
    `• Accommodation Category: ${q.accommodationCategoryName} (${q.roomType})`,
    `• Room Occupancy: ${q.occupancyLabel}`,
    `• Meal Plan: ${mealInfo.label}`,
    `• Transportation: ${q.vehicleCategoryName} (${q.vehicleType})`,
    `• Number of Vehicles: ${q.vehicleCount}`,
  ];

  if (q.stayDays && q.stayDays.length > 0) {
    const monthsUpper = [
      "JAN", "FEB", "MAR", "APR", "MAY", "JUN",
      "JUL", "AUG", "SEP", "OCT", "NOV", "DEC",
    ];
    const fmtDayDate = (iso: string) => {
      const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim());
      if (!m) return formatDateIN(iso);
      return `${m[3]} ${monthsUpper[Number(m[2]) - 1] ?? m[2]} ${m[1]}`;
    };
    const orderedDays = [...q.stayDays].sort(
      (a, b) => a.stayDate.localeCompare(b.stayDate) || a.dayNumber - b.dayNumber
    );
    lines.push("", b("DAY-WISE TRAVEL & STAY ITINERARY"));
    orderedDays.forEach((sd, idx) => {
      const checkInLabel = fmtDayDate(sd.stayDate);
      const nextDateIso =
        sd.checkOutDate?.trim() ||
        orderedDays[idx + 1]?.stayDate ||
        q.checkOutDate;
      const hasRange =
        Boolean(nextDateIso) && nextDateIso.trim() !== sd.stayDate.trim();
      const heading = hasRange
        ? `${checkInLabel} - ${fmtDayDate(nextDateIso)}`
        : checkInLabel;
      lines.push("", b(heading));
      if (sd.destination?.trim()) lines.push(`• Destination: ${sd.destination.trim()}`);
      if (sd.propertyName?.trim()) lines.push(`• Hotel: ${sd.propertyName.trim()}`);
      if (sd.roomType?.trim()) lines.push(`• Room: ${sd.roomType.trim()}`);
      if (sd.notes?.trim()) lines.push(`• Plan: ${sd.notes.trim()}`);
    });
  }

  lines.push(
    "",
    b("PACKAGE COST:"),
    `• Total Package Cost: ${formatINR(q.netQuotation)}`,
    `• Per Person Cost: ${formatINR(q.perPersonCost)}`,
    `• GST Amount (${q.gstPercent}%): ${formatINR(q.gstAmount)}`,
    `• Total Payable Including GST: ${b(formatINR(q.finalPayable))}`,
    `• Per Person (Incl. GST): ${formatINR(q.perPersonWithGst)}`,
    "",
    b("TOUR INCLUDES:"),
    ...inclusions.map((i) => `• ${i}`),
    "",
    b("TOUR EXCLUDES:"),
    ...exclusions.map((e) => `• ${e}`)
  );

  if (q.specialRemarks && q.specialRemarks.trim().length > 0) {
    lines.push("", b("SPECIAL REMARKS:"), q.specialRemarks.trim());
  }

  lines.push(
    "",
    b("IMPORTANT NOTES:"),
    ...notes.map((n) => `• ${n}`),
    "",
    b("CONTACT:"),
    q.contactNumbers,
    "",
    b("TERMS:"),
    q.termsUrl
  );

  return lines.join("\n");
}

export function buildWhatsAppClickToChatUrl(
  phoneDigitsOnly: string,
  messageText: string
): string {
  const cleanDigits = phoneDigitsOnly.replace(/[^\d]/g, "");
  return `https://wa.me/${cleanDigits}?text=${encodeURIComponent(messageText)}`;
}
