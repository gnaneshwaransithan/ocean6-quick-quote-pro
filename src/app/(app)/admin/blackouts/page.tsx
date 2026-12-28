"use client";

import React, { useEffect, useState } from "react";
import { CalendarOff, Plus, Trash2 } from "lucide-react";
import { FieldLabel, inputClassName, SectionCard } from "@/components/ui/FormPrimitives";
import { formatDateIN } from "@/lib/utils/format";

interface BlackoutRow {
  id: string;
  name: string;
  isRecurringAnnual: boolean;
  startDate?: string | null;
  endDate?: string | null;
  startMonth?: number | null;
  startDay?: number | null;
  endMonth?: number | null;
  endDay?: number | null;
  applicableState?: string | null;
  applicableDestination?: string | null;
  markupPercent: number | string;
  isActive: boolean;
}

export default function BlackoutDatesPage() {
  const [rules, setRules] = useState<BlackoutRow[]>([]);
  const [name, setName] = useState("");
  const [isRecurringAnnual, setIsRecurringAnnual] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [startMonth, setStartMonth] = useState(12);
  const [startDay, setStartDay] = useState(20);
  const [endMonth, setEndMonth] = useState(1);
  const [endDay, setEndDay] = useState(5);
  const [applicableState, setApplicableState] = useState("");
  const [markupPercent, setMarkupPercent] = useState(35);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function loadRules() {
    const res = await fetch("/api/blackouts");
    if (res.ok) {
      const data = await res.json();
      setRules(data.rules ?? []);
    }
  }

  useEffect(() => {
    loadRules();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/blackouts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        isRecurringAnnual,
        startDate: isRecurringAnnual ? null : startDate,
        endDate: isRecurringAnnual ? null : endDate,
        startMonth: isRecurringAnnual ? startMonth : null,
        startDay: isRecurringAnnual ? startDay : null,
        endMonth: isRecurringAnnual ? endMonth : null,
        endDay: isRecurringAnnual ? endDay : null,
        applicableState: applicableState || null,
        markupPercent,
        isActive: true,
      }),
    });
    if (res.ok) {
      setName("");
      setFeedback("Blackout rule created.");
      loadRules();
    }
  }

  async function toggleRule(rule: BlackoutRow) {
    await fetch(`/api/blackouts/${rule.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !rule.isActive }),
    });
    loadRules();
  }

  async function deleteRule(id: string) {
    await fetch(`/api/blackouts/${id}`, { method: "DELETE" });
    loadRules();
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#082154] flex items-center gap-2">
          <CalendarOff className="h-5 w-5 text-[#f5a623]" />
          Blackout &amp; Peak-Season Rules
        </h1>
        <p className="text-xs text-slate-500">
          Overlapping rules apply the highest markup percentage only (never combined).
        </p>
      </div>

      {feedback && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-800">
          {feedback}
        </div>
      )}

      <SectionCard title="Add Blackout Period">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <FieldLabel required>Event Name</FieldLabel>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Diwali Peak Season, Durga Puja, Holi"
                className={inputClassName}
              />
            </div>
            <div>
              <FieldLabel required>Markup (%)</FieldLabel>
              <input
                type="number"
                required
                min={0}
                max={200}
                value={markupPercent}
                onChange={(e) => setMarkupPercent(Number(e.target.value))}
                className={inputClassName}
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isRecurringAnnual}
              onChange={(e) => setIsRecurringAnnual(e.target.checked)}
            />
            Recurring annually (supports year-crossing like 20 Dec – 5 Jan)
          </label>

          {isRecurringAnnual ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <FieldLabel>Start Month (1–12)</FieldLabel>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={startMonth}
                  onChange={(e) => setStartMonth(Number(e.target.value))}
                  className={inputClassName}
                />
              </div>
              <div>
                <FieldLabel>Start Day</FieldLabel>
                <input
                  type="number"
                  min={1}
                  max={31}
                  value={startDay}
                  onChange={(e) => setStartDay(Number(e.target.value))}
                  className={inputClassName}
                />
              </div>
              <div>
                <FieldLabel>End Month (1–12)</FieldLabel>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={endMonth}
                  onChange={(e) => setEndMonth(Number(e.target.value))}
                  className={inputClassName}
                />
              </div>
              <div>
                <FieldLabel>End Day</FieldLabel>
                <input
                  type="number"
                  min={1}
                  max={31}
                  value={endDay}
                  onChange={(e) => setEndDay(Number(e.target.value))}
                  className={inputClassName}
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <FieldLabel required>Start Date</FieldLabel>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className={inputClassName}
                />
              </div>
              <div>
                <FieldLabel required>End Date</FieldLabel>
                <input
                  type="date"
                  required
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className={inputClassName}
                />
              </div>
              <div>
                <FieldLabel>State Scope (Optional)</FieldLabel>
                <input
                  value={applicableState}
                  onChange={(e) => setApplicableState(e.target.value)}
                  placeholder="All states"
                  className={inputClassName}
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#082154] px-4 py-2 text-xs font-semibold text-white hover:bg-[#051638]"
          >
            <Plus className="h-3.5 w-3.5 text-[#f5a623]" />
            Create Rule
          </button>
        </form>
      </SectionCard>

      <SectionCard title="Configured Blackout Rules">
        <div className="space-y-2.5">
          {rules.map((r) => (
            <div
              key={r.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs"
            >
              <div>
                <p className="font-bold text-[#082154]">{r.name}</p>
                <p className="text-slate-500">
                  {r.isRecurringAnnual
                    ? `Annual: ${r.startDay}/${r.startMonth} → ${r.endDay}/${r.endMonth}`
                    : `${formatDateIN(r.startDate)} → ${formatDateIN(r.endDate)}`}
                  {r.applicableState ? ` • State: ${r.applicableState}` : " • All India"}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="rounded-full bg-[#fff7e6] border border-amber-200 px-2.5 py-0.5 font-bold text-amber-800">
                  {Number(r.markupPercent)}% Markup
                </span>
                <button
                  type="button"
                  onClick={() => toggleRule(r)}
                  className={`rounded-lg px-2.5 py-1 font-semibold ${
                    r.isActive
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {r.isActive ? "Active" : "Inactive"}
                </button>
                <button
                  type="button"
                  onClick={() => deleteRule(r.id)}
                  className="rounded p-1 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
