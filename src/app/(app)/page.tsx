"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  CalendarCheck,
  FilePlus2,
  FileText,
  IndianRupee,
  TrendingUp,
} from "lucide-react";
import { KpiCard, SectionCard } from "@/components/ui/FormPrimitives";
import { formatINR } from "@/lib/utils/format";

interface AnalyticsResponse {
  allowFinancials: boolean;
  summary: {
    totalQuotations: number;
    todayQuotations: number;
    monthlyQuotations: number;
    draftQuotations: number;
    sharedQuotations: number;
    acceptedQuotations: number;
    confirmedBookings: number;
    pendingQuotations: number;
    expiredQuotations: number;
    lostQuotations: number;
    conversionRate: number;
    totalQuotedValue: number | null;
    confirmedBookingValue: number | null;
    averageQuotationValue: number | null;
    estimatedGrossProfit: number | null;
    averageGrossProfitMargin: number | null;
  };
  popularDestinations: Array<{ name: string; count: number }>;
  popularCategories: Array<{ name: string; count: number }>;
}

export default function DashboardPage() {
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/analytics")
      .then(async (r) => {
        if (!r.ok) throw new Error("Unable to load dashboard analytics.");
        return r.json();
      })
      .then((d) => setData(d))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="py-12 text-center text-sm text-slate-500">
        Loading Ocean6 Holidays dashboard…
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        <p className="font-semibold">Dashboard data unavailable</p>
        <p className="mt-1 text-xs">{error || "Please verify PostgreSQL is running and migrations are applied."}</p>
        <Link
          href="/quotes/new"
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#082154] px-4 py-2 text-xs font-semibold text-white"
        >
          <FilePlus2 className="h-4 w-4 text-[#f5a623]" />
          Create New Quote
        </Link>
      </div>
    );
  }

  const s = data.summary;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#082154]">
            Executive Dashboard
          </h1>
          <p className="text-xs text-slate-500">
            Live overview of Ocean6 Holidays quotation pipeline &amp; conversion health
          </p>
        </div>
        <Link
          href="/quotes/new"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#082154] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#051638]"
        >
          <FilePlus2 className="h-4 w-4 text-[#f5a623]" />
          Create New Quote
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Total Quotations"
          value={s.totalQuotations}
          subtext={`${s.todayQuotations} today • ${s.monthlyQuotations} this month`}
          accent="navy"
          icon={<FileText className="h-5 w-5" />}
        />
        <KpiCard
          label="Confirmed Bookings"
          value={s.confirmedBookings}
          subtext={`${s.acceptedQuotations} accepted • ${s.pendingQuotations} active`}
          accent="emerald"
          icon={<CalendarCheck className="h-5 w-5" />}
        />
        <KpiCard
          label="Conversion Rate"
          value={`${s.conversionRate}%`}
          subtext="Excludes drafts & revisions"
          accent="teal"
          icon={<TrendingUp className="h-5 w-5" />}
        />
        {data.allowFinancials ? (
          <KpiCard
            label="Total Quoted Value"
            value={formatINR(s.totalQuotedValue ?? 0)}
            subtext={`Confirmed: ${formatINR(s.confirmedBookingValue ?? 0)}`}
            accent="amber"
            icon={<IndianRupee className="h-5 w-5" />}
          />
        ) : (
          <KpiCard
            label="Shared Quotations"
            value={s.sharedQuotations}
            subtext={`${s.draftQuotations} drafts • ${s.lostQuotations} lost`}
            accent="amber"
          />
        )}
      </div>

      {data.allowFinancials && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <KpiCard
            label="Average Quote Value"
            value={formatINR(s.averageQuotationValue ?? 0)}
            accent="navy"
          />
          <KpiCard
            label="Estimated Gross Profit"
            value={formatINR(s.estimatedGrossProfit ?? 0)}
            accent="emerald"
          />
          <KpiCard
            label="Avg. Profit Margin"
            value={`${s.averageGrossProfitMargin ?? 0}%`}
            accent="teal"
          />
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <SectionCard title="Popular Destinations" subtitle="Active quotations by destination">
          {data.popularDestinations.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-500">
              No active quotations yet. Create your first quote to see charts.
            </p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.popularDestinations}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#0b6e99" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </SectionCard>

        <SectionCard title="Accommodation Categories" subtitle="Distribution across quotes">
          {data.popularCategories.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-500">
              No active quotations yet.
            </p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.popularCategories}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#0e9aa7" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
