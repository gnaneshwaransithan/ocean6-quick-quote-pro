"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Building2,
  CalendarDays,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { addDaysISO, formatDateIN } from "@/lib/utils/format";
import { FieldLabel, inputClassName, SectionCard } from "@/components/ui/FormPrimitives";

export interface StayDayDraft {
  id: string;
  stayDate: string; // YYYY-MM-DD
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

export function DayWiseStayPlan({
  stayDays,
  onChange,
  checkInDate,
  checkOutDate,
  nights,
  defaultDestinations,
  defaultRoomType,
}: {
  stayDays: StayDayDraft[];
  onChange: (next: StayDayDraft[]) => void;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  defaultDestinations: string[];
  defaultRoomType: string;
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

  const allDestinationNames = useMemo(() => {
    const set = new Set<string>();
    defaultDestinations.forEach((d) => d.trim() && set.add(d.trim()));
    masterDestinations.forEach((d) => d.name.trim() && set.add(d.name.trim()));
    stayDays.forEach((d) => d.destination.trim() && set.add(d.destination.trim()));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [defaultDestinations, masterDestinations, stayDays]);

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

  function getPropertiesForDestination(dest: string): string[] {
    const normalized = dest.trim().toLowerCase();
    const matching: string[] = [];
    const others: string[] = [];
    for (const p of masterProperties) {
      if (!normalized || p.destinationName.toLowerCase() === normalized) {
        if (!matching.includes(p.name)) matching.push(p.name);
      } else if (!others.includes(p.name)) {
        others.push(p.name);
      }
    }
    return [...matching, ...others];
  }

  function sortChronologically(list: StayDayDraft[]): StayDayDraft[] {
    return [...list].sort((a, b) => a.stayDate.localeCompare(b.stayDate));
  }

  function handleAddDay() {
    const sorted = sortChronologically(stayDays);
    const lastDate = sorted.length > 0 ? sorted[sorted.length - 1].stayDate : null;
    const suggestedDate = lastDate ? addDaysISO(lastDate, 1) : checkInDate;
    const suggestedRoom =
      sorted[sorted.length - 1]?.roomType ||
      allRoomTypeNames[0] ||
      defaultRoomType ||
      "Deluxe Room";

    const next = sortChronologically([
      ...stayDays,
      {
        id: crypto.randomUUID(),
        stayDate: suggestedDate,
        destination: "",
        propertyName: "",
        roomType: suggestedRoom,
        notes: "",
      },
    ]);
    onChange(next);
  }

  function handleAutoFillNights() {
    const count = Math.max(1, nights || 1);
    const room = allRoomTypeNames[0] || defaultRoomType || "Deluxe Room";
    const generated: StayDayDraft[] = [];
    for (let i = 0; i < count; i++) {
      generated.push({
        id: crypto.randomUUID(),
        stayDate: addDaysISO(checkInDate, i),
        destination: "",
        propertyName: "",
        roomType: room,
        notes: "",
      });
    }
    onChange(generated);
  }

  function handleUpdateDay(id: string, patch: Partial<StayDayDraft>) {
    const updated = stayDays.map((d) => (d.id === id ? { ...d, ...patch } : d));
    onChange(patch.stayDate !== undefined ? sortChronologically(updated) : updated);
  }

  function handleDeleteDay(id: string) {
    onChange(stayDays.filter((d) => d.id !== id));
  }

  function openAddModal(kind: ModalKind, dayId: string, currentDest = "") {
    setMasterFeedback(null);
    setAddKind(kind);
    setTargetDayId(dayId);
    setNewName("");
    setNewDestScope(currentDest || defaultDestinations[0] || "");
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

  // Chronological & date-range validation warnings
  const validationWarnings = useMemo(() => {
    const warnings: string[] = [];
    const seenDates = new Set<string>();
    for (const d of stayDays) {
      if (!d.stayDate) {
        warnings.push("One or more days are missing a stay date.");
        continue;
      }
      if (seenDates.has(d.stayDate)) {
        warnings.push(`Duplicate stay date detected: ${formatDateIN(d.stayDate)}.`);
      }
      seenDates.add(d.stayDate);
      if (checkInDate && d.stayDate < checkInDate) {
        warnings.push(
          `${formatDateIN(d.stayDate)} is before check-in (${formatDateIN(checkInDate)}).`
        );
      }
      if (checkOutDate && d.stayDate > checkOutDate) {
        warnings.push(
          `${formatDateIN(d.stayDate)} is after check-out (${formatDateIN(checkOutDate)}).`
        );
      }
      if (!d.destination.trim() || !d.propertyName.trim() || !d.roomType.trim()) {
        warnings.push(
          `Day on ${formatDateIN(d.stayDate)} is missing destination, hotel/property, or room type.`
        );
      }
    }
    return Array.from(new Set(warnings));
  }, [stayDays, checkInDate, checkOutDate]);

  return (
    <SectionCard
      title="Day-wise Stay Plan"
      subtitle="Included in saved quote & PDF voucher"
      icon={<CalendarDays className="h-4 w-4" />}
      headerAction={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleAutoFillNights}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#082154] hover:bg-slate-50"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#F5A623]" />
            Auto-Fill ({Math.max(1, nights)}N)
          </button>
          <button
            type="button"
            onClick={handleAddDay}
            className="inline-flex items-center gap-1 rounded-lg bg-[#082154] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0B6E99]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Day
          </button>
        </div>
      }
    >
      <div className="space-y-4">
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
              Stay Plan Notices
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
              No day-wise stay entries added yet
            </p>
            <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
              Add each travel day with its own destination, hotel/property, and room type.
              Entries are kept in chronological order and printed cleanly in the PDF voucher.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={handleAutoFillNights}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#082154] hover:bg-slate-50"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#F5A623]" />
                Auto-Fill {Math.max(1, nights)} Night(s)
              </button>
              <button
                type="button"
                onClick={handleAddDay}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#082154] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B6E99]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add First Day
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {stayDays.map((day, idx) => {
              return (
                <div
                  key={day.id}
                  className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center rounded-full bg-[#082154] px-2.5 py-0.5 text-[11px] font-bold text-white">
                        Day {idx + 1}
                      </span>
                      <span className="text-xs font-semibold text-[#0B6E99]">
                        {formatDateIN(day.stayDate)}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteDay(day.id)}
                      className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                      aria-label={`Delete Day ${idx + 1}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <FieldLabel required>Stay Date</FieldLabel>
                      <input
                        type="date"
                        value={day.stayDate}
                        onChange={(e) =>
                          handleUpdateDay(day.id, { stayDate: e.target.value })
                        }
                        className={inputClassName}
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <FieldLabel required>Destination</FieldLabel>
                        <button
                          type="button"
                          onClick={() => openAddModal("destination", day.id)}
                          className="text-[11px] font-semibold text-[#0B6E99] hover:underline"
                        >
                          + Add New
                        </button>
                      </div>
                      <input
                        type="text"
                        value={day.destination}
                        onChange={(e) =>
                          handleUpdateDay(day.id, { destination: e.target.value })
                        }
                        placeholder="e.g., Varkala"
                        className={inputClassName}
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <FieldLabel required>Hotel / Property</FieldLabel>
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
                        type="text"
                        value={day.propertyName}
                        onChange={(e) =>
                          handleUpdateDay(day.id, { propertyName: e.target.value })
                        }
                        placeholder="Type hotel / property name"
                        className={inputClassName}
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <FieldLabel required>Room Type</FieldLabel>
                        <button
                          type="button"
                          onClick={() => openAddModal("roomType", day.id)}
                          className="text-[11px] font-semibold text-[#0B6E99] hover:underline"
                        >
                          + Add New
                        </button>
                      </div>
                      <select
                        value={day.roomType}
                        onChange={(e) =>
                          handleUpdateDay(day.id, { roomType: e.target.value })
                        }
                        className={inputClassName}
                      >
                        <option value="">Select room type…</option>
                        {allRoomTypeNames.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <FieldLabel>Day Note (Optional)</FieldLabel>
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
