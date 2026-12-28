export interface AccommodationRuleInput {
  code: string;
  name: string;
  ratePerNight: number;
  extraBedRate: number;
  mealPlanEpDelta: number;
  mealPlanCpDelta: number;
  mealPlanMapDelta: number;
  mealPlanApDelta: number;
  defaultRoomType: string;
}

export interface VehicleRuleInput {
  code: string;
  name: string;
  capacity: number;
  dailyRate: number;
  defaultVehicleType: string;
}

export interface RegionalSurchargeRuleInput {
  stateName: string;
  surchargePercent: number;
  isActive: boolean;
}

export interface BlackoutRuleInput {
  id?: string;
  name: string;
  startDate?: string | null; // YYYY-MM-DD
  endDate?: string | null;   // YYYY-MM-DD
  startMonth?: number | null; // 1-12
  startDay?: number | null;   // 1-31
  endMonth?: number | null;   // 1-12
  endDay?: number | null;     // 1-31
  isRecurringAnnual: boolean;
  applicableState?: string | null;
  applicableDestination?: string | null;
  markupPercent: number;
  isActive: boolean;
}

export const DEFAULT_ACCOMMODATIONS: AccommodationRuleInput[] = [
  {
    code: "STANDARD",
    name: "Standard",
    ratePerNight: 1800,
    extraBedRate: 800,
    mealPlanEpDelta: 0,
    mealPlanCpDelta: 0,
    mealPlanMapDelta: 0,
    mealPlanApDelta: 0,
    defaultRoomType: "AC",
  },
  {
    code: "DELUXE",
    name: "Deluxe",
    ratePerNight: 3500,
    extraBedRate: 1200,
    mealPlanEpDelta: 0,
    mealPlanCpDelta: 0,
    mealPlanMapDelta: 0,
    mealPlanApDelta: 0,
    defaultRoomType: "AC",
  },
  {
    code: "PREMIUM",
    name: "Premium",
    ratePerNight: 5000,
    extraBedRate: 1800,
    mealPlanEpDelta: 0,
    mealPlanCpDelta: 0,
    mealPlanMapDelta: 0,
    mealPlanApDelta: 0,
    defaultRoomType: "AC",
  },
  {
    code: "ULTRA_PREMIUM",
    name: "Ultra Premium",
    ratePerNight: 7500,
    extraBedRate: 2500,
    mealPlanEpDelta: 0,
    mealPlanCpDelta: 0,
    mealPlanMapDelta: 0,
    mealPlanApDelta: 0,
    defaultRoomType: "AC",
  },
  {
    code: "LUXURY",
    name: "Luxury",
    ratePerNight: 10000,
    extraBedRate: 3500,
    mealPlanEpDelta: 0,
    mealPlanCpDelta: 0,
    mealPlanMapDelta: 0,
    mealPlanApDelta: 0,
    defaultRoomType: "AC",
  },
];

export const DEFAULT_VEHICLES: VehicleRuleInput[] = [
  { code: "ETIOS_DZIRE", name: "Etios / Dzire", capacity: 4, dailyRate: 3500, defaultVehicleType: "AC" },
  { code: "ERTIGA_BOLERO", name: "Ertiga / Bolero", capacity: 6, dailyRate: 5000, defaultVehicleType: "AC" },
  { code: "INNOVA_XYLO", name: "Innova / Xylo", capacity: 6, dailyRate: 6000, defaultVehicleType: "AC" },
  { code: "TRAVELLER_12", name: "Traveller 12+1", capacity: 12, dailyRate: 7000, defaultVehicleType: "AC" },
  { code: "TRAVELLER_17", name: "Traveller 17+1", capacity: 17, dailyRate: 9000, defaultVehicleType: "AC" },
];

export const DEFAULT_REGIONAL_SURCHARGES: RegionalSurchargeRuleInput[] = [
  { stateName: "Rajasthan", surchargePercent: 20, isActive: true },
  { stateName: "Gujarat", surchargePercent: 20, isActive: true },
  { stateName: "Ladakh", surchargePercent: 20, isActive: true },
];

export const DEFAULT_BLACKOUT_RULES: BlackoutRuleInput[] = [
  {
    name: "Year-End Peak Season (20 Dec – 5 Jan)",
    startMonth: 12,
    startDay: 20,
    endMonth: 1,
    endDay: 5,
    isRecurringAnnual: true,
    markupPercent: 35,
    isActive: true,
  },
];

export const DEFAULT_PRICING_SETTINGS = {
  companyName: "Ocean6 Holidays",
  logoPath: "/ocean6-logo.png",
  regularMarkupPercent: 25,
  blackoutMarkupPercent: 35,
  gstPercent: 5,
  cardChargePercent: 3,
  maxDiscountPercent: 15,
  defaultValidityHours: 48,
  quoteIdPrefix: "O6H",
  contactNumbers: "+91 98743 61951 / +91 98742 84569",
  termsUrl: "https://www.ocean6holidays.com/faqs",
  defaultInclusions: [
    "Assistance at nearest airport / railway station",
    "Selected accommodation category",
    "Selected room sharing arrangement",
    "Daily breakfast (when included in selected meal plan)",
    "Selected transportation as per itinerary",
    "Confirmed sightseeing as discussed",
    "Selected pickup and drop transfers",
  ],
  defaultExclusions: [
    "5% GST on total invoice amount",
    "3% card charges, if applicable",
    "Airfare / train fare / bus fare",
    "Entrance, monument, camera & activity fees",
    "Travel insurance",
    "Personal & contingency expenses",
    "Anything not specifically mentioned in inclusions",
  ],
  defaultNotes: [
    "This quotation is valid for 48 hours from the date and time of issue.",
    "All prices are subject to availability at the time of final confirmation.",
    "No accommodation or vehicle is currently blocked.",
    "Any change in travel dates, guest count, room category, or itinerary may revise the package cost.",
    "GST is applicable as stated above on the total invoice amount.",
  ],
};
