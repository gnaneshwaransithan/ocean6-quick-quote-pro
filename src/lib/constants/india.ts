export const INDIAN_STATES_AND_UTS = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
] as const;

export type IndianStateOrUT = (typeof INDIAN_STATES_AND_UTS)[number];

export const SPECIAL_DESTINATIONS: ReadonlyArray<{
  destinationName: string;
  stateName: IndianStateOrUT;
  notes: string;
  suggestedPermits: string;
}> = [
  {
    destinationName: "Ladakh",
    stateName: "Ladakh",
    notes: "High-altitude destination. Local taxi union rules apply; verify acclimatisation schedule and oxygen support.",
    suggestedPermits: "Inner Line Permit (ILP) / Ladakh Green Fee",
  },
  {
    destinationName: "Sikkim",
    stateName: "Sikkim",
    notes: "Permit restrictions apply for border areas and foreign nationals. Verify vehicle eligibility.",
    suggestedPermits: "Restricted Area Permit (RAP) where applicable",
  },
  {
    destinationName: "North Sikkim",
    stateName: "Sikkim",
    notes: "Lachung / Lachen / Yumthang require Protected Area Permits and specific hill vehicles.",
    suggestedPermits: "North Sikkim Protected Area Permit (PAP)",
  },
  {
    destinationName: "Spiti Valley",
    stateName: "Himachal Pradesh",
    notes: "Remote mountain circuit with seasonal road closures and limited premium inventory.",
    suggestedPermits: "Rohtang / Inner Line Permit for foreign nationals",
  },
  {
    destinationName: "Arunachal Pradesh",
    stateName: "Arunachal Pradesh",
    notes: "Mandatory Inner Line Permit for Indian nationals and PAP for foreign nationals.",
    suggestedPermits: "Arunachal Pradesh ILP / PAP",
  },
  {
    destinationName: "Andaman and Nicobar Islands",
    stateName: "Andaman and Nicobar Islands",
    notes: "Ferry tickets between islands should be added as separate cost items and confirmed early.",
    suggestedPermits: "Restricted Area / Entry Permits for select islands",
  },
  {
    destinationName: "Lakshadweep",
    stateName: "Lakshadweep",
    notes: "Strict entry permit rules and limited accommodation capacity.",
    suggestedPermits: "Lakshadweep Entry Permit",
  },
  {
    destinationName: "Jim Corbett / Wildlife National Park",
    stateName: "Uttarakhand",
    notes: "Safari slots and naturalist guides are subject to forest department quota.",
    suggestedPermits: "Forest Safari Entry & Zone Permit",
  },
  {
    destinationName: "Kaziranga National Park",
    stateName: "Assam",
    notes: "Safari charges and camera fees vary by zone and nationality.",
    suggestedPermits: "Kaziranga Jeep / Elephant Safari Permit",
  },
  {
    destinationName: "Char Dham / Pilgrimage",
    stateName: "Uttarakhand",
    notes: "Pilgrimage registration, helicopter tickets, and peak season supplements apply.",
    suggestedPermits: "Yatra Biometric Registration",
  },
];

export const COUNTRY_DIAL_CODES = [
  { code: "+91", label: "India (+91)", iso: "IN" },
  { code: "+971", label: "UAE (+971)", iso: "AE" },
  { code: "+65", label: "Singapore (+65)", iso: "SG" },
  { code: "+60", label: "Malaysia (+60)", iso: "MY" },
  { code: "+44", label: "UK (+44)", iso: "GB" },
  { code: "+1", label: "USA / Canada (+1)", iso: "US" },
  { code: "+61", label: "Australia (+61)", iso: "AU" },
  { code: "+974", label: "Qatar (+974)", iso: "QA" },
  { code: "+968", label: "Oman (+968)", iso: "OM" },
  { code: "+966", label: "Saudi Arabia (+966)", iso: "SA" },
  { code: "+977", label: "Nepal (+977)", iso: "NP" },
  { code: "+880", label: "Bangladesh (+880)", iso: "BD" },
  { code: "+94", label: "Sri Lanka (+94)", iso: "LK" },
  { code: "+66", label: "Thailand (+66)", iso: "TH" },
] as const;

export const MEAL_PLAN_LABELS: Record<string, { short: string; label: string; includesBreakfast: boolean }> = {
  EP: { short: "EP", label: "EP — Accommodation Only", includesBreakfast: false },
  CP: { short: "CP", label: "CP — Breakfast Included", includesBreakfast: true },
  MAP: { short: "MAP", label: "MAP — Breakfast & Dinner", includesBreakfast: true },
  AP: { short: "AP", label: "AP — Breakfast, Lunch & Dinner", includesBreakfast: true },
};

export const QUOTATION_STATUS_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  SHARED: "Shared",
  UNDER_DISCUSSION: "Under Discussion",
  REVISED: "Revised",
  ACCEPTED: "Accepted",
  BOOKING_CONFIRMED: "Booking Confirmed",
  LOST: "Lost",
  EXPIRED: "Expired",
  CANCELLED: "Cancelled",
};

export const CHARGING_METHOD_LABELS: Record<string, string> = {
  PER_PERSON: "Per Person",
  PER_ROOM: "Per Room",
  PER_VEHICLE: "Per Vehicle",
  PER_DAY: "Per Day",
  PER_NIGHT: "Per Night",
  FIXED: "Fixed Package Cost",
};
