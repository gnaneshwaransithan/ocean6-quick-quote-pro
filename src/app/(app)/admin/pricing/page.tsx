"use client";

import React, { useEffect, useState } from "react";
import { Save, SlidersHorizontal, Trash2 } from "lucide-react";
import { INDIAN_STATES_AND_UTS } from "@/lib/constants/india";
import { FieldLabel, inputClassName, SectionCard } from "@/components/ui/FormPrimitives";

interface PricingConfig {
  companyName: string;
  logoPath: string;
  regularMarkupPercent: number;
  blackoutMarkupPercent: number;
  gstPercent: number;
  cardChargePercent: number;
  maxDiscountPercent: number;
  defaultValidityHours: number;
  quoteIdPrefix: string;
  contactNumbers: string;
  termsUrl: string;
  accommodations: Array<{
    code: string;
    name: string;
    ratePerNight: number;
    extraBedRate: number;
    mealPlanEpDelta: number;
    mealPlanCpDelta: number;
    mealPlanMapDelta: number;
    mealPlanApDelta: number;
    defaultRoomType: string;
  }>;
  vehicles: Array<{
    code: string;
    name: string;
    capacity: number;
    dailyRate: number;
    defaultVehicleType: string;
  }>;
  regionalSurcharges: Array<{
    stateName: string;
    surchargePercent: number;
    isActive: boolean;
  }>;
}

export default function AdminPricingPage() {
  const [config, setConfig] = useState<PricingConfig | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [newState, setNewState] = useState("Rajasthan");
  const [newStatePct, setNewStatePct] = useState(20);

  async function loadConfig() {
    const res = await fetch("/api/pricing/config");
    if (res.ok) {
      setConfig(await res.json());
    } else {
      setError("You do not have permission to access Pricing Configuration.");
    }
  }

  useEffect(() => {
    loadConfig();
  }, []);

  async function patchConfig(body: unknown, successMsg: string) {
    setFeedback(null);
    setError(null);
    const res = await fetch("/api/pricing/config", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Update failed.");
      return;
    }
    setConfig(data);
    setFeedback(successMsg);
  }

  if (error && !config) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">
        {error}
      </div>
    );
  }

  if (!config) {
    return <div className="py-10 text-center text-sm text-slate-500">Loading pricing rules…</div>;
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#082154] flex items-center gap-2">
          <SlidersHorizontal className="h-5 w-5 text-[#0e9aa7]" />
          Pricing Configuration
        </h1>
        <p className="text-xs text-slate-500">
          Changes apply to new quotations only. Historical quotations retain their immutable pricing snapshots.
        </p>
      </div>

      {feedback && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-800">
          {feedback}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-medium text-rose-800">
          {error}
        </div>
      )}

      {/* Global Commercial Rules */}
      <SectionCard title="Global Commercial & Branding Settings">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <FieldLabel>Regular Markup (%)</FieldLabel>
            <input
              type="number"
              value={config.regularMarkupPercent}
              onChange={(e) =>
                setConfig({ ...config, regularMarkupPercent: Number(e.target.value) })
              }
              className={inputClassName}
            />
          </div>
          <div>
            <FieldLabel>Default Blackout Markup (%)</FieldLabel>
            <input
              type="number"
              value={config.blackoutMarkupPercent}
              onChange={(e) =>
                setConfig({ ...config, blackoutMarkupPercent: Number(e.target.value) })
              }
              className={inputClassName}
            />
          </div>
          <div>
            <FieldLabel>GST (%)</FieldLabel>
            <input
              type="number"
              value={config.gstPercent}
              onChange={(e) =>
                setConfig({ ...config, gstPercent: Number(e.target.value) })
              }
              className={inputClassName}
            />
          </div>
          <div>
            <FieldLabel>Card Charges (%)</FieldLabel>
            <input
              type="number"
              value={config.cardChargePercent}
              onChange={(e) =>
                setConfig({ ...config, cardChargePercent: Number(e.target.value) })
              }
              className={inputClassName}
            />
          </div>
          <div>
            <FieldLabel>Default Validity (Hours)</FieldLabel>
            <input
              type="number"
              value={config.defaultValidityHours}
              onChange={(e) =>
                setConfig({ ...config, defaultValidityHours: Number(e.target.value) })
              }
              className={inputClassName}
            />
          </div>
          <div>
            <FieldLabel>Quote ID Prefix</FieldLabel>
            <input
              type="text"
              value={config.quoteIdPrefix}
              onChange={(e) => setConfig({ ...config, quoteIdPrefix: e.target.value })}
              className={inputClassName}
            />
          </div>
          <div className="sm:col-span-2">
            <FieldLabel>Contact Numbers</FieldLabel>
            <input
              type="text"
              value={config.contactNumbers}
              onChange={(e) => setConfig({ ...config, contactNumbers: e.target.value })}
              className={inputClassName}
            />
          </div>
          <div>
            <FieldLabel>Terms URL</FieldLabel>
            <input
              type="url"
              value={config.termsUrl}
              onChange={(e) => setConfig({ ...config, termsUrl: e.target.value })}
              className={inputClassName}
            />
          </div>
        </div>
        <button
          type="button"
          onClick={() =>
            patchConfig(
              {
                settings: {
                  regularMarkupPercent: config.regularMarkupPercent,
                  blackoutMarkupPercent: config.blackoutMarkupPercent,
                  gstPercent: config.gstPercent,
                  cardChargePercent: config.cardChargePercent,
                  defaultValidityHours: config.defaultValidityHours,
                  quoteIdPrefix: config.quoteIdPrefix,
                  contactNumbers: config.contactNumbers,
                  termsUrl: config.termsUrl,
                },
              },
              "Global pricing settings saved & audited."
            )
          }
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#082154] px-4 py-2 text-xs font-semibold text-white hover:bg-[#051638]"
        >
          <Save className="h-3.5 w-3.5 text-[#f5a623]" />
          Save Global Settings
        </button>
      </SectionCard>

      {/* Accommodation Rates */}
      <SectionCard title="Accommodation Category Rates">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px]">
              <tr>
                <th className="px-3 py-2">Category</th>
                <th className="px-3 py-2">Room Rate / Night (₹)</th>
                <th className="px-3 py-2">Extra Bed / Night (₹)</th>
                <th className="px-3 py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {config.accommodations.map((acc, idx) => (
                <tr key={acc.code}>
                  <td className="px-3 py-2 font-semibold text-[#082154]">{acc.name}</td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      value={acc.ratePerNight}
                      onChange={(e) => {
                        const list = [...config.accommodations];
                        list[idx] = { ...acc, ratePerNight: Number(e.target.value) };
                        setConfig({ ...config, accommodations: list });
                      }}
                      className={inputClassName}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      value={acc.extraBedRate}
                      onChange={(e) => {
                        const list = [...config.accommodations];
                        list[idx] = { ...acc, extraBedRate: Number(e.target.value) };
                        setConfig({ ...config, accommodations: list });
                      }}
                      className={inputClassName}
                    />
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        patchConfig(
                          { accommodation: acc },
                          `Updated ${acc.name} rate.`
                        )
                      }
                      className="rounded-lg bg-[#0b6e99] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#082154]"
                    >
                      Save
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {/* Vehicle Rates */}
      <SectionCard title="Vehicle Categories & Daily Rates">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px]">
              <tr>
                <th className="px-3 py-2">Vehicle</th>
                <th className="px-3 py-2">Capacity (excl. driver)</th>
                <th className="px-3 py-2">Daily Rate (₹)</th>
                <th className="px-3 py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {config.vehicles.map((veh, idx) => (
                <tr key={veh.code}>
                  <td className="px-3 py-2 font-semibold text-[#082154]">{veh.name}</td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      value={veh.capacity}
                      onChange={(e) => {
                        const list = [...config.vehicles];
                        list[idx] = { ...veh, capacity: Number(e.target.value) };
                        setConfig({ ...config, vehicles: list });
                      }}
                      className={inputClassName}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      value={veh.dailyRate}
                      onChange={(e) => {
                        const list = [...config.vehicles];
                        list[idx] = { ...veh, dailyRate: Number(e.target.value) };
                        setConfig({ ...config, vehicles: list });
                      }}
                      className={inputClassName}
                    />
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        patchConfig({ vehicle: veh }, `Updated ${veh.name} rate.`)
                      }
                      className="rounded-lg bg-[#0b6e99] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#082154]"
                    >
                      Save
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {/* Regional Surcharges */}
      <SectionCard title="Regional Transportation Surcharges (By State)">
        <div className="space-y-3">
          {config.regionalSurcharges.map((r) => (
            <div
              key={r.stateName}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs"
            >
              <span className="font-semibold text-[#082154]">{r.stateName}</span>
              <div className="flex items-center gap-3">
                <span className="font-bold text-[#0b6e99]">{r.surchargePercent}%</span>
                <button
                  type="button"
                  onClick={() =>
                    patchConfig(
                      { deleteRegionalSurchargeState: r.stateName },
                      `Removed surcharge for ${r.stateName}.`
                    )
                  }
                  className="text-rose-600 hover:bg-rose-50 p-1 rounded"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2">
            <select
              value={newState}
              onChange={(e) => setNewState(e.target.value)}
              className={inputClassName}
            >
              {INDIAN_STATES_AND_UTS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={0}
              max={200}
              value={newStatePct}
              onChange={(e) => setNewStatePct(Number(e.target.value))}
              className={inputClassName}
              placeholder="Surcharge %"
            />
            <button
              type="button"
              onClick={() =>
                patchConfig(
                  {
                    regionalSurcharge: {
                      stateName: newState,
                      surchargePercent: newStatePct,
                      isActive: true,
                    },
                  },
                  `Saved ${newStatePct}% surcharge for ${newState}.`
                )
              }
              className="rounded-lg bg-[#082154] px-4 py-2 text-xs font-semibold text-white hover:bg-[#051638]"
            >
              Add / Update State Rule
            </button>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
