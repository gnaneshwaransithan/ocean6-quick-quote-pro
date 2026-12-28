"use client";

import React, { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3 } from "lucide-react";
import { inputClassName, KpiCard, SectionCard } from "@/components/ui/FormPrimitives";
import { formatINR } from "@/lib/utils/format";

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
    const params = new URLSearchParams();
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    fetch(`/api/analytics?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setData(d));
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
            <KpiCard label="Expired / Lost" value={`${data.summary.expiredQuotations ?? 0} / ${data.summary.lostQuotations ?? 0}`} accent="rose" />
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <SectionCard title="Top Destinations">
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.popularDestinations}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#082154" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </SectionCard>

            <SectionCard title="Accommodation Mix">
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.popularCategories}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#f5a623" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </SectionCard>
          </div>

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
