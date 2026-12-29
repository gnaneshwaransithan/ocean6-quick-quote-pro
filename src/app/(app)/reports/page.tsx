"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { BarChart3 } from "lucide-react";
import { inputClassName, KpiCard, SectionCard } from "@/components/ui/FormPrimitives";
import { formatINR } from "@/lib/utils/format";

const ReportsCharts = dynamic(
  () => import("@/components/reports/ReportsCharts"),
  {
    ssr: false,
    loading: () => (
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="h-80 rounded-2xl border border-slate-200/80 bg-white animate-pulse" />
        <div className="h-80 rounded-2xl border border-slate-200/80 bg-white animate-pulse" />
      </div>
    ),
  }
);

interface ReportData {
  allowFinancials: boolean;
  summary: Record<string, number | null>;
  popularDestinations: Array<{ name: string; count: number }>;
  popularCategories: Array<{ name: string; count: number }>;
  executivePerformance: Array<{ name: string; count: number; confirmed: number; value: number }>;
}

export default function ReportsPage() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [data, setData] = useState<ReportData | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams();
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    fetch(`/api/analytics?${params.toString()}`, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setData(d);
      })
      .catch(() => {
        // Ignore aborted requests
      });
    return () => controller.abort();
  }, [from, to]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#082154] flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-[#0e9aa7]" />
            Reports &amp; Analytics
          </h1>
          <p className="text-xs text-slate-500">
            Date-filtered quotation, destination &amp; sales executive insights
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className={inputClassName}
          />
          <span className="text-xs text-slate-500">to</span>
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className={inputClassName}
          />
        </div>
      </div>

      {!data ? (
        <div className="py-10 text-center text-sm text-slate-500">Loading analytics…</div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <KpiCard label="Total Quotes" value={data.summary.totalQuotations ?? 0} accent="navy" />
            <KpiCard label="Confirmed" value={data.summary.confirmedBookings ?? 0} accent="emerald" />
            <KpiCard label="Conversion" value={`${data.summary.conversionRate ?? 0}%`} accent="teal" />
            <KpiCard
              label="Expired / Lost"
              value={`${data.summary.expiredQuotations ?? 0} / ${data.summary.lostQuotations ?? 0}`}
              accent="rose"
            />
          </div>

          <ReportsCharts
            popularDestinations={data.popularDestinations}
            popularCategories={data.popularCategories}
          />

          {data.allowFinancials && (
            <SectionCard title="Sales Executive Performance">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px]">
                    <tr>
                      <th className="px-4 py-2.5">Executive</th>
                      <th className="px-4 py-2.5">Active Quotes</th>
                      <th className="px-4 py-2.5">Confirmed</th>
                      <th className="px-4 py-2.5 text-right">Quoted Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.executivePerformance.map((e) => (
                      <tr key={e.name}>
                        <td className="px-4 py-2.5 font-semibold text-[#082154]">{e.name}</td>
                        <td className="px-4 py-2.5">{e.count}</td>
                        <td className="px-4 py-2.5">{e.confirmed}</td>
                        <td className="px-4 py-2.5 text-right font-semibold">
                          {formatINR(e.value)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </SectionCard>
          )}
        </>
      )}
    </div>
  );
}
