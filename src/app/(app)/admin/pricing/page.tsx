"use client";

import React, { useEffect, useState } from "react";
import { Save, Trash2 } from "lucide-react";
import { INDIAN_STATES_AND_UTS } from "@/lib/constants/india";
import { cn } from "@/lib/utils/format";
import { FieldLabel, inputClassName } from "@/components/ui/FormPrimitives";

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

type TabKey = "general" | "accommodation" | "vehicles" | "surcharges";

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: "general", label: "General, Markup & Surcharge" },
  { key: "accommodation", label: "Accommodation & Meals" },
  { key: "vehicles", label: "Vehicles" },
  { key: "surcharges", label: "Regional Surcharges" },
];

export default function AdminPricingPage() {
  const [config, setConfig] = useState<PricingConfig | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>("general");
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
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">
        {error}
      </div>
    );
  }

  if (!config) {
    return (
      <div className="py-10 text-center text-sm text-slate-500">
        Loading pricing rules…
      </div>
    );
  }

  const surchargeStatesSummary = config.regionalSurcharges
    .filter((r) => r.isActive)
    .map((r) => r.stateName)
    .join(", ");

  const firstSurchargePct =
    config.regionalSurcharges.find((r) => r.isActive)?.surchargePercent ?? 20;

  const defaultExtraBed = config.accommodations[1]?.extraBedRate ?? 1200;

  return (
    <div className="space-y-4">
      <div className="hidden lg:block">
        <h1 className="text-xl font-bold tracking-tight text-[#082154]">
          Pricing Configuration
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Changes apply to new quotations only. Historical quotations retain their immutable pricing snapshots.
        </p>
      </div>

      {/* Horizontal Tab Bar matching reference screenshot */}
      <div className="border-b border-slate-200 overflow-x-auto">
        <div className="flex min-w-max gap-5 sm:gap-7">
          {TABS.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  "pb-3 text-[13px] sm:text-sm whitespace-nowrap transition-colors border-b-2 -mb-[1px]",
                  active
                    ? "border-[#082154] font-semibold text-[#082154]"
                    : "border-transparent font-medium text-slate-500 hover:text-[#082154]"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          {feedback}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-800">
          {error}
        </div>
      )}

      {/* TAB 1: General, Markup & Surcharge */}
      {activeTab === "general" && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(8,33,84,0.04)]">
          <div className="space-y-4 max-w-2xl">
            <div>
              <FieldLabel>Regular Season Markup (%)</FieldLabel>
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
              <FieldLabel>Regional Vehicle Surcharge (%)</FieldLabel>
              <input
                type="number"
                readOnly
                value={firstSurchargePct}
                className={inputClassName}
                title="Edit individual state surcharges in the Regional Surcharges tab"
              />
            </div>

            <div>
              <FieldLabel>Surcharge Applicable States / UTs (comma-separated)</FieldLabel>
              <input
                type="text"
                readOnly
                value={surchargeStatesSummary || "None"}
                className={inputClassName}
              />
            </div>

            <div>
              <FieldLabel>GST Percentage (%)</FieldLabel>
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
              <FieldLabel>Default Extra Bed Rate (₹/night)</FieldLabel>
              <input
                type="number"
                readOnly
                value={defaultExtraBed}
                className={inputClassName}
              />
            </div>

            <div>
              <FieldLabel>Default Quote Validity (Hours)</FieldLabel>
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
              <FieldLabel>Max Sales Discount (%)</FieldLabel>
              <input
                type="number"
                value={config.maxDiscountPercent}
                onChange={(e) =>
                  setConfig({ ...config, maxDiscountPercent: Number(e.target.value) })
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

            <div>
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

            <div className="pt-2">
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
                        maxDiscountPercent: config.maxDiscountPercent,
                        defaultValidityHours: config.defaultValidityHours,
                        quoteIdPrefix: config.quoteIdPrefix,
                        contactNumbers: config.contactNumbers,
                        termsUrl: config.termsUrl,
                      },
                    },
                    "Global pricing settings saved & audited."
                  )
                }
                className="inline-flex items-center gap-2 rounded-xl bg-[#082154] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0B6E99] transition-colors"
              >
                <Save className="h-4 w-4 text-[#F5A623]" />
                Save General Settings
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Accommodation & Meals */}
      {activeTab === "accommodation" && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(8,33,84,0.04)] overflow-x-auto">
          <table className="w-full min-w-[540px] text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-slate-200 text-slate-500 uppercase text-[11px]">
              <tr>
                <th className="px-3 py-2.5">Category</th>
                <th className="px-3 py-2.5">Room Rate / Night (₹)</th>
                <th className="px-3 py-2.5">Extra Bed / Night (₹)</th>
                <th className="px-3 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {config.accommodations.map((acc, idx) => (
                <tr key={acc.code}>
                  <td className="px-3 py-3 font-semibold text-[#082154]">{acc.name}</td>
                  <td className="px-3 py-3">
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
                  <td className="px-3 py-3">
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
                  <td className="px-3 py-3 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        patchConfig({ accommodation: acc }, `Updated ${acc.name} rate.`)
                      }
                      className="rounded-lg bg-[#082154] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0B6E99]"
                    >
                      Save
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: Vehicles */}
      {activeTab === "vehicles" && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(8,33,84,0.04)] overflow-x-auto">
          <table className="w-full min-w-[540px] text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-slate-200 text-slate-500 uppercase text-[11px]">
              <tr>
                <th className="px-3 py-2.5">Vehicle</th>
                <th className="px-3 py-2.5">Capacity (excl. driver)</th>
                <th className="px-3 py-2.5">Daily Rate (₹)</th>
                <th className="px-3 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {config.vehicles.map((veh, idx) => (
                <tr key={veh.code}>
                  <td className="px-3 py-3 font-semibold text-[#082154]">{veh.name}</td>
                  <td className="px-3 py-3">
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
                  <td className="px-3 py-3">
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
                  <td className="px-3 py-3 text-right">
                    <button
                      type="button"
                      onClick={() =>
                        patchConfig({ vehicle: veh }, `Updated ${veh.name} rate.`)
                      }
                      className="rounded-lg bg-[#082154] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0B6E99]"
                    >
                      Save
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 4: Regional Surcharges */}
      {activeTab === "surcharges" && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-[0_1px_3px_rgba(8,33,84,0.04)] space-y-3">
          {config.regionalSurcharges.map((r) => (
            <div
              key={r.stateName}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-3 text-xs"
            >
              <span className="font-semibold text-[#082154]">{r.stateName}</span>
              <div className="flex items-center gap-3">
                <span className="font-bold text-[#0B6E99] tabular-nums">
                  {r.surchargePercent}%
                </span>
                <button
                  type="button"
                  onClick={() =>
                    patchConfig(
                      { deleteRegionalSurchargeState: r.stateName },
                      `Removed surcharge for ${r.stateName}.`
                    )
                  }
                  className="text-rose-600 hover:bg-rose-50 p-1.5 rounded-lg"
                  aria-label={`Remove surcharge for ${r.stateName}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-3 border-t border-slate-100">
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
              className="rounded-xl bg-[#082154] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0B6E99]"
            >
              Add / Update State Rule
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
