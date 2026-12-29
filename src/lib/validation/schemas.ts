import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export const createUserSchema = z.object({
  name: z.string().trim().min(2, "Name is required.").max(120),
  email: z.string().trim().email("Valid email is required."),
  phone: z.string().trim().max(25).optional().nullable(),
  password: z.string().min(10, "Password must be at least 10 characters."),
  role: z.enum(["SUPER_ADMIN", "MANAGER", "SALES_EXECUTIVE"]),
  maxDiscountPercent: z.coerce.number().min(0).max(100).default(5),
  maxRateOverridePercent: z.coerce.number().min(0).max(100).default(0),
});

export const updateUserSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(25).optional().nullable(),
  role: z.enum(["SUPER_ADMIN", "MANAGER", "SALES_EXECUTIVE"]).optional(),
  isActive: z.boolean().optional(),
  maxDiscountPercent: z.coerce.number().min(0).max(100).optional(),
  maxRateOverridePercent: z.coerce.number().min(0).max(100).optional(),
  password: z.string().min(10).optional(),
});

export const additionalCostItemSchema = z.object({
  id: z.string(),
  name: z.string().trim().min(1, "Item name is required.").max(120),
  unitPrice: z.coerce.number().min(0, "Unit price cannot be negative."),
  quantity: z.coerce.number().min(0, "Quantity cannot be negative."),
  unitsDuration: z.coerce.number().min(1).optional(),
  chargingMethod: z.enum(["PER_PERSON", "PER_ROOM", "PER_VEHICLE", "PER_DAY", "PER_NIGHT", "FIXED"]),
  includeInMarkup: z.boolean(),
});

export const transportInclusionsSchema = z.object({
  driverAllowance: z.boolean().default(true),
  toll: z.boolean().default(true),
  parking: z.boolean().default(true),
  fuel: z.boolean().default(true),
  interstateTaxes: z.boolean().default(false),
});

export const stayDayItemSchema = z.object({
  id: z.string().optional(),
  stayDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid stay date."),
  destination: z.string().trim().max(160).default(""),
  propertyName: z.string().trim().max(180).default(""),
  roomType: z.string().trim().max(120).default(""),
  notes: z.string().trim().max(400).optional().nullable(),
});

export const masterStayDataCreateSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("destination"),
    name: z.string().trim().min(2, "Destination name is required.").max(160),
    stateName: z.string().trim().max(120).optional().nullable(),
  }),
  z.object({
    type: z.literal("property"),
    name: z.string().trim().min(2, "Hotel / property name is required.").max(180),
    destinationName: z.string().trim().max(160).optional().default(""),
    defaultRoomType: z.string().trim().max(120).optional().nullable(),
  }),
  z.object({
    type: z.literal("roomType"),
    name: z.string().trim().min(2, "Room type name is required.").max(120),
  }),
]);

export const quotationPayloadSchema = z.object({
  guestName: z.string().trim().min(2, "Guest name is required.").max(160),
  countryCode: z.string().trim().min(2).max(6).default("+91"),
  whatsappNumber: z.string().trim().min(5, "WhatsApp number is required.").max(30),
  guestEmail: z.string().trim().email("Enter a valid email address.").optional().or(z.literal("")),
  adults: z.coerce.number().int().min(1, "At least 1 adult is required.").max(200),
  children: z.coerce.number().int().min(0).max(100).default(0),
  childAges: z.array(z.coerce.number().int().min(0).max(17)).default([]),

  destinations: z.array(z.string().trim().min(1)).min(1, "At least one destination is required."),
  states: z.array(z.string().trim().min(1)).min(1, "State / UT selection is required."),
  pickupPoint: z.string().trim().min(1, "Pickup point is required.").max(160),
  dropPoint: z.string().trim().min(1, "Drop point is required.").max(160),
  samePickupDrop: z.boolean().default(true),
  checkInDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid check-in date."),
  checkOutDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid check-out date."),
  nights: z.coerce.number().int().min(1),
  days: z.coerce.number().int().min(2),

  roomCount: z.coerce.number().int().min(1),
  occupancyType: z.enum(["SINGLE", "DOUBLE", "TRIPLE", "MIXED"]),
  singleRooms: z.coerce.number().int().min(0).default(0),
  doubleRooms: z.coerce.number().int().min(0).default(1),
  tripleRooms: z.coerce.number().int().min(0).default(0),
  accommodationCategoryCode: z.string().trim().min(1),
  roomRateOverride: z.coerce.number().min(0).optional().nullable(),
  mealPlan: z.enum(["EP", "CP", "MAP", "AP"]).default("CP"),
  roomType: z.string().trim().min(1).default("AC"),
  extraBeds: z.coerce.number().int().min(0).default(0),
  extraBedRateOverride: z.coerce.number().min(0).optional().nullable(),

  vehicleCategoryCode: z.string().trim().min(1),
  vehicleCount: z.coerce.number().int().min(1),
  vehicleRateOverride: z.coerce.number().min(0).optional().nullable(),
  overrideIncludesRegionalSurcharge: z.boolean().optional().default(false),
  vehicleType: z.string().trim().min(1).default("AC"),
  transportInclusions: transportInclusionsSchema.default({
    driverAllowance: true,
    toll: true,
    parking: true,
    fuel: true,
    interstateTaxes: false,
  }),

  additionalCosts: z.array(additionalCostItemSchema).default([]),
  stayDays: z.array(stayDayItemSchema).default([]),
  discountType: z.enum(["NONE", "FIXED", "PERCENTAGE"]).default("NONE"),
  discountValue: z.coerce.number().min(0).default(0),

  validityHours: z.coerce.number().int().min(1).max(720).default(48),
  specialRemarks: z.string().max(2000).optional().nullable(),
  saveAsDraft: z.boolean().optional().default(false),
  overrideReason: z.string().max(500).optional().nullable(),
  parentQuotationId: z.string().optional().nullable(),
  duplicatedFromQuoteId: z.string().optional().nullable(),
});

export const updateStatusSchema = z.object({
  status: z.enum([
    "DRAFT",
    "SHARED",
    "UNDER_DISCUSSION",
    "REVISED",
    "ACCEPTED",
    "BOOKING_CONFIRMED",
    "LOST",
    "EXPIRED",
    "CANCELLED",
  ]),
});

export const blackoutRuleSchema = z.object({
  name: z.string().trim().min(2).max(160),
  isRecurringAnnual: z.boolean().default(false),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  startMonth: z.coerce.number().int().min(1).max(12).optional().nullable(),
  startDay: z.coerce.number().int().min(1).max(31).optional().nullable(),
  endMonth: z.coerce.number().int().min(1).max(12).optional().nullable(),
  endDay: z.coerce.number().int().min(1).max(31).optional().nullable(),
  applicableState: z.string().trim().max(120).optional().nullable(),
  applicableDestination: z.string().trim().max(120).optional().nullable(),
  markupPercent: z.coerce.number().min(0).max(200),
  isActive: z.boolean().default(true),
  notes: z.string().max(500).optional().nullable(),
});

export const pricingSettingsUpdateSchema = z.object({
  companyName: z.string().trim().min(2).max(120).optional(),
  logoPath: z.string().trim().min(1).max(255).optional(),
  regularMarkupPercent: z.coerce.number().min(0).max(200).optional(),
  blackoutMarkupPercent: z.coerce.number().min(0).max(200).optional(),
  gstPercent: z.coerce.number().min(0).max(50).optional(),
  cardChargePercent: z.coerce.number().min(0).max(20).optional(),
  maxDiscountPercent: z.coerce.number().min(0).max(100).optional(),
  defaultValidityHours: z.coerce.number().int().min(1).max(720).optional(),
  quoteIdPrefix: z.string().trim().min(2).max(10).optional(),
  contactNumbers: z.string().trim().min(5).max(160).optional(),
  termsUrl: z.string().trim().url().optional(),
  dataRetentionDays: z.coerce.number().int().min(30).max(3650).optional(),
  defaultInclusions: z.array(z.string()).optional(),
  defaultExclusions: z.array(z.string()).optional(),
  defaultNotes: z.array(z.string()).optional(),
});
