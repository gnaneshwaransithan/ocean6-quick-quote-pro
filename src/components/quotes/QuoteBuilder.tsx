"use client";

import React, { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BedDouble,
  Car,
  Check,
  Copy,
  Download,
  Eye,
  FilePlus2,
  MapPin,
  MessageCircle,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  User,
  X,
} from "lucide-react";
import {
  CHARGING_METHOD_LABELS,
  COUNTRY_DIAL_CODES,
  INDIAN_STATES_AND_UTS,
  MEAL_PLAN_LABELS,
} from "@/lib/constants/india";
import {
  detectDestinationSuggestions,
  detectUniqueStateForDestination,
} from "@/lib/constants/destination-lookup";
import {
  calculateQuotation,
  type AdditionalCostItemInput,
  type ChargingMethodInput,
  type DiscountTypeInput,
  type MealPlanInput,
  type OccupancyTypeInput,
  type PricingRuleContext,
  type TransportInclusionsInput,
} from "@/lib/costing/engine";
import {
  buildWhatsAppClickToChatUrl,
  formatOccupancyLabel,
  generateClientQuotationText,
  type ClientQuotationPayload,
} from "@/lib/costing/client-quote";
import {
  addDaysISO,
  cn,
  diffDaysISO,
  formatDateIN,
  formatINR,
  tomorrowISOInIST,
} from "@/lib/utils/format";
import { normalizeWhatsAppNumber } from "@/lib/utils/phone";
import {
  FieldLabel,
  inputClassName,
  SectionCard,
} from "@/components/ui/FormPrimitives";
import {
  DayWiseStayPlan,
  type StayDayDraft,
} from "@/components/quotes/DayWiseStayPlan";

export interface EditableQuotationData {
  id: string;
  quoteId: string;
  guestName: string;
  countryCode: string;
  whatsappNumber: string;
  guestEmail: string;
  adults: number;
  children: number;
  childAges: number[];
  destinations: string[];
  states: string[];
  pickupPoint: string;
  dropPoint: string;
  samePickupDrop: boolean;
  checkInDate: string;
  checkOutDate: string;
  roomCount: number;
  occupancyType: OccupancyTypeInput;
  singleRooms: number;
  doubleRooms: number;
  tripleRooms: number;
  accommodationCategoryCode: string;
  mealPlan: MealPlanInput;
  roomType: string;
  extraBeds: number;
  roomRateOverride: string;
  extraBedRateOverride: string;
  vehicleCategoryCode: string;
  vehicleCount: number;
  vehicleType: string;
  vehicleRateOverride: string;
  overrideIncludesRegionalSurcharge: boolean;
  overrideReason: string;
  transportInclusions: TransportInclusionsInput;
  additionalCosts: AdditionalCostItemInput[];
  stayDays: StayDayDraft[];
  discountType: DiscountTypeInput;
  discountValue: number;
  validityHours: number;
  specialRemarks: string;
}

interface BuilderProps {
  pricingConfig: PricingRuleContext & {
    companyName: string;
    logoPath: string;
    defaultValidityHours: number;
    contactNumbers: string;
    termsUrl: string;
  };
  userRole: "SUPER_ADMIN" | "MANAGER" | "SALES_EXECUTIVE";
  userName: string;
  initialQuote?: EditableQuotationData;
}

export function QuoteBuilder({ pricingConfig, userRole, initialQuote }: BuilderProps) {
  const router = useRouter();
  const isEditing = Boolean(initialQuote);
  const canSeeInternal = userRole === "SUPER_ADMIN" || userRole === "MANAGER";
  const canOverride = userRole === "SUPER_ADMIN" || userRole === "MANAGER";

  const defaultCheckIn = useMemo(() => tomorrowISOInIST(), []);
  const defaultCheckOut = useMemo(() => addDaysISO(tomorrowISOInIST(), 2), []);

  // Guest state
  const [guestName, setGuestName] = useState(initialQuote?.guestName ?? "");
  const [countryCode, setCountryCode] = useState(initialQuote?.countryCode ?? "+91");
  const [whatsappNumber, setWhatsappNumber] = useState(initialQuote?.whatsappNumber ?? "");
  const [guestEmail, setGuestEmail] = useState(initialQuote?.guestEmail ?? "");
  const [adults, setAdults] = useState(initialQuote?.adults ?? 2);
  const [children, setChildren] = useState(initialQuote?.children ?? 0);
  const [childAges, setChildAges] = useState<number[]>(initialQuote?.childAges ?? []);

  // Destination & Travel state
  const [destinationInput, setDestinationInput] = useState("");
  const [destinations, setDestinations] = useState<string[]>(initialQuote?.destinations ?? []);
  const [stateSearch, setStateSearch] = useState("");
  const [selectedStates, setSelectedStates] = useState<string[]>(initialQuote?.states ?? []);
  const [pickupPoint, setPickupPoint] = useState(initialQuote?.pickupPoint ?? "");
  const [dropPoint, setDropPoint] = useState(initialQuote?.dropPoint ?? "");
  const [samePickupDrop, setSamePickupDrop] = useState(initialQuote?.samePickupDrop ?? true);
  const [checkInDate, setCheckInDate] = useState(initialQuote?.checkInDate ?? defaultCheckIn);
  const [checkOutDate, setCheckOutDate] = useState(initialQuote?.checkOutDate ?? defaultCheckOut);

  // Accommodation state (manual selection required for new quotes)
  const [roomCount, setRoomCount] = useState(initialQuote?.roomCount ?? 1);
  const [occupancyType, setOccupancyType] = useState<OccupancyTypeInput | "">(
    initialQuote?.occupancyType ?? ""
  );
  const [singleRooms, setSingleRooms] = useState(initialQuote?.singleRooms ?? 0);
  const [doubleRooms, setDoubleRooms] = useState(initialQuote?.doubleRooms ?? 1);
  const [tripleRooms, setTripleRooms] = useState(initialQuote?.tripleRooms ?? 0);
  const [accommodationCategoryCode, setAccommodationCategoryCode] = useState(
    initialQuote?.accommodationCategoryCode ?? ""
  );
  const [mealPlan, setMealPlan] = useState<MealPlanInput | "">(initialQuote?.mealPlan ?? "");
  const [roomType, setRoomType] = useState(initialQuote?.roomType ?? "");
  const [extraBeds, setExtraBeds] = useState(initialQuote?.extraBeds ?? 0);
  const [roomRateOverride, setRoomRateOverride] = useState<string>(
    initialQuote?.roomRateOverride ?? ""
  );
  const [extraBedRateOverride, setExtraBedRateOverride] = useState<string>(
    initialQuote?.extraBedRateOverride ?? ""
  );

  // Transportation state (optional — tick checkbox to enable cab/vehicle costing)
  const [includeTransport, setIncludeTransport] = useState<boolean>(
    isEditing ? Boolean(initialQuote?.vehicleCategoryCode) : false
  );
  const [vehicleCategoryCode, setVehicleCategoryCode] = useState(
    initialQuote?.vehicleCategoryCode ?? ""
  );
  const [vehicleCount, setVehicleCount] = useState(initialQuote?.vehicleCount ?? 1);
  const [vehicleType, setVehicleType] = useState(initialQuote?.vehicleType ?? "");
  const [vehicleRateOverride, setVehicleRateOverride] = useState<string>(
    initialQuote?.vehicleRateOverride ?? ""
  );
  const [overrideIncludesRegionalSurcharge, setOverrideIncludesRegionalSurcharge] =
    useState(initialQuote?.overrideIncludesRegionalSurcharge ?? false);
  const [transportInclusions, setTransportInclusions] =
    useState<TransportInclusionsInput>(
      initialQuote?.transportInclusions ?? {
        driverAllowance: true,
        toll: true,
        parking: true,
        fuel: true,
        interstateTaxes: false,
      }
    );

  // Additional costs
  const [additionalCosts, setAdditionalCosts] = useState<AdditionalCostItemInput[]>(
    initialQuote?.additionalCosts ?? []
  );

  // Day-wise stay plan
  const [stayDays, setStayDays] = useState<StayDayDraft[]>(initialQuote?.stayDays ?? []);

  // Commercials
  const [discountType, setDiscountType] = useState<DiscountTypeInput>(
    initialQuote?.discountType ?? "NONE"
  );
  const [discountValue, setDiscountValue] = useState<number>(initialQuote?.discountValue ?? 0);
  const [validityHours, setValidityHours] = useState<number>(
    initialQuote?.validityHours ?? (pricingConfig.defaultValidityHours || 48)
  );
  const [specialRemarks, setSpecialRemarks] = useState(initialQuote?.specialRemarks ?? "");
  const [overrideReason, setOverrideReason] = useState(initialQuote?.overrideReason ?? "");

  // UI state
  const [activeTab, setActiveTab] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [hasEnteredPricing, setHasEnteredPricing] = useState<boolean>(isEditing);
  const [tabErrors, setTabErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [savedQuote, setSavedQuote] = useState<{ id: string; quoteId: string } | null>(
    initialQuote ? { id: initialQuote.id, quoteId: initialQuote.quoteId } : null
  );
  const [pendingShareLogId, setPendingShareLogId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error" | "info";
    message: string;
  } | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const effectiveDestinations = useMemo(() => {
    const list = [...destinations];
    if (destinationInput.trim()) list.push(destinationInput.trim());
    return Array.from(new Set(list));
  }, [destinations, destinationInput]);

  const phoneCheck = useMemo(
    () => normalizeWhatsAppNumber(countryCode, whatsappNumber),
    [countryCode, whatsappNumber]
  );

  const nights = useMemo(
    () => Math.max(0, diffDaysISO(checkInDate, checkOutDate)),
    [checkInDate, checkOutDate]
  );
  const days = nights > 0 ? nights + 1 : 0;

  const calculation = useMemo(() => {
    return calculateQuotation(
      {
        adults,
        children,
        childAges,
        destinations: effectiveDestinations,
        states: selectedStates,
        pickupPoint,
        dropPoint: samePickupDrop ? pickupPoint : dropPoint,
        checkInDate,
        checkOutDate,
        roomCount,
        occupancyType: (occupancyType || "DOUBLE") as OccupancyTypeInput,
        singleRooms,
        doubleRooms,
        tripleRooms,
        accommodationCategoryCode: accommodationCategoryCode || "DELUXE",
        roomRateOverride:
          canOverride && roomRateOverride.trim() !== ""
            ? Number(roomRateOverride)
            : null,
        mealPlan: (mealPlan || "CP") as MealPlanInput,
        roomType: roomType || "AC",
        extraBeds,
        extraBedRateOverride:
          canOverride && extraBedRateOverride.trim() !== ""
            ? Number(extraBedRateOverride)
            : null,
        vehicleCategoryCode: vehicleCategoryCode || "ETIOS_DZIRE",
        vehicleCount,
        vehicleRateOverride:
          canOverride && vehicleRateOverride.trim() !== ""
            ? Number(vehicleRateOverride)
            : null,
        overrideIncludesRegionalSurcharge,
        vehicleType: vehicleType || "AC",
        transportInclusions,
        additionalCosts,
        discountType,
        discountValue,
        allowPastCheckInDate: isEditing,
        includeTransport,
      },
      pricingConfig
    );
  }, [
    adults,
    children,
    childAges,
    effectiveDestinations,
    selectedStates,
    pickupPoint,
    dropPoint,
    samePickupDrop,
    checkInDate,
    checkOutDate,
    roomCount,
    occupancyType,
    singleRooms,
    doubleRooms,
    tripleRooms,
    accommodationCategoryCode,
    canOverride,
    roomRateOverride,
    mealPlan,
    roomType,
    extraBeds,
    extraBedRateOverride,
    includeTransport,
    vehicleCategoryCode,
    vehicleCount,
    vehicleRateOverride,
    overrideIncludesRegionalSurcharge,
    vehicleType,
    transportInclusions,
    additionalCosts,
    discountType,
    discountValue,
    isEditing,
    pricingConfig,
  ]);

  const pricingReady =
    hasEnteredPricing &&
    Boolean(accommodationCategoryCode) &&
    (!includeTransport || Boolean(vehicleCategoryCode));

  const filteredStates = useMemo(() => {
    const q = stateSearch.trim().toLowerCase();
    if (!q) return INDIAN_STATES_AND_UTS;
    return INDIAN_STATES_AND_UTS.filter((s) => s.toLowerCase().includes(q));
  }, [stateSearch]);

  const destinationSuggestions = useMemo(
    () => detectDestinationSuggestions(effectiveDestinations),
    [effectiveDestinations]
  );

  function clearTabError(key: string) {
    setTabErrors((prev) => {
      if (!(key in prev)) return prev;
      const copy = { ...prev };
      delete copy[key];
      return copy;
    });
  }

  function syncStayDaysToDates(
    prevDays: StayDayDraft[],
    nextCheckIn: string,
    nextCheckOut: string
  ): StayDayDraft[] {
    // Keep only entries explicitly added by the user, clamped within the new trip date range
    return prevDays
      .filter((d) => d.stayDate >= nextCheckIn && d.stayDate <= nextCheckOut)
      .map((d) => ({
        ...d,
        checkOutDate:
          d.checkOutDate && d.checkOutDate <= nextCheckOut
            ? d.checkOutDate >= d.stayDate
              ? d.checkOutDate
              : d.stayDate
            : d.stayDate <= nextCheckOut
              ? nextCheckOut
              : d.stayDate,
      }));
  }

  function handleChildrenChange(next: number) {
    const count = Math.max(0, Math.min(50, next));
    setChildren(count);
    setChildAges((prev) => {
      const copy = prev.slice(0, count);
      while (copy.length < count) copy.push(6);
      return copy;
    });
  }

  function handleNightsChange(nextNights: number) {
    const n = Math.max(1, nextNights);
    const nextOut = addDaysISO(checkInDate, n);
    setCheckOutDate(nextOut);
    clearTabError("checkOutDate");
    setStayDays((prev) =>
      prev.length > 0 ? syncStayDaysToDates(prev, checkInDate, nextOut) : prev
    );
  }

  function handleCheckInChange(nextDate: string) {
    setCheckInDate(nextDate);
    clearTabError("checkInDate");
    const nextOut =
      diffDaysISO(nextDate, checkOutDate) < 1
        ? addDaysISO(nextDate, Math.max(1, nights || 1))
        : checkOutDate;
    if (nextOut !== checkOutDate) {
      setCheckOutDate(nextOut);
      clearTabError("checkOutDate");
    }
    setStayDays((prev) =>
      prev.length > 0 ? syncStayDaysToDates(prev, nextDate, nextOut) : prev
    );
  }

  function handleCheckOutChange(nextDate: string) {
    setCheckOutDate(nextDate);
    clearTabError("checkOutDate");
    setStayDays((prev) =>
      prev.length > 0 ? syncStayDaysToDates(prev, checkInDate, nextDate) : prev
    );
  }

  function addDestinationTag() {
    const trimmed = destinationInput.trim();
    if (!trimmed) return;
    if (!destinations.includes(trimmed)) {
      setDestinations((prev) => [...prev, trimmed]);
    }
    clearTabError("destinations");

    // Automatically populate confident, unambiguous state for destination
    const detectedState = detectUniqueStateForDestination(trimmed);
    if (detectedState) {
      setSelectedStates((prev) =>
        prev.includes(detectedState) ? prev : [...prev, detectedState]
      );
      clearTabError("states");
    }
    setDestinationInput("");
  }

  function toggleState(st: string) {
    setSelectedStates((prev) => {
      const next = prev.includes(st) ? prev.filter((x) => x !== st) : [...prev, st];
      if (next.length > 0) clearTabError("states");
      return next;
    });
  }

  function validateTab(tabId: 1 | 2 | 3 | 4 | 5): {
    valid: boolean;
    errors: Record<string, string>;
    firstMessage: string | null;
    firstFieldId: string | null;
  } {
    const errors: Record<string, string> = {};
    let firstFieldId: string | null = null;
    const addErr = (key: string, msg: string, fieldId?: string) => {
      errors[key] = msg;
      if (!firstFieldId) firstFieldId = fieldId ?? key;
    };

    if (tabId === 1) {
      if (!guestName.trim()) {
        addErr("guestName", "Guest name is required.", "guestName");
      }
      if (!whatsappNumber.trim() || !phoneCheck.valid) {
        addErr(
          "whatsappNumber",
          phoneCheck.error ?? "Enter a valid WhatsApp number.",
          "whatsappNumber"
        );
      }
      if (adults < 1) {
        addErr("adults", "At least 1 adult is required.", "adults");
      }
      if (guestEmail.trim()) {
        const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail.trim());
        if (!emailOk) {
          addErr("guestEmail", "Enter a valid email address.", "guestEmail");
        }
      }
    } else if (tabId === 2) {
      if (effectiveDestinations.length === 0) {
        addErr("destinations", "Enter at least one destination.", "destInput");
      }
      if (selectedStates.length === 0) {
        addErr(
          "states",
          "Select at least one Indian State / UT.",
          "stateSearchInput"
        );
      }
      if (!pickupPoint.trim()) {
        addErr("pickupPoint", "Pickup point is required.", "pickupPoint");
      }
      if (!samePickupDrop && !dropPoint.trim()) {
        addErr("dropPoint", "Drop point is required.", "dropPoint");
      }
      if (!checkInDate) {
        addErr("checkInDate", "Check-in date is required.", "checkInDate");
      } else if (!isEditing && checkInDate < defaultCheckIn) {
        addErr(
          "checkInDate",
          "Check-in date must be tomorrow or later.",
          "checkInDate"
        );
      }
      if (!checkOutDate || diffDaysISO(checkInDate, checkOutDate) < 1) {
        addErr(
          "checkOutDate",
          "Check-out date must be after check-in date.",
          "checkOutDate"
        );
      }
    } else if (tabId === 3) {
      if (stayDays.length === 0) {
        addErr(
          "stayDaysIncomplete",
          "Click 'Add Day' to add at least one stay entry before continuing."
        );
      } else if (checkOutDate) {
        const latestCheckOut = stayDays.reduce((max, sd) => {
          const out = sd.checkOutDate || sd.stayDate;
          return out > max ? out : max;
        }, "");
        if (latestCheckOut < checkOutDate) {
          addErr(
            "stayDaysIncomplete",
            `Stay plan must cover up to your check-out date (${formatDateIN(checkOutDate)}). Currently covered up to ${formatDateIN(latestCheckOut)}. Click 'Add Day' to add the remaining stay.`
          );
        }
      }

      for (const sd of stayDays) {
        const out = sd.checkOutDate || sd.stayDate;
        if (!sd.stayDate) {
          addErr(
            `stayDay_${sd.id}_stayDate`,
            "Check-in date is required.",
            `stayDay_${sd.id}_stayDate`
          );
        } else if (sd.stayDate < checkInDate || sd.stayDate > checkOutDate) {
          addErr(
            `stayDay_${sd.id}_stayDate`,
            "Check-in must be within trip dates.",
            `stayDay_${sd.id}_stayDate`
          );
        }
        if (!out || out < sd.stayDate || out > checkOutDate) {
          addErr(
            `stayDay_${sd.id}_checkOutDate`,
            "Check-out must be between check-in and trip end date.",
            `stayDay_${sd.id}_checkOutDate`
          );
        }
        if (!sd.destination.trim()) {
          addErr(
            `stayDay_${sd.id}_destination`,
            "Destination is required.",
            `stayDay_${sd.id}_destination`
          );
        }
        if (!sd.propertyName.trim()) {
          addErr(
            `stayDay_${sd.id}_propertyName`,
            "Hotel / property is required.",
            `stayDay_${sd.id}_propertyName`
          );
        }
        if (!sd.roomType.trim()) {
          addErr(
            `stayDay_${sd.id}_roomType`,
            "Room type is required.",
            `stayDay_${sd.id}_roomType`
          );
        }
      }
    } else if (tabId === 4) {
      if (!accommodationCategoryCode) {
        addErr("accommodationCategoryCode", "Select an accommodation category.", "accCat");
      }
      if (roomCount < 1) {
        addErr("roomCount", "At least 1 room is required.", "roomCount");
      }
      if (!occupancyType) {
        addErr("occupancyType", "Select room occupancy.", "occupancy");
      }
      if (!mealPlan) {
        addErr("mealPlan", "Select a meal plan.", "mealPlan");
      }
      if (!roomType) {
        addErr("roomType", "Select a room type.", "roomType");
      }
      if (includeTransport) {
        if (!vehicleCategoryCode) {
          addErr("vehicleCategoryCode", "Select a vehicle category.", "vehCat");
        }
        if (vehicleCount < 1) {
          addErr("vehicleCount", "At least 1 vehicle is required.", "vehCount");
        }
        if (!vehicleType) {
          addErr("vehicleType", "Select a vehicle type.", "vehType");
        }
      }
      if (accommodationCategoryCode && (!includeTransport || vehicleCategoryCode)) {
        for (const e of calculation.errors) {
          if (/room|occupancy|vehicle|capacity/i.test(e.message)) {
            addErr(e.field || "transport", e.message);
          }
        }
      }
    }

    const keys = Object.keys(errors);
    return {
      valid: keys.length === 0,
      errors,
      firstMessage: keys.length > 0 ? errors[keys[0]] : null,
      firstFieldId,
    };
  }

  function goToTab(targetTab: 1 | 2 | 3 | 4 | 5) {
    // Allow freely revisiting previous tabs for editing
    if (targetTab <= activeTab) {
      setFeedback(null);
      setActiveTab(targetTab);
      return;
    }

    // Validate sequentially through every tab before the target
    for (let t = activeTab; t < targetTab; t++) {
      const tabToCheck = t as 1 | 2 | 3 | 4 | 5;
      const check = validateTab(tabToCheck);
      if (!check.valid) {
        setTabErrors(check.errors);
        setActiveTab(tabToCheck);
        setFeedback({
          type: "error",
          message:
            check.firstMessage ||
            `Please complete required fields in Step ${tabToCheck} before proceeding.`,
        });
        if (check.firstFieldId) {
          const fid = check.firstFieldId;
          requestAnimationFrame(() => {
            const el = document.getElementById(fid);
            if (el) {
              el.focus();
              el.scrollIntoView({ behavior: "smooth", block: "center" });
            }
          });
        }
        return;
      }
    }

    // Do NOT auto-populate stay entries; user clicks Add Day manually
    if (targetTab >= 4) {
      setHasEnteredPricing(true);
    }
    setTabErrors({});
    setFeedback(null);
    setActiveTab(targetTab);
  }

  function addAdditionalCostRow() {
    setAdditionalCosts((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        name: "",
        unitPrice: 0,
        quantity: 1,
        chargingMethod: "PER_PERSON",
        includeInMarkup: true,
      },
    ]);
  }

  function updateCostRow(id: string, patch: Partial<AdditionalCostItemInput>) {
    setAdditionalCosts((prev) =>
      prev.map((row) => (row.id === id ? { ...row, ...patch } : row))
    );
  }

  function removeCostRow(id: string) {
    setAdditionalCosts((prev) => prev.filter((row) => row.id !== id));
  }

  function buildClientPayload(quoteRef = "PREVIEW"): ClientQuotationPayload {
    return {
      quoteId: savedQuote?.quoteId ?? quoteRef,
      quotationDate: new Date(),
      guestName: guestName.trim() || "Valued Guest",
      destinations:
        effectiveDestinations.length > 0 ? effectiveDestinations : ["Destination"],
      states: selectedStates.length > 0 ? selectedStates : ["India"],
      pickupPoint: pickupPoint.trim() || "Nearest Airport / Railway Station",
      dropPoint: (samePickupDrop ? pickupPoint : dropPoint).trim() || "Nearest Airport / Railway Station",
      checkInDate,
      checkOutDate,
      nights: calculation.nights,
      days: calculation.days,
      adults,
      children,
      totalPax: calculation.totalPax,
      roomCount,
      accommodationCategoryName: calculation.accommodationCategoryName,
      roomType: roomType || "AC",
      occupancyLabel: formatOccupancyLabel({
        occupancyType: (occupancyType || "DOUBLE") as OccupancyTypeInput,
        singleRooms,
        doubleRooms,
        tripleRooms,
      }),
      mealPlan: (mealPlan || "CP") as MealPlanInput,
      extraBeds,
      vehicleCategoryName: calculation.vehicleCategoryName,
      vehicleCount,
      vehicleType: vehicleType || "AC",
      transportInclusions,
      netQuotation: calculation.netQuotation,
      perPersonCost: calculation.perPersonCost,
      gstPercent: calculation.gstPercent,
      gstAmount: calculation.gstAmount,
      finalPayable: calculation.finalPayable,
      perPersonWithGst: calculation.perPersonWithGst,
      specialRemarks: specialRemarks.trim() || null,
      stayDays: stayDays
        .filter(
          (sd) =>
            sd.stayDate &&
            (sd.destination.trim() ||
              sd.propertyName.trim() ||
              sd.roomType.trim() ||
              sd.notes?.trim())
        )
        .sort((a, b) => a.stayDate.localeCompare(b.stayDate))
        .map((sd, idx) => ({
          dayNumber: idx + 1,
          stayDate: sd.stayDate,
          checkOutDate: sd.checkOutDate || null,
          destination: sd.destination.trim(),
          propertyName: sd.propertyName.trim(),
          roomType: sd.roomType.trim(),
          notes: sd.notes?.trim() || null,
        })),
      validityHours,
      contactNumbers: pricingConfig.contactNumbers,
      termsUrl: pricingConfig.termsUrl,
      cardChargePercent: pricingConfig.cardChargePercent,
    };
  }

  function validateBeforeFinal(): string | null {
    if (!guestName.trim()) return "Guest name is mandatory.";
    if (!phoneCheck.valid) return phoneCheck.error ?? "Invalid WhatsApp phone number.";
    if (effectiveDestinations.length === 0) return "Enter at least one destination.";
    if (selectedStates.length === 0) return "Select at least one Indian State / UT.";
    if (!pickupPoint.trim()) return "Pickup point is mandatory.";
    if (!samePickupDrop && !dropPoint.trim()) return "Drop point is mandatory.";
    if (!accommodationCategoryCode) return "Select an accommodation category.";
    if (!occupancyType) return "Select room occupancy.";
    if (!mealPlan) return "Select a meal plan.";
    if (!roomType) return "Select a room type.";
    if (includeTransport) {
      if (!vehicleCategoryCode) return "Select a vehicle category.";
      if (!vehicleType) return "Select a vehicle type.";
    }
    if (!calculation.valid) return calculation.errors[0]?.message ?? "Fix validation errors before proceeding.";
    return null;
  }

  async function saveQuotation(saveAsDraft: boolean): Promise<{ id: string; quoteId: string } | null> {
    if (!saveAsDraft) {
      const err = validateBeforeFinal();
      if (err) {
        setFeedback({ type: "error", message: err });
        return null;
      }
    } else if (!guestName.trim() || !whatsappNumber.trim()) {
      setFeedback({
        type: "error",
        message: "Guest name and WhatsApp number are required even for drafts.",
      });
      return null;
    }

    if (isEditing && initialQuote) {
      const confirmed = window.confirm(
        `Save changes to existing quotation ${initialQuote.quoteId}? This updates the same record without creating a duplicate.`
      );
      if (!confirmed) return null;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const endpoint =
        isEditing && initialQuote
          ? `/api/quotations/${initialQuote.id}`
          : "/api/quotations";
      const method = isEditing ? "PUT" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guestName: guestName.trim(),
          countryCode,
          whatsappNumber,
          guestEmail: guestEmail.trim(),
          adults,
          children,
          childAges,
          destinations:
            effectiveDestinations.length > 0 ? effectiveDestinations : ["Draft Destination"],
          states: selectedStates.length > 0 ? selectedStates : ["West Bengal"],
          pickupPoint: pickupPoint.trim() || "TBD",
          dropPoint: (samePickupDrop ? pickupPoint : dropPoint).trim() || "TBD",
          samePickupDrop,
          checkInDate,
          checkOutDate,
          nights: Math.max(1, calculation.nights),
          days: Math.max(2, calculation.days),
          roomCount,
          occupancyType: (occupancyType || "DOUBLE") as OccupancyTypeInput,
          singleRooms,
          doubleRooms,
          tripleRooms,
          accommodationCategoryCode: accommodationCategoryCode || "DELUXE",
          roomRateOverride:
            canOverride && roomRateOverride.trim() !== ""
              ? Number(roomRateOverride)
              : null,
          mealPlan: (mealPlan || "CP") as MealPlanInput,
          roomType: roomType || "AC",
          extraBeds,
          extraBedRateOverride:
            canOverride && extraBedRateOverride.trim() !== ""
              ? Number(extraBedRateOverride)
              : null,
          vehicleCategoryCode: vehicleCategoryCode || "ETIOS_DZIRE",
          vehicleCount: includeTransport ? vehicleCount : 1,
          vehicleRateOverride: !includeTransport
            ? 0
            : canOverride && vehicleRateOverride.trim() !== ""
              ? Number(vehicleRateOverride)
              : null,
          overrideIncludesRegionalSurcharge: !includeTransport
            ? true
            : overrideIncludesRegionalSurcharge,
          vehicleType: includeTransport
            ? vehicleType || "AC"
            : "As Applicable at Destination",
          transportInclusions,
          additionalCosts: additionalCosts.filter((c) => c.name.trim() !== ""),
          stayDays: stayDays
            .filter(
              (sd) =>
                sd.stayDate &&
                (sd.destination.trim() ||
                  sd.propertyName.trim() ||
                  sd.roomType.trim() ||
                  sd.notes?.trim())
            )
            .sort((a, b) => a.stayDate.localeCompare(b.stayDate))
            .map((sd) => ({
              stayDate: sd.stayDate,
              destination: sd.destination.trim(),
              propertyName: sd.propertyName.trim(),
              roomType: sd.roomType.trim(),
              notes: sd.notes?.trim() || null,
            })),
          discountType,
          discountValue,
          validityHours,
          specialRemarks,
          overrideReason,
          saveAsDraft,
        }),
      });

      const contentType = res.headers.get("content-type") || "";
      const data = contentType.includes("application/json")
        ? await res.json()
        : null;

      if (!res.ok) {
        setFeedback({
          type: "error",
          message:
            data?.error ||
            `Failed to save quotation (HTTP ${res.status} ${res.statusText}).`,
        });
        return null;
      }

      if (!data?.quotation?.id) {
        setFeedback({
          type: "error",
          message: "Unexpected server response while saving quotation.",
        });
        return null;
      }

      const ref = { id: data.quotation.id as string, quoteId: data.quotation.quoteId as string };
      setSavedQuote(ref);
      setFeedback({
        type: "success",
        message: isEditing
          ? `Quotation ${ref.quoteId} updated successfully.`
          : saveAsDraft
            ? `Draft saved with reference ${ref.quoteId}.`
            : `Quotation ${ref.quoteId} saved permanently with pricing snapshot.`,
      });
      return ref;
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error && err.message
            ? `Unable to save quotation: ${err.message}`
            : "Network error while saving quotation.",
      });
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function handleSendWhatsApp() {
    const err = validateBeforeFinal();
    if (err) {
      setFeedback({ type: "error", message: err });
      return;
    }

    let ref = savedQuote;
    if (!ref) {
      ref = await saveQuotation(false);
      if (!ref) return;
    }

    const shareRes = await fetch(`/api/quotations/${ref.id}/share`, {
      method: "POST",
    });

    if (shareRes.ok) {
      const data = await shareRes.json();
      setPendingShareLogId(data.shareLog?.id ?? null);
      window.open(data.whatsappUrl, "_blank", "noopener,noreferrer");
      setFeedback({
        type: "info",
        message:
          "WhatsApp conversation opened for manual review. Click 'Confirm Shared' after you send it.",
      });
    } else {
      const msg = generateClientQuotationText(buildClientPayload(ref.quoteId), true);
      window.open(
        buildWhatsAppClickToChatUrl(phoneCheck.digitsOnly, msg),
        "_blank",
        "noopener,noreferrer"
      );
    }
  }

  async function handleConfirmShared() {
    if (!savedQuote) return;
    const res = await fetch(`/api/quotations/${savedQuote.id}/share`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ shareLogId: pendingShareLogId }),
    });
    if (res.ok) {
      setPendingShareLogId(null);
      setFeedback({
        type: "success",
        message: `Quotation ${savedQuote.quoteId} marked as Shared.`,
      });
    }
  }

  async function handleDownloadPdf() {
    const err = validateBeforeFinal();
    if (err) {
      setFeedback({ type: "error", message: err });
      return;
    }
    let ref = savedQuote;
    if (!ref) {
      ref = await saveQuotation(false);
      if (!ref) return;
    }
    window.open(`/api/quotations/${ref.id}/pdf`, "_blank");
  }

  async function handleCopyQuote() {
    const err = validateBeforeFinal();
    if (err) {
      setFeedback({ type: "error", message: err });
      return;
    }
    const text = generateClientQuotationText(buildClientPayload(), false);
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setFeedback({ type: "success", message: "Client-safe quotation copied to clipboard." });
    setTimeout(() => setCopied(false), 2000);
  }

  function handleLoadDarjeelingExample() {
    setGuestName("Subhajit Roy");
    setCountryCode("+91");
    setWhatsappNumber("9830123456");
    setGuestEmail("");
    setAdults(4);
    setChildren(0);
    setChildAges([]);
    setDestinationInput("");
    setDestinations(["Darjeeling"]);
    setSelectedStates(["West Bengal"]);
    setPickupPoint("Bagdogra Airport (IXB)");
    setDropPoint("Bagdogra Airport (IXB)");
    setSamePickupDrop(true);
    const start = tomorrowISOInIST();
    setCheckInDate(start);
    setCheckOutDate(addDaysISO(start, 2));
    setRoomCount(2);
    setOccupancyType("DOUBLE");
    setSingleRooms(0);
    setDoubleRooms(2);
    setTripleRooms(0);
    setAccommodationCategoryCode("DELUXE");
    setMealPlan("CP");
    setRoomType("AC");
    setExtraBeds(0);
    setRoomRateOverride("");
    setExtraBedRateOverride("");
    setIncludeTransport(true);
    setVehicleCategoryCode("ERTIGA_BOLERO");
    setVehicleCount(1);
    setVehicleType("AC");
    setVehicleRateOverride("");
    setOverrideIncludesRegionalSurcharge(false);
    setAdditionalCosts([]);
    setStayDays([]);
    setDiscountType("NONE");
    setDiscountValue(0);
    setSpecialRemarks("");
    setOverrideReason("");
    setSavedQuote(null);
    setPendingShareLogId(null);
    setHasEnteredPricing(true);
    setFeedback({
      type: "info",
      message: "Loaded Darjeeling example (4 pax, 2N/3D, 2 Deluxe rooms, 1 Ertiga / Bolero).",
    });
  }

  function handleReset() {
    setGuestName("");
    setWhatsappNumber("");
    setGuestEmail("");
    setAdults(2);
    setChildren(0);
    setChildAges([]);
    setDestinationInput("");
    setDestinations([]);
    setSelectedStates([]);
    setPickupPoint("");
    setDropPoint("");
    setSamePickupDrop(true);
    setCheckInDate(tomorrowISOInIST());
    setCheckOutDate(addDaysISO(tomorrowISOInIST(), 2));
    setRoomCount(1);
    setOccupancyType("");
    setSingleRooms(0);
    setDoubleRooms(1);
    setTripleRooms(0);
    setAccommodationCategoryCode("");
    setMealPlan("");
    setRoomType("");
    setExtraBeds(0);
    setRoomRateOverride("");
    setExtraBedRateOverride("");
    setIncludeTransport(false);
    setVehicleCategoryCode("");
    setVehicleCount(1);
    setVehicleType("");
    setVehicleRateOverride("");
    setOverrideIncludesRegionalSurcharge(false);
    setAdditionalCosts([]);
    setStayDays([]);
    setDiscountType("NONE");
    setDiscountValue(0);
    setSpecialRemarks("");
    setOverrideReason("");
    setSavedQuote(null);
    setPendingShareLogId(null);
    setHasEnteredPricing(false);
    setTabErrors({});
    setActiveTab(1);
    setFeedback(null);
  }

  const clientPreviewText = useMemo(
    () => generateClientQuotationText(buildClientPayload(), false),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      guestName,
      effectiveDestinations,
      selectedStates,
      pickupPoint,
      dropPoint,
      samePickupDrop,
      checkInDate,
      checkOutDate,
      adults,
      children,
      roomCount,
      occupancyType,
      singleRooms,
      doubleRooms,
      tripleRooms,
      mealPlan,
      roomType,
      extraBeds,
      vehicleCount,
      vehicleType,
      transportInclusions,
      specialRemarks,
      stayDays,
      validityHours,
      calculation,
      savedQuote,
    ]
  );

  return (
    <div className="space-y-4">
      {/* Compact single-row Header for clean vertical alignment */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="hidden lg:flex items-center gap-2 text-lg font-bold tracking-tight text-[#082154] mr-1">
            <FilePlus2 className="h-5 w-5 text-[#0E9AA7]" />
            {isEditing ? "Edit Quotation" : "Create New Quote"}
          </h1>
          <span
            className={cn(
              "inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold",
              isEditing
                ? "bg-[#FFF7E6] border-[#F5A623]/40 text-[#9A5B00]"
                : "bg-[#EBF4FA] border-[#0B6E99]/20 text-[#0B6E99]"
            )}
          >
            {isEditing && initialQuote
              ? `Editing: ${initialQuote.quoteId}`
              : savedQuote
                ? `Saved: ${savedQuote.quoteId}`
                : "New Quotation"}
          </span>
          <span className="text-xs text-slate-500">
            {isEditing
              ? "Changes update this existing quotation ID (no duplicate created)"
              : "Reference ID auto-assigned on save"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isEditing ? (
            <button
              type="button"
              onClick={() => router.push("/quotes")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#082154] shadow-[0_1px_2px_rgba(8,33,84,0.04)] hover:bg-slate-50 transition-colors"
            >
              Cancel &amp; Back to History
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={handleLoadDarjeelingExample}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#082154] shadow-[0_1px_2px_rgba(8,33,84,0.04)] hover:bg-slate-50 transition-colors"
              >
                Load Darjeeling Example
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#082154] shadow-[0_1px_2px_rgba(8,33,84,0.04)] hover:bg-slate-50 transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset / New Quote
              </button>
            </>
          )}
          {savedQuote && !isEditing && (
            <button
              type="button"
              onClick={() => router.push("/quotes")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#0B6E99]/30 bg-[#EBF4FA] px-3.5 py-2 text-xs font-semibold text-[#082154] hover:bg-[#E6F6F7]"
            >
              View in History
            </button>
          )}
        </div>
      </div>

      {feedback && (
        <div
          className={cn(
            "flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium",
            feedback.type === "success" && "border-emerald-200 bg-emerald-50 text-emerald-800",
            feedback.type === "error" && "border-rose-200 bg-rose-50 text-rose-800",
            feedback.type === "info" && "border-sky-200 bg-sky-50 text-sky-800"
          )}
        >
          <span>{feedback.message}</span>
          {pendingShareLogId && (
            <button
              type="button"
              onClick={handleConfirmShared}
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Confirm Shared on WhatsApp
            </button>
          )}
        </div>
      )}

      {/* 5-Tab Navigation Bar */}
      <div className="rounded-xl border border-slate-200/80 bg-white px-2 shadow-[0_1px_2px_rgba(8,33,84,0.04)] overflow-x-auto">
        <div className="grid min-w-[740px] grid-cols-5">
          {(
            [
              { id: 1, label: "1. Guest Details" },
              { id: 2, label: "2. Destination & Dates" },
              { id: 3, label: "3. Day-wise Stay Plan" },
              { id: 4, label: "4. Accommodation & Transport" },
              { id: 5, label: "5. Review & Quote" },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => goToTab(tab.id)}
                className={cn(
                  "px-2.5 py-3 text-xs sm:text-[13px] whitespace-nowrap transition-colors border-b-2 text-center",
                  active
                    ? "border-[#0B6E99] font-semibold text-[#0B6E99]"
                    : "border-transparent font-medium text-slate-600 hover:text-[#082154] hover:bg-slate-50/60"
                )}
              >
                {tab.label}
                {tab.id === 3 && stayDays.length > 0 && (
                  <span className="ml-1.5 inline-flex items-center rounded-full bg-[#E6F6F7] px-1.5 py-0.5 text-[10px] font-bold text-[#0B6E99]">
                    {stayDays.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Two-column layout on desktop */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12 items-start">
        {/* LEFT COLUMN: Tabbed Inputs */}
        <div className="space-y-5 xl:col-span-7">
          {activeTab === 1 && (
            <>
          {/* Guest Information matching reference screenshot */}
          <SectionCard
            title="Guest Information"
            subtitle="Fields marked * are mandatory"
            icon={<User className="h-4 w-4" />}
          >
            <div className="space-y-4">
              <div>
                <FieldLabel htmlFor="guestName" required>
                  Guest Name
                </FieldLabel>
                <input
                  id="guestName"
                  type="text"
                  value={guestName}
                  onChange={(e) => {
                    setGuestName(e.target.value);
                    clearTabError("guestName");
                  }}
                  placeholder="e.g. Subhajit Roy"
                  className={cn(
                    inputClassName,
                    tabErrors.guestName && "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
                  )}
                />
                {tabErrors.guestName && (
                  <p className="mt-1 text-[11px] font-medium text-rose-600">
                    {tabErrors.guestName}
                  </p>
                )}
              </div>

              <div>
                <FieldLabel htmlFor="whatsappNumber" required>
                  Guest WhatsApp Number
                </FieldLabel>
                <div className="flex gap-2">
                  <select
                    id="countryCode"
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    aria-label="Country Code"
                    className="w-[116px] shrink-0 rounded-xl border border-slate-300 bg-white px-2.5 py-2.5 text-sm text-slate-900 focus:border-[#0B6E99] focus:outline-none focus:ring-2 focus:ring-[#0E9AA7]/20"
                  >
                    {COUNTRY_DIAL_CODES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.code} ({c.iso})
                      </option>
                    ))}
                  </select>
                  <input
                    id="whatsappNumber"
                    type="tel"
                    value={whatsappNumber}
                    onChange={(e) => {
                      setWhatsappNumber(e.target.value);
                      clearTabError("whatsappNumber");
                    }}
                    placeholder="9874361951"
                    className={cn(
                      inputClassName,
                      tabErrors.whatsappNumber &&
                        "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
                    )}
                  />
                </div>
                {tabErrors.whatsappNumber && whatsappNumber.trim() === "" && (
                  <p className="mt-1 text-[11px] font-medium text-rose-600">
                    {tabErrors.whatsappNumber}
                  </p>
                )}
                {whatsappNumber.trim() !== "" && (
                  <p
                    className={cn(
                      "mt-1 text-[11px]",
                      phoneCheck.valid ? "text-emerald-600" : "text-rose-600"
                    )}
                  >
                    {phoneCheck.valid
                      ? `Valid: ${phoneCheck.e164}`
                      : phoneCheck.error}
                  </p>
                )}
              </div>

              {/* Adults & Children side-by-side steppers */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="adults" required>
                    Adults (12+ yrs)
                  </FieldLabel>
                  <div className="flex items-center rounded-xl border border-slate-300 bg-white overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setAdults((prev) => Math.max(1, prev - 1))}
                      aria-label="Decrease adults"
                      className="flex h-11 w-12 shrink-0 items-center justify-center border-r border-slate-200 text-lg font-medium text-[#082154] hover:bg-slate-50 active:bg-slate-100"
                    >
                      −
                    </button>
                    <input
                      id="adults"
                      type="number"
                      min={1}
                      max={200}
                      value={adults}
                      onChange={(e) => setAdults(Math.max(1, Number(e.target.value) || 1))}
                      className="h-11 w-full bg-transparent text-center text-sm font-semibold text-[#082154] tabular-nums focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setAdults((prev) => Math.min(200, prev + 1))}
                      aria-label="Increase adults"
                      className="flex h-11 w-12 shrink-0 items-center justify-center border-l border-slate-200 text-lg font-medium text-[#082154] hover:bg-slate-50 active:bg-slate-100"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div>
                  <FieldLabel htmlFor="children">Children (2–11 yrs)</FieldLabel>
                  <div className="flex items-center rounded-xl border border-slate-300 bg-white overflow-hidden">
                    <button
                      type="button"
                      onClick={() => handleChildrenChange(children - 1)}
                      aria-label="Decrease children"
                      className="flex h-11 w-12 shrink-0 items-center justify-center border-r border-slate-200 text-lg font-medium text-[#082154] hover:bg-slate-50 active:bg-slate-100"
                    >
                      −
                    </button>
                    <input
                      id="children"
                      type="number"
                      min={0}
                      max={50}
                      value={children}
                      onChange={(e) => handleChildrenChange(Number(e.target.value) || 0)}
                      className="h-11 w-full bg-transparent text-center text-sm font-semibold text-[#082154] tabular-nums focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleChildrenChange(children + 1)}
                      aria-label="Increase children"
                      className="flex h-11 w-12 shrink-0 items-center justify-center border-l border-slate-200 text-lg font-medium text-[#082154] hover:bg-slate-50 active:bg-slate-100"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              {children > 0 && (
                <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3">
                  <p className="mb-2 text-xs font-semibold text-[#082154]">
                    Child Ages (years)
                  </p>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                    {childAges.map((age, idx) => (
                      <div key={idx}>
                        <label className="text-[10px] text-slate-500">Child {idx + 1}</label>
                        <input
                          type="number"
                          min={0}
                          max={17}
                          value={age}
                          onChange={(e) => {
                            const next = [...childAges];
                            next[idx] = Math.max(0, Math.min(17, Number(e.target.value) || 0));
                            setChildAges(next);
                          }}
                          className={inputClassName}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Total Pax Auto-calculated box */}
              <div>
                <FieldLabel>Total Pax (Auto-calculated)</FieldLabel>
                <div className="rounded-xl border border-slate-200 bg-[#F2F6FA] px-4 py-2.5 text-sm font-semibold text-[#082154]">
                  {calculation.totalPax} Guest{calculation.totalPax === 1 ? "" : "s"}
                </div>
              </div>

              <div>
                <FieldLabel htmlFor="guestEmail">
                  Guest Email <span className="font-normal text-slate-400">(Optional)</span>
                </FieldLabel>
                <input
                  id="guestEmail"
                  type="email"
                  value={guestEmail}
                  onChange={(e) => {
                    setGuestEmail(e.target.value);
                    clearTabError("guestEmail");
                  }}
                  placeholder="guest@example.com"
                  className={cn(
                    inputClassName,
                    tabErrors.guestEmail &&
                      "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
                  )}
                />
                {tabErrors.guestEmail && (
                  <p className="mt-1 text-[11px] font-medium text-rose-600">
                    {tabErrors.guestEmail}
                  </p>
                )}
              </div>
            </div>
          </SectionCard>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => goToTab(2)}
              className="rounded-xl bg-[#082154] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0B6E99] transition-colors"
            >
              Next: Destination &amp; Dates →
            </button>
          </div>
            </>
          )}

          {activeTab === 2 && (
            <>
          {/* Destination & Travel */}
          <SectionCard
            title="Destination & Travel Dates"
            subtitle="Asia/Kolkata (IST)"
            icon={<MapPin className="h-4 w-4" />}
          >
            <div className="space-y-4">
              <div>
                <FieldLabel htmlFor="destInput" required>
                  Destination(s)
                </FieldLabel>
                <div className="flex gap-2">
                  <input
                    id="destInput"
                    type="text"
                    value={destinationInput}
                    onChange={(e) => {
                      setDestinationInput(e.target.value);
                      clearTabError("destinations");
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addDestinationTag();
                      }
                    }}
                    placeholder="e.g., Darjeeling (press Enter to add multiple)"
                    className={cn(
                      inputClassName,
                      tabErrors.destinations &&
                        "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
                    )}
                  />
                  <button
                    type="button"
                    onClick={addDestinationTag}
                    className="shrink-0 rounded-lg bg-[#0b6e99] px-3 py-2 text-xs font-semibold text-white hover:bg-[#082154]"
                  >
                    + Add
                  </button>
                </div>
                {tabErrors.destinations && (
                  <p className="mt-1 text-[11px] font-medium text-rose-600">
                    {tabErrors.destinations}
                  </p>
                )}
                {destinations.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {destinations.map((d) => (
                      <span
                        key={d}
                        className="inline-flex items-center gap-1 rounded-full bg-[#e6f6f7] px-2.5 py-1 text-xs font-medium text-[#082154]"
                      >
                        {d}
                        <button
                          type="button"
                          onClick={() =>
                            setDestinations((prev) => prev.filter((x) => x !== d))
                          }
                          className="text-slate-500 hover:text-rose-600"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                {destinationSuggestions.length > 0 && (
                  <div className="mt-2.5 rounded-xl border border-[#0B6E99]/20 bg-[#EBF4FA]/70 px-3 py-2.5 space-y-1.5">
                    <p className="text-[11px] font-semibold text-[#082154]">
                      Suggested District &amp; State/UT (manual confirmation required)
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {destinationSuggestions.map((s) => {
                        const alreadySelected = selectedStates.includes(s.stateName);
                        return (
                          <div
                            key={`${s.destination}-${s.stateName}`}
                            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px]"
                          >
                            <span className="text-slate-700">
                              <strong className="text-[#082154]">{s.destination}</strong> —{" "}
                              {s.district} district,{" "}
                              <strong className="text-[#0B6E99]">{s.stateName}</strong>
                            </span>
                            {alreadySelected ? (
                              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                Selected
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  setSelectedStates((prev) =>
                                    prev.includes(s.stateName) ? prev : [...prev, s.stateName]
                                  )
                                }
                                className="rounded-md bg-[#082154] px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-[#0B6E99]"
                              >
                                Use {s.stateName}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <FieldLabel required>
                  Indian State / Union Territory (used for regional surcharge)
                </FieldLabel>
                <input
                  id="stateSearchInput"
                  type="text"
                  value={stateSearch}
                  onChange={(e) => setStateSearch(e.target.value)}
                  placeholder="Search states / UTs (e.g., Rajasthan, Gujarat, Ladakh, West Bengal)…"
                  className={cn(
                    inputClassName,
                    "mb-2",
                    tabErrors.states &&
                      "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
                  )}
                />
                {tabErrors.states && (
                  <p className="mb-2 text-[11px] font-medium text-rose-600">
                    {tabErrors.states}
                  </p>
                )}
                {selectedStates.length > 0 && (
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    {selectedStates.map((st) => (
                      <span
                        key={st}
                        className="inline-flex items-center gap-1 rounded-full bg-[#082154] px-2.5 py-1 text-xs font-medium text-white"
                      >
                        {st}
                        <button
                          type="button"
                          onClick={() => toggleState(st)}
                          className="text-slate-300 hover:text-[#f5a623]"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                <div className="max-h-32 overflow-y-auto rounded-lg border border-slate-200 p-2 grid grid-cols-2 sm:grid-cols-3 gap-1.5 bg-slate-50/50">
                  {filteredStates.map((st) => {
                    const active = selectedStates.includes(st);
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => toggleState(st)}
                        className={cn(
                          "rounded-md px-2 py-1 text-left text-xs transition-colors truncate",
                          active
                            ? "bg-[#0e9aa7] text-white font-semibold"
                            : "bg-white text-slate-700 border border-slate-200 hover:bg-[#e6f6f7]"
                        )}
                      >
                        {st}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <FieldLabel htmlFor="pickupPoint" required>
                    Pickup Point
                  </FieldLabel>
                  <input
                    id="pickupPoint"
                    type="text"
                    value={pickupPoint}
                    onChange={(e) => {
                      setPickupPoint(e.target.value);
                      clearTabError("pickupPoint");
                      if (samePickupDrop) {
                        setDropPoint(e.target.value);
                        clearTabError("dropPoint");
                      }
                    }}
                    placeholder="e.g., Bagdogra Airport (IXB)"
                    className={cn(
                      inputClassName,
                      tabErrors.pickupPoint &&
                        "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
                    )}
                  />
                  {tabErrors.pickupPoint && (
                    <p className="mt-1 text-[11px] font-medium text-rose-600">
                      {tabErrors.pickupPoint}
                    </p>
                  )}
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <FieldLabel htmlFor="dropPoint" required>
                      Drop Point
                    </FieldLabel>
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={samePickupDrop}
                        onChange={(e) => {
                          setSamePickupDrop(e.target.checked);
                          if (e.target.checked) setDropPoint(pickupPoint);
                        }}
                      />
                      Same as pickup
                    </label>
                  </div>
                  <input
                    id="dropPoint"
                    type="text"
                    disabled={samePickupDrop}
                    value={samePickupDrop ? pickupPoint : dropPoint}
                    onChange={(e) => {
                      setDropPoint(e.target.value);
                      clearTabError("dropPoint");
                    }}
                    placeholder="Drop location"
                    className={cn(
                      inputClassName,
                      tabErrors.dropPoint &&
                        "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
                    )}
                  />
                  {tabErrors.dropPoint && !samePickupDrop && (
                    <p className="mt-1 text-[11px] font-medium text-rose-600">
                      {tabErrors.dropPoint}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <FieldLabel htmlFor="checkInDate" required>
                    Check-in
                  </FieldLabel>
                  <input
                    id="checkInDate"
                    type="date"
                    min={isEditing ? undefined : defaultCheckIn}
                    value={checkInDate}
                    onChange={(e) => handleCheckInChange(e.target.value)}
                    className={inputClassName}
                  />
                </div>
                <div>
                  <FieldLabel htmlFor="checkOutDate" required>
                    Check-out
                  </FieldLabel>
                  <input
                    id="checkOutDate"
                    type="date"
                    min={addDaysISO(checkInDate, 1)}
                    value={checkOutDate}
                    onChange={(e) => handleCheckOutChange(e.target.value)}
                    className={cn(
                      inputClassName,
                      tabErrors.checkOutDate &&
                        "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
                    )}
                  />
                  {tabErrors.checkOutDate && (
                    <p className="mt-1 text-[11px] font-medium text-rose-600">
                      {tabErrors.checkOutDate}
                    </p>
                  )}
                </div>
                <div>
                  <FieldLabel htmlFor="nights" required>
                    Nights
                  </FieldLabel>
                  <input
                    id="nights"
                    type="number"
                    min={1}
                    max={60}
                    value={nights || 1}
                    onChange={(e) => handleNightsChange(Number(e.target.value) || 1)}
                    className={inputClassName}
                  />
                </div>
                <div>
                  <FieldLabel>Days</FieldLabel>
                  <div className="rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-sm font-semibold text-[#082154]">
                    {days || 0} Days
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2 text-xs text-slate-700">
                <span>
                  Duration: <strong className="text-[#082154]">{nights} Nights / {days} Days</strong>
                </span>
                <span>
                  {formatDateIN(checkInDate)} → {formatDateIN(checkOutDate)}
                </span>
              </div>
            </div>
          </SectionCard>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => goToTab(1)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              ← Back
            </button>
            <button
              type="button"
              onClick={() => goToTab(3)}
              className="rounded-xl bg-[#082154] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0B6E99] transition-colors"
            >
              Next: Day-wise Stay Plan →
            </button>
          </div>
            </>
          )}

          {activeTab === 3 && (
            <>
              <DayWiseStayPlan
                stayDays={stayDays}
                onChange={setStayDays}
                checkInDate={checkInDate}
                checkOutDate={checkOutDate}
                nights={nights}
                defaultDestinations={effectiveDestinations}
                defaultRoomType={roomType}
                fieldErrors={tabErrors}
                onClearFieldError={clearTabError}
              />

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => goToTab(2)}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  ← Back
                </button>
                <button
                  type="button"
                  onClick={() => goToTab(4)}
                  className="rounded-xl bg-[#082154] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0B6E99] transition-colors"
                >
                  Next: Accommodation &amp; Transport →
                </button>
              </div>
            </>
          )}

          {activeTab === 4 && (
            <>
          {/* Accommodation */}
          <SectionCard
            title="Accommodation Configuration"
            subtitle="Category, occupancy, meal plan & extra beds"
            icon={<BedDouble className="h-4 w-4" />}
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <FieldLabel htmlFor="accCat" required>
                  Category
                </FieldLabel>
                <select
                  id="accCat"
                  value={accommodationCategoryCode}
                  onChange={(e) => {
                    setAccommodationCategoryCode(e.target.value);
                    clearTabError("accommodationCategoryCode");
                  }}
                  className={cn(
                    inputClassName,
                    tabErrors.accommodationCategoryCode &&
                      "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
                  )}
                >
                  <option value="">Select category…</option>
                  {pricingConfig.accommodations.map((a) => (
                    <option key={a.code} value={a.code}>
                      {a.name}
                      {canSeeInternal ? ` (${formatINR(a.ratePerNight)}/night)` : ""}
                    </option>
                  ))}
                </select>
                {tabErrors.accommodationCategoryCode && (
                  <p className="mt-1 text-[11px] font-medium text-rose-600">
                    {tabErrors.accommodationCategoryCode}
                  </p>
                )}
              </div>

              <div>
                <FieldLabel htmlFor="roomCount" required>
                  Rooms
                </FieldLabel>
                <input
                  id="roomCount"
                  type="number"
                  min={1}
                  max={100}
                  value={roomCount}
                  onChange={(e) => setRoomCount(Math.max(1, Number(e.target.value) || 1))}
                  className={inputClassName}
                />
              </div>

              <div>
                <FieldLabel htmlFor="extraBeds">Extra Beds</FieldLabel>
                <input
                  id="extraBeds"
                  type="number"
                  min={0}
                  max={50}
                  value={extraBeds}
                  onChange={(e) => setExtraBeds(Math.max(0, Number(e.target.value) || 0))}
                  className={inputClassName}
                />
              </div>

              <div>
                <FieldLabel htmlFor="occupancy" required>
                  Occupancy
                </FieldLabel>
                <select
                  id="occupancy"
                  value={occupancyType}
                  onChange={(e) => {
                    setOccupancyType(e.target.value as OccupancyTypeInput | "");
                    clearTabError("occupancyType");
                  }}
                  className={cn(
                    inputClassName,
                    tabErrors.occupancyType &&
                      "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
                  )}
                >
                  <option value="">Select occupancy…</option>
                  <option value="SINGLE">Single Sharing</option>
                  <option value="DOUBLE">Double Sharing</option>
                  <option value="TRIPLE">Triple Sharing</option>
                  <option value="MIXED">Mixed Occupancy</option>
                </select>
                {tabErrors.occupancyType && (
                  <p className="mt-1 text-[11px] font-medium text-rose-600">
                    {tabErrors.occupancyType}
                  </p>
                )}
              </div>

              <div>
                <FieldLabel htmlFor="mealPlan" required>
                  Meal Plan
                </FieldLabel>
                <select
                  id="mealPlan"
                  value={mealPlan}
                  onChange={(e) => {
                    setMealPlan(e.target.value as MealPlanInput | "");
                    clearTabError("mealPlan");
                  }}
                  className={cn(
                    inputClassName,
                    tabErrors.mealPlan &&
                      "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
                  )}
                >
                  <option value="">Select meal plan…</option>
                  {Object.entries(MEAL_PLAN_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
                {tabErrors.mealPlan && (
                  <p className="mt-1 text-[11px] font-medium text-rose-600">
                    {tabErrors.mealPlan}
                  </p>
                )}
              </div>

              <div>
                <FieldLabel htmlFor="roomType" required>
                  Room Type
                </FieldLabel>
                <select
                  id="roomType"
                  value={roomType}
                  onChange={(e) => {
                    setRoomType(e.target.value);
                    clearTabError("roomType");
                  }}
                  className={cn(
                    inputClassName,
                    tabErrors.roomType &&
                      "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
                  )}
                >
                  <option value="">Select room type…</option>
                  <option value="AC">AC</option>
                  <option value="Non-AC">Non-AC</option>
                  <option value="As Available at Destination">As Available at Destination</option>
                </select>
                {tabErrors.roomType && (
                  <p className="mt-1 text-[11px] font-medium text-rose-600">
                    {tabErrors.roomType}
                  </p>
                )}
              </div>

              {occupancyType === "MIXED" && (
                <div className="sm:col-span-3 rounded-lg border border-slate-200 bg-slate-50 p-3 grid grid-cols-3 gap-3">
                  <div>
                    <FieldLabel>Single Rooms</FieldLabel>
                    <input
                      type="number"
                      min={0}
                      value={singleRooms}
                      onChange={(e) => setSingleRooms(Math.max(0, Number(e.target.value) || 0))}
                      className={inputClassName}
                    />
                  </div>
                  <div>
                    <FieldLabel>Double Rooms</FieldLabel>
                    <input
                      type="number"
                      min={0}
                      value={doubleRooms}
                      onChange={(e) => setDoubleRooms(Math.max(0, Number(e.target.value) || 0))}
                      className={inputClassName}
                    />
                  </div>
                  <div>
                    <FieldLabel>Triple Rooms</FieldLabel>
                    <input
                      type="number"
                      min={0}
                      value={tripleRooms}
                      onChange={(e) => setTripleRooms(Math.max(0, Number(e.target.value) || 0))}
                      className={inputClassName}
                    />
                  </div>
                </div>
              )}

              {canOverride && (
                <>
                  <div>
                    <FieldLabel>Override Room Rate (₹/night)</FieldLabel>
                    <input
                      type="number"
                      min={0}
                      placeholder="Default"
                      value={roomRateOverride}
                      onChange={(e) => setRoomRateOverride(e.target.value)}
                      className={inputClassName}
                    />
                  </div>
                  <div>
                    <FieldLabel>Override Extra Bed Rate (₹)</FieldLabel>
                    <input
                      type="number"
                      min={0}
                      placeholder="Default"
                      value={extraBedRateOverride}
                      onChange={(e) => setExtraBedRateOverride(e.target.value)}
                      className={inputClassName}
                    />
                  </div>
                  <div>
                    <FieldLabel>Override Reason</FieldLabel>
                    <input
                      type="text"
                      placeholder="Optional internal note"
                      value={overrideReason}
                      onChange={(e) => setOverrideReason(e.target.value)}
                      className={inputClassName}
                    />
                  </div>
                </>
              )}
            </div>
          </SectionCard>

          {/* Toggle between Accommodation and Transportation for accommodation-only quotes */}
          <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(8,33,84,0.04)] cursor-pointer hover:border-[#0B6E99]/40 transition-colors">
            <input
              type="checkbox"
              checked={includeTransport}
              onChange={(e) => {
                const checked = e.target.checked;
                setIncludeTransport(checked);
                if (!checked) {
                  clearTabError("vehicleCategoryCode");
                  clearTabError("vehicleType");
                  clearTabError("vehicleCount");
                }
              }}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[#082154]"
            />
            <div>
              <p className="text-sm font-semibold text-[#082154]">
                Include Transportation (Cab / Vehicle)
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                Tick this option to configure vehicle &amp; transport charges. Leave unticked for accommodation-only quotes.
              </p>
            </div>
          </label>

          {/* Transportation (shown only when Include Transportation is ticked) */}
          {includeTransport && (
          <SectionCard
            title="Transportation Configuration"
            subtitle="Auto vehicle recommendation & regional surcharge rules"
            icon={<Car className="h-4 w-4" />}
          >
            <div className="space-y-4">
              <div className="rounded-lg border border-[#0e9aa7]/30 bg-[#e6f6f7] px-3.5 py-2 text-xs text-[#082154] flex flex-wrap items-center justify-between gap-2">
                <span>
                  Recommended for <strong>{calculation.totalPax} guests</strong>:{" "}
                  <strong className="text-[#0b6e99]">{calculation.recommendedVehicleLabel}</strong>
                </span>
                <span className="text-[11px] font-semibold">
                  Capacity: {calculation.totalVehicleCapacity} / {calculation.totalPax} pax
                </span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <FieldLabel htmlFor="vehCat" required>
                    Vehicle Category
                  </FieldLabel>
                  <select
                    id="vehCat"
                    value={vehicleCategoryCode}
                    onChange={(e) => {
                      setVehicleCategoryCode(e.target.value);
                      clearTabError("vehicleCategoryCode");
                    }}
                    className={cn(
                      inputClassName,
                      tabErrors.vehicleCategoryCode &&
                        "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
                    )}
                  >
                    <option value="">Select vehicle…</option>
                    {pricingConfig.vehicles.map((v) => (
                      <option key={v.code} value={v.code}>
                        {v.name} ({v.capacity} pax)
                        {canSeeInternal ? ` — ${formatINR(v.dailyRate)}/day` : ""}
                      </option>
                    ))}
                  </select>
                  {tabErrors.vehicleCategoryCode && (
                    <p className="mt-1 text-[11px] font-medium text-rose-600">
                      {tabErrors.vehicleCategoryCode}
                    </p>
                  )}
                </div>

                <div>
                  <FieldLabel htmlFor="vehCount" required>
                    Number of Vehicles
                  </FieldLabel>
                  <input
                    id="vehCount"
                    type="number"
                    min={1}
                    max={50}
                    value={vehicleCount}
                    onChange={(e) => setVehicleCount(Math.max(1, Number(e.target.value) || 1))}
                    className={inputClassName}
                  />
                </div>

                <div>
                  <FieldLabel htmlFor="vehType" required>
                    Vehicle Type
                  </FieldLabel>
                  <select
                    id="vehType"
                    value={vehicleType}
                    onChange={(e) => {
                      setVehicleType(e.target.value);
                      clearTabError("vehicleType");
                    }}
                    className={cn(
                      inputClassName,
                      tabErrors.vehicleType &&
                        "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
                    )}
                  >
                    <option value="">Select vehicle type…</option>
                    <option value="AC">AC</option>
                    <option value="Non-AC">Non-AC</option>
                    <option value="As Applicable at Destination">
                      As Applicable at Destination
                    </option>
                  </select>
                  {tabErrors.vehicleType && (
                    <p className="mt-1 text-[11px] font-medium text-rose-600">
                      {tabErrors.vehicleType}
                    </p>
                  )}
                </div>

                {canOverride && (
                  <div className="sm:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <div>
                      <FieldLabel>Override Vehicle Daily Rate (₹/day)</FieldLabel>
                      <input
                        type="number"
                        min={0}
                        placeholder="Default"
                        value={vehicleRateOverride}
                        onChange={(e) => setVehicleRateOverride(e.target.value)}
                        className={inputClassName}
                      />
                    </div>
                    <div className="flex items-end pb-1">
                      <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={overrideIncludesRegionalSurcharge}
                          onChange={(e) =>
                            setOverrideIncludesRegionalSurcharge(e.target.checked)
                          }
                        />
                        Override already includes regional surcharge
                      </label>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <p className="mb-2 text-xs font-semibold text-slate-700">
                  Transport Inclusions
                </p>
                <div className="flex flex-wrap gap-3">
                  {(
                    [
                      ["driverAllowance", "Driver Allowance"],
                      ["toll", "Toll"],
                      ["parking", "Parking"],
                      ["fuel", "Fuel"],
                      ["interstateTaxes", "Interstate Taxes"],
                    ] as const
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 cursor-pointer hover:bg-slate-50"
                    >
                      <input
                        type="checkbox"
                        checked={transportInclusions[key]}
                        onChange={(e) =>
                          setTransportInclusions((prev) => ({
                            ...prev,
                            [key]: e.target.checked,
                          }))
                        }
                      />
                      {label}
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </SectionCard>
          )}

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => goToTab(3)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              ← Back
            </button>
            <button
              type="button"
              onClick={() => goToTab(5)}
              className="rounded-xl bg-[#082154] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0B6E99] transition-colors"
            >
              Next: Review &amp; Quote →
            </button>
          </div>
            </>
          )}

          {activeTab === 5 && (
            <>
          {/* Additional Costs */}
          <SectionCard
            title="Additional Costs"
            subtitle="Permits, safari, ferry, guide, gala dinner & custom items"
            headerAction={
              <button
                type="button"
                onClick={addAdditionalCostRow}
                className="inline-flex items-center gap-1 rounded-lg bg-[#082154] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#051638]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Item
              </button>
            }
          >
            {additionalCosts.length === 0 ? (
              <p className="text-xs text-slate-500">
                No additional items added yet. Click &ldquo;Add Item&rdquo; to include permits,
                ferries, safaris, guides, or special supplements.
              </p>
            ) : (
              <div className="space-y-3">
                {additionalCosts.map((item) => {
                  const calcItem = calculation.additionalCostItems.find(
                    (c) => c.id === item.id
                  );
                  return (
                    <div
                      key={item.id}
                      className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-2.5"
                    >
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                        <div className="sm:col-span-4">
                          <FieldLabel>Item Name</FieldLabel>
                          <input
                            type="text"
                            value={item.name}
                            onChange={(e) =>
                              updateCostRow(item.id, { name: e.target.value })
                            }
                            placeholder="e.g., Safari Permit"
                            className={inputClassName}
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <FieldLabel>Unit ₹</FieldLabel>
                          <input
                            type="number"
                            min={0}
                            value={item.unitPrice}
                            onChange={(e) =>
                              updateCostRow(item.id, {
                                unitPrice: Number(e.target.value) || 0,
                              })
                            }
                            className={inputClassName}
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <FieldLabel>Qty</FieldLabel>
                          <input
                            type="number"
                            min={0}
                            value={item.quantity}
                            onChange={(e) =>
                              updateCostRow(item.id, {
                                quantity: Number(e.target.value) || 0,
                              })
                            }
                            className={inputClassName}
                          />
                        </div>
                        <div className="sm:col-span-4">
                          <FieldLabel>Charging Method</FieldLabel>
                          <select
                            value={item.chargingMethod}
                            onChange={(e) =>
                              updateCostRow(item.id, {
                                chargingMethod: e.target.value as ChargingMethodInput,
                              })
                            }
                            className={inputClassName}
                          >
                            {Object.entries(CHARGING_METHOD_LABELS).map(([k, v]) => (
                              <option key={k} value={k}>
                                {v}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={item.includeInMarkup}
                            onChange={(e) =>
                              updateCostRow(item.id, {
                                includeInMarkup: e.target.checked,
                              })
                            }
                          />
                          Include in Markup
                        </label>
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-bold text-[#082154]">
                            Total: {formatINR(calcItem?.totalAmount ?? 0)}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeCostRow(item.id)}
                            className="rounded p-1 text-rose-600 hover:bg-rose-50"
                            aria-label="Remove cost item"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </SectionCard>

          {/* Discount & Remarks */}
          <SectionCard title="Discount, Validity & Special Remarks">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <FieldLabel>Discount Type</FieldLabel>
                <select
                  value={discountType}
                  onChange={(e) => setDiscountType(e.target.value as DiscountTypeInput)}
                  className={inputClassName}
                >
                  <option value="NONE">No Discount</option>
                  <option value="FIXED">Fixed Amount (₹)</option>
                  <option value="PERCENTAGE">Percentage (%)</option>
                </select>
              </div>
              <div>
                <FieldLabel>
                  Discount Value {discountType === "PERCENTAGE" ? "(%)" : "(₹)"}
                </FieldLabel>
                <input
                  type="number"
                  min={0}
                  disabled={discountType === "NONE"}
                  value={discountValue}
                  onChange={(e) => setDiscountValue(Math.max(0, Number(e.target.value) || 0))}
                  className={inputClassName}
                />
              </div>
              <div>
                <FieldLabel>Validity (Hours)</FieldLabel>
                <input
                  type="number"
                  min={1}
                  max={720}
                  value={validityHours}
                  onChange={(e) =>
                    setValidityHours(Math.max(1, Number(e.target.value) || 48))
                  }
                  className={inputClassName}
                />
              </div>
              <div className="sm:col-span-3">
                <FieldLabel>Special Remarks (Shown on Client Quote)</FieldLabel>
                <textarea
                  rows={2}
                  value={specialRemarks}
                  onChange={(e) => setSpecialRemarks(e.target.value)}
                  placeholder="Optional remarks such as early check-in, permit notes, honeymoon decor…"
                  className={inputClassName}
                />
              </div>
            </div>
          </SectionCard>

          <div className="flex justify-start">
            <button
              type="button"
              onClick={() => goToTab(4)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              ← Back to Accommodation &amp; Transport
            </button>
          </div>
            </>
          )}
        </div>

        {/* RIGHT COLUMN: Viewport-fitted Sticky Live Costing & Actions */}
        <div className="space-y-3 xl:col-span-5 xl:sticky xl:top-4 xl:max-h-[calc(100vh-2rem)] xl:flex xl:flex-col min-h-0">
          {/* Validation Errors */}
          {calculation.errors.length > 0 && (
            <div className="shrink-0 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                Action Required ({calculation.errors.length})
              </p>
              <ul className="list-disc pl-5 space-y-0.5">
                {calculation.errors.map((e, idx) => (
                  <li key={idx}>{e.message}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Business Warnings */}
          {calculation.warnings.length > 0 && (
            <div className="shrink-0 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#f5a623]" />
                Pricing &amp; Destination Notices
              </p>
              <ul className="list-disc pl-5 space-y-0.5">
                {calculation.warnings.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Summary Card — auto-fits viewport height */}
          <div className="flex flex-col min-h-0 rounded-2xl border border-slate-200/80 bg-white shadow-[0_4px_16px_rgba(8,33,84,0.06)] overflow-hidden">
            <div className="shrink-0 bg-[#082154] px-4 py-3 text-white flex items-center justify-between">
              <div>
                <h2 className="text-[15px] font-bold leading-tight">Live Quotation Summary</h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  {calculation.nights}N / {calculation.days}D &bull; {calculation.totalPax} Pax &bull;{" "}
                  {roomCount} Room(s)
                </p>
              </div>
              {calculation.isBlackoutApplied && (
                <span className="rounded-full bg-[#f5a623] px-2.5 py-0.5 text-[10px] font-bold text-[#082154] uppercase tracking-wide">
                  Blackout
                </span>
              )}
            </div>

            <div className="flex-1 min-h-0 xl:overflow-y-auto p-4 space-y-3">
              {/* Always show all left-side labels; show right-side price values once user selects Category & Vehicle in Step 4 */}
              {/* Internal costing breakdown ONLY for SUPER_ADMIN & MANAGER */}
              {canSeeInternal && (
                <div className="rounded-xl border border-slate-200 bg-slate-50/90 px-4 py-3 text-sm">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                    Internal Costing (Confidential)
                  </p>
                  <div className="divide-y divide-slate-200/60">
                    <Row
                      label="Accommodation"
                      value={pricingReady ? formatINR(calculation.accommodationCost) : "—"}
                    />
                    {calculation.extraBedCost > 0 && pricingReady && (
                      <Row label="Extra Beds" value={formatINR(calculation.extraBedCost)} />
                    )}
                    {calculation.mealPlanCost > 0 && pricingReady && (
                      <Row label="Meal Plan Add-on" value={formatINR(calculation.mealPlanCost)} />
                    )}
                    <Row
                      label={`Base Vehicle Rate (${vehicleCount}×${calculation.days}d)`}
                      value={
                        pricingReady
                          ? formatINR(calculation.baseVehicleDailyRate * vehicleCount * calculation.days)
                          : "—"
                      }
                    />
                    {calculation.isRegionalSurchargeApplied && pricingReady && (
                      <Row
                        label={`Regional Surcharge (${calculation.regionalSurchargePercent}%)`}
                        value={formatINR(calculation.regionalSurchargeAmount)}
                      />
                    )}
                    <Row
                      label="Adjusted Transport"
                      value={pricingReady ? formatINR(calculation.transportCost) : "—"}
                    />
                    {calculation.additionalCostTotal > 0 && pricingReady && (
                      <Row
                        label="Additional Costs"
                        value={formatINR(calculation.additionalCostTotal)}
                      />
                    )}
                  </div>
                  <div className="border-t border-slate-300 pt-1.5 mt-1.5">
                    <Row
                      label="Total Internal Cost"
                      value={pricingReady ? formatINR(calculation.internalCost) : "—"}
                      bold
                    />
                    <Row
                      label={`Markup (${calculation.appliedMarkupPercent}%)`}
                      value={pricingReady ? formatINR(calculation.markupAmount) : "—"}
                    />
                    <Row
                      label="Gross Quotation"
                      value={pricingReady ? formatINR(calculation.grossQuotation) : "—"}
                      bold
                    />
                  </div>
                </div>
              )}

              {/* Client-facing totals aligned on identical px-4 rail */}
              <div className="space-y-2 text-[15px]">
                <div className="px-4 space-y-0.5">
                  {calculation.discountAmount > 0 && pricingReady && (
                    <Row
                      label="Discount Applied"
                      value={`-${formatINR(calculation.discountAmount)}`}
                      className="text-rose-600"
                      bold
                    />
                  )}
                  <Row
                    label="Package Cost (Before GST)"
                    value={pricingReady ? formatINR(calculation.netQuotation) : "—"}
                    bold
                  />
                  <Row
                    label={`GST (${calculation.gstPercent}%)`}
                    value={pricingReady ? formatINR(calculation.gstAmount) : "—"}
                    bold
                  />
                </div>
                <div className="rounded-xl bg-[#082154] px-4 py-3 text-white flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wide">
                    Final Payable
                  </span>
                  <span className="text-xl sm:text-2xl font-bold text-[#f5a623] tabular-nums">
                    {pricingReady ? formatINR(calculation.finalPayable) : "—"}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-center">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                      Per Person (Excl. GST)
                    </p>
                    <p className="mt-0.5 text-[15px] font-bold text-[#082154] tabular-nums">
                      {pricingReady ? formatINR(calculation.perPersonCost) : "—"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-center">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                      Per Person (Incl. GST)
                    </p>
                    <p className="mt-0.5 text-[15px] font-bold text-[#0b6e99] tabular-nums">
                      {pricingReady ? formatINR(calculation.perPersonWithGst) : "—"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Profitability (Managers/Admins only) */}
              {canSeeInternal && (
                <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/75 px-4 py-2">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-800">
                      Gross Profit
                    </p>
                    <p className="text-[15px] font-bold text-emerald-900 tabular-nums">
                      {pricingReady ? formatINR(calculation.grossProfit) : "—"}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-800">
                      Profit Margin
                    </p>
                    <p className="text-[15px] font-bold text-emerald-900 tabular-nums">
                      {pricingReady ? `${calculation.grossProfitMargin.toFixed(2)}%` : "—"}
                    </p>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => saveQuotation(false)}
                  disabled={saving}
                  className="col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-[#082154] py-2.5 text-sm font-semibold text-white hover:bg-[#0B6E99] transition-colors disabled:opacity-60"
                >
                  <Save className="h-4 w-4 text-[#f5a623]" />
                  {saving
                    ? isEditing
                      ? "Saving Changes…"
                      : "Saving…"
                    : isEditing
                      ? "Save Changes"
                      : "Save Quotation"}
                </button>

                <button
                  type="button"
                  onClick={handleSendWhatsApp}
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  <MessageCircle className="h-4 w-4" />
                  Send via WhatsApp
                </button>

                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0b6e99] py-2 text-xs font-semibold text-white hover:bg-[#082154] disabled:opacity-60"
                >
                  <Download className="h-4 w-4" />
                  Download PDF
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Eye className="h-4 w-4" />
                  Preview Quote
                </button>

                <button
                  type="button"
                  onClick={handleCopyQuote}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Copy Quote
                    </>
                  )}
                </button>

                {isEditing ? (
                  <button
                    type="button"
                    onClick={() => router.push("/quotes")}
                    disabled={saving}
                    className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
                  >
                    Cancel
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => saveQuotation(true)}
                    disabled={saving}
                    className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
                  >
                    Save as Draft
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Client Preview Modal */}
      {previewOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="flex max-h-[88vh] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 bg-[#082154] px-5 py-3.5 text-white">
              <div className="flex items-center gap-2">
                <Eye className="h-4 w-4 text-[#f5a623]" />
                <span className="text-sm font-bold">Client-Facing Quotation Preview</span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-800 bg-slate-50 border border-slate-200 rounded-xl p-4">
                {clientPreviewText}
              </pre>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 px-5 py-3 bg-slate-50">
              <button
                type="button"
                onClick={handleCopyQuote}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Copy Text
              </button>
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="rounded-lg bg-[#0b6e99] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#082154]"
              >
                Download PDF
              </button>
              <button
                type="button"
                onClick={handleSendWhatsApp}
                className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
              >
                Send via WhatsApp
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Row({
  label,
  value,
  bold,
  className,
}: {
  label: string;
  value: string;
  bold?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex items-center justify-between gap-3 py-1", className)}>
      <span
        className={cn(
          "min-w-0 truncate",
          bold ? "font-semibold text-[#082154]" : "font-medium text-slate-600"
        )}
      >
        {label}
      </span>
      <span
        className={cn(
          "shrink-0 text-right tabular-nums font-bold whitespace-nowrap",
          bold ? "text-[#082154]" : "text-slate-900"
        )}
      >
        {value}
      </span>
    </div>
  );
}
