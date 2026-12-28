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
}

export function QuoteBuilder({ pricingConfig, userRole }: BuilderProps) {
  const router = useRouter();
  const canSeeInternal = userRole === "SUPER_ADMIN" || userRole === "MANAGER";
  const canOverride = userRole === "SUPER_ADMIN" || userRole === "MANAGER";

  const defaultCheckIn = useMemo(() => tomorrowISOInIST(), []);
  const defaultCheckOut = useMemo(() => addDaysISO(tomorrowISOInIST(), 2), []);

  // Guest state
  const [guestName, setGuestName] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [childAges, setChildAges] = useState<number[]>([]);

  // Destination & Travel state
  const [destinationInput, setDestinationInput] = useState("");
  const [destinations, setDestinations] = useState<string[]>([]);
  const [stateSearch, setStateSearch] = useState("");
  const [selectedStates, setSelectedStates] = useState<string[]>(["West Bengal"]);
  const [pickupPoint, setPickupPoint] = useState("");
  const [dropPoint, setDropPoint] = useState("");
  const [samePickupDrop, setSamePickupDrop] = useState(true);
  const [checkInDate, setCheckInDate] = useState(defaultCheckIn);
  const [checkOutDate, setCheckOutDate] = useState(defaultCheckOut);

  // Accommodation state
  const [roomCount, setRoomCount] = useState(1);
  const [occupancyType, setOccupancyType] = useState<OccupancyTypeInput>("DOUBLE");
  const [singleRooms, setSingleRooms] = useState(0);
  const [doubleRooms, setDoubleRooms] = useState(1);
  const [tripleRooms, setTripleRooms] = useState(0);
  const [accommodationCategoryCode, setAccommodationCategoryCode] = useState("DELUXE");
  const [mealPlan, setMealPlan] = useState<MealPlanInput>("CP");
  const [roomType, setRoomType] = useState("AC");
  const [extraBeds, setExtraBeds] = useState(0);
  const [roomRateOverride, setRoomRateOverride] = useState<string>("");
  const [extraBedRateOverride, setExtraBedRateOverride] = useState<string>("");

  // Transportation state
  const [vehicleCategoryCode, setVehicleCategoryCode] = useState("ETIOS_DZIRE");
  const [vehicleCount, setVehicleCount] = useState(1);
  const [vehicleType, setVehicleType] = useState("AC");
  const [vehicleRateOverride, setVehicleRateOverride] = useState<string>("");
  const [overrideIncludesRegionalSurcharge, setOverrideIncludesRegionalSurcharge] =
    useState(false);
  const [transportInclusions, setTransportInclusions] =
    useState<TransportInclusionsInput>({
      driverAllowance: true,
      toll: true,
      parking: true,
      fuel: true,
      interstateTaxes: false,
    });

  // Additional costs
  const [additionalCosts, setAdditionalCosts] = useState<AdditionalCostItemInput[]>([]);

  // Commercials
  const [discountType, setDiscountType] = useState<DiscountTypeInput>("NONE");
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [validityHours, setValidityHours] = useState<number>(
    pricingConfig.defaultValidityHours || 48
  );
  const [specialRemarks, setSpecialRemarks] = useState("");
  const [overrideReason, setOverrideReason] = useState("");

  // UI state
  const [saving, setSaving] = useState(false);
  const [savedQuote, setSavedQuote] = useState<{ id: string; quoteId: string } | null>(
    null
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
        occupancyType,
        singleRooms,
        doubleRooms,
        tripleRooms,
        accommodationCategoryCode,
        roomRateOverride:
          canOverride && roomRateOverride.trim() !== ""
            ? Number(roomRateOverride)
            : null,
        mealPlan,
        roomType,
        extraBeds,
        extraBedRateOverride:
          canOverride && extraBedRateOverride.trim() !== ""
            ? Number(extraBedRateOverride)
            : null,
        vehicleCategoryCode,
        vehicleCount,
        vehicleRateOverride:
          canOverride && vehicleRateOverride.trim() !== ""
            ? Number(vehicleRateOverride)
            : null,
        overrideIncludesRegionalSurcharge,
        vehicleType,
        transportInclusions,
        additionalCosts,
        discountType,
        discountValue,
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
    vehicleCategoryCode,
    vehicleCount,
    vehicleRateOverride,
    overrideIncludesRegionalSurcharge,
    vehicleType,
    transportInclusions,
    additionalCosts,
    discountType,
    discountValue,
    pricingConfig,
  ]);

  const filteredStates = useMemo(() => {
    const q = stateSearch.trim().toLowerCase();
    if (!q) return INDIAN_STATES_AND_UTS;
    return INDIAN_STATES_AND_UTS.filter((s) => s.toLowerCase().includes(q));
  }, [stateSearch]);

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
    setCheckOutDate(addDaysISO(checkInDate, n));
  }

  function handleCheckInChange(nextDate: string) {
    setCheckInDate(nextDate);
    if (diffDaysISO(nextDate, checkOutDate) < 1) {
      setCheckOutDate(addDaysISO(nextDate, Math.max(1, nights || 1)));
    }
  }

  function addDestinationTag() {
    const trimmed = destinationInput.trim();
    if (!trimmed) return;
    if (!destinations.includes(trimmed)) {
      setDestinations((prev) => [...prev, trimmed]);
    }
    setDestinationInput("");
  }

  function toggleState(st: string) {
    setSelectedStates((prev) =>
      prev.includes(st) ? prev.filter((x) => x !== st) : [...prev, st]
    );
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
      roomType,
      occupancyLabel: formatOccupancyLabel({
        occupancyType,
        singleRooms,
        doubleRooms,
        tripleRooms,
      }),
      mealPlan,
      extraBeds,
      vehicleCategoryName: calculation.vehicleCategoryName,
      vehicleCount,
      vehicleType,
      transportInclusions,
      netQuotation: calculation.netQuotation,
      perPersonCost: calculation.perPersonCost,
      gstPercent: calculation.gstPercent,
      gstAmount: calculation.gstAmount,
      finalPayable: calculation.finalPayable,
      perPersonWithGst: calculation.perPersonWithGst,
      specialRemarks: specialRemarks.trim() || null,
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

    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/quotations", {
        method: "POST",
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
          occupancyType,
          singleRooms,
          doubleRooms,
          tripleRooms,
          accommodationCategoryCode,
          roomRateOverride:
            canOverride && roomRateOverride.trim() !== ""
              ? Number(roomRateOverride)
              : null,
          mealPlan,
          roomType,
          extraBeds,
          extraBedRateOverride:
            canOverride && extraBedRateOverride.trim() !== ""
              ? Number(extraBedRateOverride)
              : null,
          vehicleCategoryCode,
          vehicleCount,
          vehicleRateOverride:
            canOverride && vehicleRateOverride.trim() !== ""
              ? Number(vehicleRateOverride)
              : null,
          overrideIncludesRegionalSurcharge,
          vehicleType,
          transportInclusions,
          additionalCosts: additionalCosts.filter((c) => c.name.trim() !== ""),
          discountType,
          discountValue,
          validityHours,
          specialRemarks,
          overrideReason,
          saveAsDraft,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "error", message: data.error || "Failed to save quotation." });
        return null;
      }

      const ref = { id: data.quotation.id as string, quoteId: data.quotation.quoteId as string };
      setSavedQuote(ref);
      setFeedback({
        type: "success",
        message: saveAsDraft
          ? `Draft saved with reference ${ref.quoteId}.`
          : `Quotation ${ref.quoteId} saved permanently with pricing snapshot.`,
      });
      return ref;
    } catch {
      setFeedback({ type: "error", message: "Network error while saving quotation." });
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

  function handleReset() {
    setGuestName("");
    setWhatsappNumber("");
    setGuestEmail("");
    setAdults(2);
    setChildren(0);
    setChildAges([]);
    setDestinationInput("");
    setDestinations([]);
    setSelectedStates(["West Bengal"]);
    setPickupPoint("");
    setDropPoint("");
    setSamePickupDrop(true);
    setCheckInDate(tomorrowISOInIST());
    setCheckOutDate(addDaysISO(tomorrowISOInIST(), 2));
    setRoomCount(1);
    setOccupancyType("DOUBLE");
    setSingleRooms(0);
    setDoubleRooms(1);
    setTripleRooms(0);
    setAccommodationCategoryCode("DELUXE");
    setMealPlan("CP");
    setRoomType("AC");
    setExtraBeds(0);
    setRoomRateOverride("");
    setExtraBedRateOverride("");
    setVehicleCategoryCode("ETIOS_DZIRE");
    setVehicleCount(1);
    setVehicleType("AC");
    setVehicleRateOverride("");
    setOverrideIncludesRegionalSurcharge(false);
    setAdditionalCosts([]);
    setDiscountType("NONE");
    setDiscountValue(0);
    setSpecialRemarks("");
    setOverrideReason("");
    setSavedQuote(null);
    setPendingShareLogId(null);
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
      validityHours,
      calculation,
      savedQuote,
    ]
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#082154] flex items-center gap-2">
            <FilePlus2 className="h-5 w-5 text-[#0e9aa7]" />
            Create New Quotation
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Live costing engine &bull; All dates in IST (DD/MM/YYYY) &bull; Currency: INR (₹)
            {savedQuote && (
              <span className="ml-2 inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                Saved: {savedQuote.quoteId}
              </span>
            )}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset / New
          </button>
          {savedQuote && (
            <button
              type="button"
              onClick={() => router.push("/quotes")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#0b6e99] bg-[#e6f6f7] px-3 py-2 text-xs font-semibold text-[#082154] hover:bg-teal-100"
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

      {/* Two-column layout on desktop */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12 items-start">
        {/* LEFT COLUMN: Inputs */}
        <div className="space-y-5 xl:col-span-7">
          {/* Guest Information */}
          <SectionCard
            title="Guest Information"
            subtitle="Mandatory contact details & passenger breakdown"
            icon={<User className="h-4 w-4" />}
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <FieldLabel htmlFor="guestName" required>
                  Guest Full Name
                </FieldLabel>
                <input
                  id="guestName"
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="e.g., Rahul Sharma"
                  className={inputClassName}
                />
              </div>

              <div>
                <FieldLabel htmlFor="countryCode" required>
                  Country Code
                </FieldLabel>
                <select
                  id="countryCode"
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  className={inputClassName}
                >
                  {COUNTRY_DIAL_CODES.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <FieldLabel htmlFor="whatsappNumber" required>
                  WhatsApp Number
                </FieldLabel>
                <input
                  id="whatsappNumber"
                  type="tel"
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder="98765 43210"
                  className={inputClassName}
                />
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

              <div className="sm:col-span-2">
                <FieldLabel htmlFor="guestEmail">Email Address (Optional)</FieldLabel>
                <input
                  id="guestEmail"
                  type="email"
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  placeholder="guest@example.com"
                  className={inputClassName}
                />
              </div>

              <div>
                <FieldLabel htmlFor="adults" required>
                  Adults (12+ yrs)
                </FieldLabel>
                <input
                  id="adults"
                  type="number"
                  min={1}
                  max={200}
                  value={adults}
                  onChange={(e) => setAdults(Math.max(1, Number(e.target.value) || 1))}
                  className={inputClassName}
                />
              </div>

              <div>
                <FieldLabel htmlFor="children">Children (0–11 yrs)</FieldLabel>
                <input
                  id="children"
                  type="number"
                  min={0}
                  max={50}
                  value={children}
                  onChange={(e) => handleChildrenChange(Number(e.target.value) || 0)}
                  className={inputClassName}
                />
              </div>

              {children > 0 && (
                <div className="sm:col-span-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="mb-2 text-xs font-semibold text-slate-700">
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

              <div className="sm:col-span-2 flex items-center justify-between rounded-lg bg-[#e6f6f7] px-3.5 py-2 text-xs font-semibold text-[#082154]">
                <span>Total Pax (Adults + Children)</span>
                <span className="text-base font-bold text-[#0b6e99]">
                  {calculation.totalPax} Guests
                </span>
              </div>
            </div>
          </SectionCard>

          {/* Destination & Travel */}
          <SectionCard
            title="Destination & Travel Details"
            subtitle="Multi-destination, state/UT selection & auto-synced dates"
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
                    onChange={(e) => setDestinationInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        addDestinationTag();
                      }
                    }}
                    placeholder="e.g., Darjeeling (press Enter to add multiple)"
                    className={inputClassName}
                  />
                  <button
                    type="button"
                    onClick={addDestinationTag}
                    className="shrink-0 rounded-lg bg-[#0b6e99] px-3 py-2 text-xs font-semibold text-white hover:bg-[#082154]"
                  >
                    + Add
                  </button>
                </div>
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
              </div>

              <div>
                <FieldLabel required>
                  Indian State / Union Territory (used for regional surcharge)
                </FieldLabel>
                <input
                  type="text"
                  value={stateSearch}
                  onChange={(e) => setStateSearch(e.target.value)}
                  placeholder="Search states / UTs (e.g., Rajasthan, Gujarat, Ladakh, West Bengal)…"
                  className={cn(inputClassName, "mb-2")}
                />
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
                      if (samePickupDrop) setDropPoint(e.target.value);
                    }}
                    placeholder="e.g., Bagdogra Airport (IXB)"
                    className={inputClassName}
                  />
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
                    onChange={(e) => setDropPoint(e.target.value)}
                    placeholder="Drop location"
                    className={inputClassName}
                  />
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
                    min={defaultCheckIn}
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
                    onChange={(e) => setCheckOutDate(e.target.value)}
                    className={inputClassName}
                  />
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
                  onChange={(e) => setAccommodationCategoryCode(e.target.value)}
                  className={inputClassName}
                >
                  {pricingConfig.accommodations.map((a) => (
                    <option key={a.code} value={a.code}>
                      {a.name}
                      {canSeeInternal ? ` (${formatINR(a.ratePerNight)}/night)` : ""}
                    </option>
                  ))}
                </select>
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
                  onChange={(e) => setOccupancyType(e.target.value as OccupancyTypeInput)}
                  className={inputClassName}
                >
                  <option value="SINGLE">Single Sharing</option>
                  <option value="DOUBLE">Double Sharing</option>
                  <option value="TRIPLE">Triple Sharing</option>
                  <option value="MIXED">Mixed Occupancy</option>
                </select>
              </div>

              <div>
                <FieldLabel htmlFor="mealPlan" required>
                  Meal Plan
                </FieldLabel>
                <select
                  id="mealPlan"
                  value={mealPlan}
                  onChange={(e) => setMealPlan(e.target.value as MealPlanInput)}
                  className={inputClassName}
                >
                  {Object.entries(MEAL_PLAN_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <FieldLabel htmlFor="roomType" required>
                  Room Type
                </FieldLabel>
                <select
                  id="roomType"
                  value={roomType}
                  onChange={(e) => setRoomType(e.target.value)}
                  className={inputClassName}
                >
                  <option value="AC">AC</option>
                  <option value="Non-AC">Non-AC</option>
                  <option value="As Available at Destination">As Available at Destination</option>
                </select>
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

          {/* Transportation */}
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
                    onChange={(e) => setVehicleCategoryCode(e.target.value)}
                    className={inputClassName}
                  >
                    {pricingConfig.vehicles.map((v) => (
                      <option key={v.code} value={v.code}>
                        {v.name} ({v.capacity} pax)
                        {canSeeInternal ? ` — ${formatINR(v.dailyRate)}/day` : ""}
                      </option>
                    ))}
                  </select>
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
                    onChange={(e) => setVehicleType(e.target.value)}
                    className={inputClassName}
                  >
                    <option value="AC">AC</option>
                    <option value="Non-AC">Non-AC</option>
                    <option value="As Applicable at Destination">
                      As Applicable at Destination
                    </option>
                  </select>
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
        </div>

        {/* RIGHT COLUMN: Sticky Live Costing & Actions */}
        <div className="space-y-4 xl:col-span-5 xl:sticky xl:top-5">
          {/* Validation Errors */}
          {calculation.errors.length > 0 && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800 space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 shrink-0" />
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
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900 space-y-1">
              <p className="font-bold flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 shrink-0 text-[#f5a623]" />
                Pricing & Destination Notices
              </p>
              <ul className="list-disc pl-5 space-y-0.5">
                {calculation.warnings.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Summary Card */}
          <div className="rounded-xl border border-slate-200 bg-white shadow-md overflow-hidden">
            <div className="bg-[#082154] px-5 py-3.5 text-white flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold">Live Quotation Summary</h2>
                <p className="text-[11px] text-slate-300">
                  {calculation.nights}N / {calculation.days}D &bull; {calculation.totalPax} Pax &bull;{" "}
                  {roomCount} Room(s)
                </p>
              </div>
              {calculation.isBlackoutApplied && (
                <span className="rounded-full bg-[#f5a623] px-2.5 py-0.5 text-[10px] font-bold text-[#082154] uppercase">
                  Blackout
                </span>
              )}
            </div>

            <div className="p-5 space-y-4">
              {/* Internal costing breakdown ONLY for SUPER_ADMIN & MANAGER */}
              {canSeeInternal && (
                <div className="space-y-1.5 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Internal Costing (Confidential)
                  </p>
                  <Row label="Accommodation" value={formatINR(calculation.accommodationCost)} />
                  {calculation.extraBedCost > 0 && (
                    <Row label="Extra Beds" value={formatINR(calculation.extraBedCost)} />
                  )}
                  {calculation.mealPlanCost > 0 && (
                    <Row label="Meal Plan Add-on" value={formatINR(calculation.mealPlanCost)} />
                  )}
                  <Row
                    label={`Base Vehicle Rate (${vehicleCount}×${calculation.days}d)`}
                    value={formatINR(calculation.baseVehicleDailyRate * vehicleCount * calculation.days)}
                  />
                  {calculation.isRegionalSurchargeApplied && (
                    <Row
                      label={`Regional Surcharge (${calculation.regionalSurchargePercent}%)`}
                      value={formatINR(calculation.regionalSurchargeAmount)}
                    />
                  )}
                  <Row label="Adjusted Transport" value={formatINR(calculation.transportCost)} />
                  {calculation.additionalCostTotal > 0 && (
                    <Row
                      label="Additional Costs"
                      value={formatINR(calculation.additionalCostTotal)}
                    />
                  )}
                  <div className="border-t border-slate-200 pt-1.5 mt-1.5">
                    <Row
                      label="Total Internal Cost"
                      value={formatINR(calculation.internalCost)}
                      bold
                    />
                    <Row
                      label={`Markup (${calculation.appliedMarkupPercent}%)`}
                      value={formatINR(calculation.markupAmount)}
                    />
                    <Row
                      label="Gross Quotation"
                      value={formatINR(calculation.grossQuotation)}
                    />
                  </div>
                </div>
              )}

              {/* Client-facing totals */}
              <div className="space-y-2 text-sm">
                {calculation.discountAmount > 0 && (
                  <Row
                    label="Discount Applied"
                    value={`-${formatINR(calculation.discountAmount)}`}
                    className="text-rose-600"
                  />
                )}
                <Row
                  label="Package Cost (Before GST)"
                  value={formatINR(calculation.netQuotation)}
                  bold
                />
                <Row
                  label={`GST (${calculation.gstPercent}%)`}
                  value={formatINR(calculation.gstAmount)}
                />
                <div className="rounded-lg bg-[#082154] p-3.5 text-white flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wide">
                    Final Payable
                  </span>
                  <span className="text-xl font-bold text-[#f5a623]">
                    {formatINR(calculation.finalPayable)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-center">
                    <p className="text-[10px] font-semibold uppercase text-slate-500">
                      Per Person (Excl. GST)
                    </p>
                    <p className="text-sm font-bold text-[#082154]">
                      {formatINR(calculation.perPersonCost)}
                    </p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-center">
                    <p className="text-[10px] font-semibold uppercase text-slate-500">
                      Per Person (Incl. GST)
                    </p>
                    <p className="text-sm font-bold text-[#0b6e99]">
                      {formatINR(calculation.perPersonWithGst)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Profitability (Managers/Admins only) */}
              {canSeeInternal && (
                <div className="grid grid-cols-2 gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3">
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-emerald-800">
                      Gross Profit
                    </p>
                    <p className="text-sm font-bold text-emerald-900">
                      {formatINR(calculation.grossProfit)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-semibold uppercase text-emerald-800">
                      Profit Margin
                    </p>
                    <p className="text-sm font-bold text-emerald-900">
                      {calculation.grossProfitMargin.toFixed(2)}%
                    </p>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => saveQuotation(false)}
                  disabled={saving}
                  className="col-span-2 inline-flex items-center justify-center gap-2 rounded-lg bg-[#082154] py-2.5 text-sm font-semibold text-white hover:bg-[#051638] disabled:opacity-60"
                >
                  <Save className="h-4 w-4 text-[#f5a623]" />
                  {saving ? "Saving…" : "Save Quotation"}
                </button>

                <button
                  type="button"
                  onClick={handleSendWhatsApp}
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-600 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  <MessageCircle className="h-4 w-4" />
                  Send via WhatsApp
                </button>

                <button
                  type="button"
                  onClick={handleDownloadPdf}
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0b6e99] py-2 text-xs font-semibold text-white hover:bg-[#082154] disabled:opacity-60"
                >
                  <Download className="h-4 w-4" />
                  Download PDF
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewOpen(true)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Eye className="h-4 w-4" />
                  Preview Quote
                </button>

                <button
                  type="button"
                  onClick={handleCopyQuote}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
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

                <button
                  type="button"
                  onClick={() => saveQuotation(true)}
                  disabled={saving}
                  className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60"
                >
                  Save as Draft
                </button>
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
    <div className={cn("flex items-center justify-between gap-2", className)}>
      <span className={bold ? "font-semibold text-[#082154]" : "text-slate-600"}>
        {label}
      </span>
      <span className={bold ? "font-bold text-[#082154]" : "font-medium text-slate-800"}>
        {value}
      </span>
    </div>
  );
}
