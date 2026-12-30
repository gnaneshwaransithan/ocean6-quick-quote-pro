"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Building2,
  CalendarDays,
  Plus,
  Trash2,
} from "lucide-react";
import { addDaysISO, cn, diffDaysISO, formatDateIN } from "@/lib/utils/format";
import { FieldLabel, inputClassName, SectionCard } from "@/components/ui/FormPrimitives";

export interface StayDayDraft {
  id: string;
  stayDate: string; // Check-in date (YYYY-MM-DD) — persisted to DB
  checkOutDate?: string; // Check-out date (YYYY-MM-DD) for stay range display
  destination: string;
  propertyName: string;
  roomType: string;
  notes?: string;
}

interface MasterDestination {
  id: string;
  name: string;
  stateName?: string | null;
}

interface MasterProperty {
  id: string;
  name: string;
  destinationName: string;
  defaultRoomType?: string | null;
}

interface MasterRoomType {
  id: string;
  name: string;
}

type ModalKind = "destination" | "property" | "roomType" | null;

const MONTHS_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

function formatReadableDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec((iso || "").trim());
  if (!m) return formatDateIN(iso);
  return `${m[3]} ${MONTHS_SHORT[Number(m[2]) - 1] ?? m[2]} ${m[1]}`;
}

export function getAllowedTripDates(checkInDate: string, checkOutDate: string): string[] {
  if (!checkInDate || !checkOutDate) return [];
  const diff = diffDaysISO(checkInDate, checkOutDate);
  if (diff < 0) return [];
  const totalDays = Math.min(diff + 1, 61);
  const dates: string[] = [];
  for (let i = 0; i < totalDays; i++) {
    dates.push(addDaysISO(checkInDate, i));
  }
  return dates;
}

export function DayWiseStayPlan({
  stayDays,
  onChange,
  checkInDate,
  checkOutDate,
  nights,
  defaultRoomType,
  fieldErrors = {},
  onClearFieldError,
}: {
  stayDays: StayDayDraft[];
  onChange: (next: StayDayDraft[]) => void;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  defaultDestinations: string[];
  defaultRoomType: string;
  fieldErrors?: Record<string, string>;
  onClearFieldError?: (fieldKey: string) => void;
}) {
  const [masterDestinations, setMasterDestinations] = useState<MasterDestination[]>([]);
  const [masterProperties, setMasterProperties] = useState<MasterProperty[]>([]);
  const [masterRoomTypes, setMasterRoomTypes] = useState<MasterRoomType[]>([]);
  const [savingMaster, setSavingMaster] = useState(false);
  const [masterFeedback, setMasterFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  // Inline "+ Add New" master record dialog state
  const [addKind, setAddKind] = useState<ModalKind>(null);
  const [targetDayId, setTargetDayId] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [newDestScope, setNewDestScope] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/master-data/stay-plan")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setMasterDestinations(data.destinations ?? []);
        setMasterProperties(data.properties ?? []);
        setMasterRoomTypes(data.roomTypes ?? []);
      })
      .catch(() => {
        // Keep graceful fallback
      });
    return () => {
      active = false;
    };
  }, []);

  const maxNights = Math.max(1, nights || 1);
  const latestCheckOut = useMemo(() => {
    if (stayDays.length === 0) return "";
    return stayDays.reduce((max, d) => {
      const out = d.checkOutDate || d.stayDate;
      return out > max ? out : max;
    }, "");
  }, [stayDays]);
  const tripEndCovered = Boolean(checkOutDate) && latestCheckOut >= checkOutDate;
  const canAddMore = stayDays.length < maxNights && !tripEndCovered;

  const allRoomTypeNames = useMemo(() => {
    const set = new Set<string>([
      "Standard Room",
      "Deluxe Room",
      "Super Deluxe Room",
      "Premium Room",
      "Executive Suite",
      "Family Room",
    ]);
    masterRoomTypes.forEach((r) => r.name.trim() && set.add(r.name.trim()));
    stayDays.forEach((d) => d.roomType.trim() && set.add(d.roomType.trim()));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [masterRoomTypes, stayDays]);

  function sortChronologically(list: StayDayDraft[]): StayDayDraft[] {
    return [...list].sort((a, b) => a.stayDate.localeCompare(b.stayDate));
  }

  function handleAddDay() {
    if (!canAddMore) return;
    const sorted = sortChronologically(stayDays);
    const last = sorted[sorted.length - 1];

    // Default Check-in: main check-in for first card, else previous card's check-out (capped to trip end)
    let nextIn = checkInDate;
    if (last) {
      const candidate = last.checkOutDate || addDaysISO(last.stayDate, 1);
      nextIn = candidate <= checkOutDate ? candidate : checkOutDate;
    }

    // Default Check-out: next day (capped to main check-out date)
    const candidateOut = addDaysISO(nextIn, 1);
    const nextOut = candidateOut <= checkOutDate ? candidateOut : checkOutDate;

    const suggestedRoom =
      last?.roomType || allRoomTypeNames[0] || defaultRoomType || "Deluxe Room";

    const next = sortChronologically([
      ...stayDays,
      {
        id: crypto.randomUUID(),
        stayDate: nextIn,
        checkOutDate: nextOut,
        destination: "",
        propertyName: "",
        roomType: suggestedRoom,
        notes: "",
      },
    ]);
    onChange(next);
    onClearFieldError?.("stayDaysIncomplete");
  }

  function handleUpdateDay(id: string, patch: Partial<StayDayDraft>) {
    const updated = stayDays.map((d) => {
      if (d.id !== id) return d;
      const merged = { ...d, ...patch };
      // Keep card Check-out >= Check-in and within trip range
      if (patch.stayDate !== undefined && merged.checkOutDate && merged.checkOutDate < merged.stayDate) {
        merged.checkOutDate = merged.stayDate;
      }
      return merged;
    });
    onChange(patch.stayDate !== undefined ? sortChronologically(updated) : updated);
    if (onClearFieldError) {
      if (patch.stayDate !== undefined) onClearFieldError(`stayDay_${id}_stayDate`);
      if (patch.checkOutDate !== undefined) onClearFieldError(`stayDay_${id}_checkOutDate`);
      if (patch.destination !== undefined) onClearFieldError(`stayDay_${id}_destination`);
      if (patch.propertyName !== undefined) onClearFieldError(`stayDay_${id}_propertyName`);
      if (patch.roomType !== undefined) onClearFieldError(`stayDay_${id}_roomType`);
    }
  }

  function handleDeleteDay(id: string) {
    onChange(stayDays.filter((d) => d.id !== id));
  }

  function openAddModal(kind: ModalKind, dayId: string, currentDest = "") {
    setMasterFeedback(null);
    setAddKind(kind);
    setTargetDayId(dayId);
    setNewName("");
    setNewDestScope(currentDest);
  }

  async function handleSaveMasterItem(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!addKind || !trimmed) return;

    setSavingMaster(true);
    setMasterFeedback(null);
    try {
      const payload =
        addKind === "destination"
          ? { type: "destination", name: trimmed }
          : addKind === "property"
            ? { type: "property", name: trimmed, destinationName: newDestScope.trim() }
            : { type: "roomType", name: trimmed };

      const res = await fetch("/api/master-data/stay-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setMasterFeedback({
          type: "error",
          message: data.error || "Could not save reusable master record.",
        });
        return;
      }

      if (addKind === "destination") {
        setMasterDestinations((prev) =>
          prev.some((x) => x.name.toLowerCase() === trimmed.toLowerCase())
            ? prev
            : [...prev, data.item].sort((a, b) => a.name.localeCompare(b.name))
        );
        if (targetDayId) handleUpdateDay(targetDayId, { destination: data.item.name });
      } else if (addKind === "property") {
        setMasterProperties((prev) =>
          prev.some(
            (x) =>
              x.name.toLowerCase() === trimmed.toLowerCase() &&
              x.destinationName.toLowerCase() === newDestScope.trim().toLowerCase()
          )
            ? prev
            : [...prev, data.item]
        );
        if (targetDayId) handleUpdateDay(targetDayId, { propertyName: data.item.name });
      } else {
        setMasterRoomTypes((prev) =>
          prev.some((x) => x.name.toLowerCase() === trimmed.toLowerCase())
            ? prev
            : [...prev, data.item].sort((a, b) => a.name.localeCompare(b.name))
        );
        if (targetDayId) handleUpdateDay(targetDayId, { roomType: data.item.name });
      }

      setMasterFeedback({
        type: "success",
        message: `Saved "${trimmed}" for reuse in future quotes.`,
      });
      setAddKind(null);
      setTargetDayId(null);
    } catch {
      setMasterFeedback({
        type: "error",
        message: "Network error while saving master data.",
      });
    } finally {
      setSavingMaster(false);
    }
  }

  void masterDestinations;
  void masterProperties;

  const validationWarnings = useMemo(() => {
    const warnings: string[] = [];
    if (stayDays.length === 0) return warnings;

    for (const d of stayDays) {
      const out = d.checkOutDate || d.stayDate;
      if (!d.stayDate || !out) {
        warnings.push("Please select both Check-in and Check-out dates for every stay entry.");
      } else if (d.stayDate < checkInDate || out > checkOutDate) {
        warnings.push(
          `Dates ${formatDateIN(d.stayDate)} – ${formatDateIN(out)} must be within trip dates (${formatDateIN(checkInDate)} – ${formatDateIN(checkOutDate)}).`
        );
      } else if (out < d.stayDate) {
        warnings.push(
          `Check-out date (${formatDateIN(out)}) cannot be before Check-in date (${formatDateIN(d.stayDate)}).`
        );
      }
      if (!d.destination.trim() || !d.propertyName.trim() || !d.roomType.trim()) {
        const heading =
          d.stayDate && out && out !== d.stayDate
            ? `${formatReadableDate(d.stayDate)} – ${formatReadableDate(out)}`
            : formatReadableDate(d.stayDate);
        warnings.push(`${heading} is missing destination, hotel/property, or room type.`);
      }
    }
    if (checkOutDate && !tripEndCovered) {
      warnings.push(
        `Stay plan must cover up to your check-out date (${formatDateIN(checkOutDate)}). Currently covered up to ${formatDateIN(latestCheckOut)}. Click 'Add Day' to add the remaining stay.`
      );
    }
    return Array.from(new Set(warnings));
  }, [stayDays, checkInDate, checkOutDate, tripEndCovered, latestCheckOut]);

  return (
    <SectionCard
      title="Day-wise Stay Plan"
      subtitle="Click Add Day to enter each stay with Check-in & Check-out dates"
      icon={<CalendarDays className="h-4 w-4" />}
      headerAction={
        <button
          type="button"
          onClick={handleAddDay}
          disabled={!canAddMore}
          title={
            canAddMore
              ? "Add a stay entry"
              : tripEndCovered
                ? `Trip end date (${formatDateIN(checkOutDate)}) is already covered`
                : `Maximum ${maxNights} night(s) reached for selected trip dates`
          }
          className="inline-flex items-center gap-1 rounded-lg bg-[#082154] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0B6E99] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
        >
          <Plus className="h-3.5 w-3.5" />
          {canAddMore ? "Add Day" : tripEndCovered ? "Trip Covered" : `Max (${maxNights})`}
        </button>
      }
    >
      <div className="space-y-4">
        {/* Read-only Trip Dates bar synced from Tab 2 */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#0B6E99]/20 bg-[#EBF4FA]/70 px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold uppercase tracking-wide text-[#0B6E99]">
              Trip Dates:
            </span>
            <span className="font-bold text-[#082154] tabular-nums">
              {formatDateIN(checkInDate)} – {formatDateIN(checkOutDate)}
            </span>
          </div>
          <span className="text-xs font-semibold text-slate-600">
            {nights} Night{nights === 1 ? "" : "s"} / {nights + 1} Day
            {nights + 1 === 1 ? "" : "s"} &bull; {stayDays.length}/{maxNights} added
          </span>
        </div>

        {masterFeedback && (
          <div
            className={`rounded-xl border px-3.5 py-2 text-xs font-medium ${
              masterFeedback.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-800"
            }`}
          >
            {masterFeedback.message}
          </div>
        )}

        {validationWarnings.length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 space-y-1">
            <p className="font-bold flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#F5A623]" />
              Complete Stay Plan Details
            </p>
            <ul className="list-disc pl-5 space-y-0.5">
              {validationWarnings.map((w, i) => (
                <li key={i}>{w}</li>
              ))}
            </ul>
          </div>
        )}

        {stayDays.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-5 py-8 text-center">
            <Building2 className="mx-auto h-7 w-7 text-[#0B6E99]/60 mb-2" />
            <p className="text-sm font-semibold text-[#082154]">
              No stay entries added yet
            </p>
            <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
              Click <strong>Add Day</strong> above to add a stay with its own Check-in Date,
              Check-out Date, destination, hotel/property, and room type.
            </p>
            <div className="mt-4 flex justify-center">
              <button
                type="button"
                onClick={handleAddDay}
                disabled={!canAddMore}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#082154] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B6E99] disabled:opacity-60"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Day
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {stayDays.map((day) => {
              const effectiveOut = day.checkOutDate || day.stayDate;
              const dateRangeHeading =
                day.stayDate && effectiveOut && effectiveOut !== day.stayDate
                  ? `${formatReadableDate(day.stayDate)} – ${formatReadableDate(effectiveOut)}`
                  : formatReadableDate(day.stayDate);

              const inErr = fieldErrors[`stayDay_${day.id}_stayDate`];
              const outErr = fieldErrors[`stayDay_${day.id}_checkOutDate`];
              const destErr = fieldErrors[`stayDay_${day.id}_destination`];
              const propErr = fieldErrors[`stayDay_${day.id}_propertyName`];
              const roomErr = fieldErrors[`stayDay_${day.id}_roomType`];

              return (
                <div
                  key={day.id}
                  className={cn(
                    "rounded-xl border bg-[#F8FAFC] p-4 space-y-3",
                    inErr || outErr || destErr || propErr || roomErr
                      ? "border-rose-300 ring-1 ring-rose-200"
                      : "border-slate-200"
                  )}
                >
                  {/* Automatic date-range heading badge synced from this card's Check-in & Check-out */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#082154] px-3 py-1 text-xs font-bold text-white tabular-nums">
                      <CalendarDays className="h-3 w-3 text-[#F5A623]" />
                      {dateRangeHeading}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteDay(day.id)}
                      className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                      aria-label={`Remove entry for ${dateRangeHeading}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Check-in & Check-out date inputs inside each card (bounded to main trip dates) */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <FieldLabel htmlFor={`stayDay_${day.id}_stayDate`} required>
                        Check-in Date
                      </FieldLabel>
                      <input
                        id={`stayDay_${day.id}_stayDate`}
                        type="date"
                        min={checkInDate}
                        max={checkOutDate}
                        value={day.stayDate}
                        onChange={(e) =>
                          handleUpdateDay(day.id, { stayDate: e.target.value })
                        }
                        className={cn(
                          inputClassName,
                          inErr && "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
                        )}
                      />
                      {inErr && (
                        <p className="mt-1 text-[11px] font-medium text-rose-600">{inErr}</p>
                      )}
                    </div>

                    <div>
                      <FieldLabel htmlFor={`stayDay_${day.id}_checkOutDate`} required>
                        Check-out Date
                      </FieldLabel>
                      <input
                        id={`stayDay_${day.id}_checkOutDate`}
                        type="date"
                        min={day.stayDate || checkInDate}
                        max={checkOutDate}
                        value={effectiveOut}
                        onChange={(e) =>
                          handleUpdateDay(day.id, { checkOutDate: e.target.value })
                        }
                        className={cn(
                          inputClassName,
                          outErr && "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
                        )}
                      />
                      {outErr && (
                        <p className="mt-1 text-[11px] font-medium text-rose-600">{outErr}</p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <FieldLabel htmlFor={`stayDay_${day.id}_destination`} required>
                          Destination
                        </FieldLabel>
                        <button
                          type="button"
                          onClick={() => openAddModal("destination", day.id)}
                          className="text-[11px] font-semibold text-[#0B6E99] hover:underline"
                        >
                          + Add New
                        </button>
                      </div>
                      <input
                        id={`stayDay_${day.id}_destination`}
                        type="text"
                        value={day.destination}
                        onChange={(e) =>
                          handleUpdateDay(day.id, { destination: e.target.value })
                        }
                        placeholder="e.g., Munnar"
                        className={cn(
                          inputClassName,
                          destErr && "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
                        )}
                      />
                      {destErr && (
                        <p className="mt-1 text-[11px] font-medium text-rose-600">{destErr}</p>
                      )}
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <FieldLabel htmlFor={`stayDay_${day.id}_propertyName`} required>
                          Hotel / Property
                        </FieldLabel>
                        <button
                          type="button"
                          onClick={() =>
                            openAddModal("property", day.id, day.destination)
                          }
                          className="text-[11px] font-semibold text-[#0B6E99] hover:underline"
                        >
                          + Add New
                        </button>
                      </div>
                      <input
                        id={`stayDay_${day.id}_propertyName`}
                        type="text"
                        value={day.propertyName}
                        onChange={(e) =>
                          handleUpdateDay(day.id, { propertyName: e.target.value })
                        }
                        placeholder="Type hotel / property name"
                        className={cn(
                          inputClassName,
                          propErr && "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
                        )}
                      />
                      {propErr && (
                        <p className="mt-1 text-[11px] font-medium text-rose-600">{propErr}</p>
                      )}
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <FieldLabel htmlFor={`stayDay_${day.id}_roomType`} required>
                          Room Type
                        </FieldLabel>
                        <button
                          type="button"
                          onClick={() => openAddModal("roomType", day.id)}
                          className="text-[11px] font-semibold text-[#0B6E99] hover:underline"
                        >
                          + Add New
                        </button>
                      </div>
                      <select
                        id={`stayDay_${day.id}_roomType`}
                        value={day.roomType}
                        onChange={(e) =>
                          handleUpdateDay(day.id, { roomType: e.target.value })
                        }
                        className={cn(
                          inputClassName,
                          roomErr && "border-rose-400 focus:border-rose-500 focus:ring-rose-200"
                        )}
                      >
                        <option value="">Select room type…</option>
                        {allRoomTypeNames.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                      {roomErr && (
                        <p className="mt-1 text-[11px] font-medium text-rose-600">{roomErr}</p>
                      )}
                    </div>

                    <div className="sm:col-span-3">
                      <FieldLabel>Plan / Note (Optional)</FieldLabel>
                      <input
                        type="text"
                        value={day.notes ?? ""}
                        onChange={(e) =>
                          handleUpdateDay(day.id, { notes: e.target.value })
                        }
                        placeholder="e.g., Early check-in requested, Mall Road view room…"
                        className={inputClassName}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Inline modal for saving new reusable Destination / Property / Room Type */}
      {addKind && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleSaveMasterItem}
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl space-y-4"
          >
            <h3 className="text-base font-bold text-[#082154]">
              Add New{" "}
              {addKind === "destination"
                ? "Destination"
                : addKind === "property"
                  ? "Hotel / Property"
                  : "Room Type"}
            </h3>
            <p className="text-xs text-slate-500">
              Saved permanently as reusable master data for future quotes.
            </p>
            <div>
              <FieldLabel required>Name</FieldLabel>
              <input
                type="text"
                required
                autoFocus
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder={
                  addKind === "destination"
                    ? "e.g., Kalimpong"
                    : addKind === "property"
                      ? "e.g., Mayfair Hill Resort"
                      : "e.g., Club Valley View Room"
                }
                className={inputClassName}
              />
            </div>
            {addKind === "property" && (
              <div>
                <FieldLabel>Destination (Optional)</FieldLabel>
                <input
                  type="text"
                  value={newDestScope}
                  onChange={(e) => setNewDestScope(e.target.value)}
                  placeholder="e.g., Darjeeling"
                  className={inputClassName}
                />
              </div>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setAddKind(null)}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingMaster}
                className="rounded-xl bg-[#082154] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B6E99] disabled:opacity-60"
              >
                {savingMaster ? "Saving…" : "Save & Select"}
              </button>
            </div>
          </form>
        </div>
      )}
    </SectionCard>
  );
}
