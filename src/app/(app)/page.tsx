"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { FilePlus2 } from "lucide-react";
import { KpiCard, StatusBadge } from "@/components/ui/FormPrimitives";
import { formatDateIN, formatINR } from "@/lib/utils/format";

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

interface RecentQuoteRow {
  id: string;
  quoteId: string;
  guestName: string;
  phoneE164: string;
  primaryDestination: string;
  primaryState: string;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  days: number;
  finalPayable: number | string;
  status: string;
}

export default function DashboardPage() {
  const [data, setData] = useState<AnalyticsResponse | null>(null);
  const [recentQuotes, setRecentQuotes] = useState<RecentQuoteRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/analytics").then(async (r) => {
        if (!r.ok) throw new Error("Unable to load dashboard analytics.");
        return r.json();
      }),
      fetch("/api/quotations?limit=6")
        .then(async (r) => (r.ok ? r.json() : { quotations: [] }))
        .catch(() => ({ quotations: [] })),
    ])
      .then(([analyticsData, quotesData]) => {
        setData(analyticsData);
        setRecentQuotes(quotesData.quotations ?? []);
      })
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
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        <p className="font-semibold">Dashboard data unavailable</p>
        <p className="mt-1 text-xs">
          {error || "Please verify PostgreSQL is running and migrations are applied."}
        </p>
        <Link
          href="/quotes/new"
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#082154] px-4 py-2 text-xs font-semibold text-white"
        >
          <FilePlus2 className="h-4 w-4 text-[#F5A623]" />
          Create New Quote
        </Link>
      </div>
    );
  }

  const s = data.summary;
  const maxDestCount = Math.max(
    1,
    ...data.popularDestinations.map((d) => d.count)
  );
  const maxCatCount = Math.max(
    1,
    ...data.popularCategories.map((c) => c.count)
  );

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Desktop title row (mobile header already displays page title & + New Quote) */}
      <div className="hidden lg:flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#082154]">
            Dashboard
          </h1>
          <p className="text-xs text-slate-500">
            Live overview of Ocean6 Holidays quotation pipeline &amp; conversion health
          </p>
        </div>
        <Link
          href="/quotes/new"
          className="inline-flex items-center gap-2 rounded-lg bg-[#082154] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B6E99] transition-colors"
        >
          + New Quote
        </Link>
      </div>

      {/* 2x2 KPI Grid matching reference screenshot */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4 lg:gap-4">
        <KpiCard
          label="Total Quotations"
          value={s.totalQuotations}
          subtext={`${s.todayQuotations} today • ${s.monthlyQuotations} this month`}
          accent="navy"
        />

        {data.allowFinancials ? (
          <KpiCard
            label="Total Quoted Value"
            value={formatINR(s.totalQuotedValue ?? 0)}
            subtext={`Avg ${formatINR(s.averageQuotationValue ?? 0)} / quote`}
            accent="navy"
          />
        ) : (
          <KpiCard
            label="Shared Quotations"
            value={s.sharedQuotations}
            subtext={`${s.draftQuotations} drafts • ${s.pendingQuotations} active`}
            accent="navy"
          />
        )}

        <KpiCard
          label="Confirmed Bookings"
          value={s.confirmedBookings}
          subtext={
            data.allowFinancials
              ? `${formatINR(s.confirmedBookingValue ?? 0)} confirmed value`
              : `${s.acceptedQuotations} accepted • ${s.conversionRate}% conv`
          }
          accent="teal"
        />

        {data.allowFinancials ? (
          <KpiCard
            label="Est. Gross Profit"
            value={formatINR(s.estimatedGrossProfit ?? 0)}
            subtext={`Avg margin ${s.averageGrossProfitMargin ?? 0}% • Conv ${s.conversionRate}%`}
            accent="teal"
          />
        ) : (
          <KpiCard
            label="Conversion Rate"
            value={`${s.conversionRate}%`}
            subtext="Excludes drafts & revisions"
            accent="teal"
          />
        )}
      </div>

      {/* Horizontal Progress Bar Charts matching reference screenshots */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Top Destinations */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(8,33,84,0.04)]">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-[15px] font-bold tracking-tight text-[#082154]">
              Top Destinations
            </h2>
            <span className="text-xs text-slate-500">By enquiry count</span>
          </div>
          {data.popularDestinations.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              No active quotations yet. Create your first quote to see data.
            </p>
          ) : (
            <div className="space-y-4">
              {data.popularDestinations.map((item) => {
                const pct = Math.max(8, Math.round((item.count / maxDestCount) * 100));
                return (
                  <div key={item.name}>
                    <div className="flex items-center justify-between text-[13px] mb-1.5">
                      <span className="font-semibold text-[#082154] truncate pr-2">
                        {item.name}
                      </span>
                      <span className="tabular-nums font-medium text-slate-500">
                        {item.count}
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#082154] to-[#0E9AA7] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Accommodation Categories */}
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_3px_rgba(8,33,84,0.04)]">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-[15px] font-bold tracking-tight text-[#082154]">
              Accommodation Categories
            </h2>
            <span className="text-xs text-slate-500">Selected share</span>
          </div>
          {data.popularCategories.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              No active quotations yet.
            </p>
          ) : (
            <div className="space-y-4">
              {data.popularCategories.map((item) => {
                const pct = Math.max(8, Math.round((item.count / maxCatCount) * 100));
                return (
                  <div key={item.name}>
                    <div className="flex items-center justify-between text-[13px] mb-1.5">
                      <span className="font-semibold text-[#082154] truncate pr-2">
                        {item.name}
                      </span>
                      <span className="tabular-nums font-medium text-slate-500">
                        {item.count}
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#0B6E99] to-[#0E9AA7] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Recent Quotations table matching reference screenshot */}
      <section className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(8,33,84,0.04)] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-slate-100">
          <h2 className="text-[15px] font-bold tracking-tight text-[#082154]">
            Recent Quotations
          </h2>
          <div className="flex items-center gap-2">
            <Link
              href="/quotes"
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#082154] hover:bg-slate-50 transition-colors"
            >
              View All
            </Link>
            <Link
              href="/quotes/new"
              className="rounded-lg bg-[#082154] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0B6E99] transition-colors"
            >
              + Create New Quote
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="bg-[#F8FAFC] border-b border-slate-200/80 text-slate-500 uppercase tracking-wider text-[11px]">
              <tr>
                <th className="px-4 py-3 font-semibold">Quote ID</th>
                <th className="px-4 py-3 font-semibold">Guest</th>
                <th className="px-4 py-3 font-semibold">Destination</th>
                <th className="px-4 py-3 font-semibold">Travel Dates</th>
                <th className="px-4 py-3 font-semibold">Payable</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentQuotes.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No quotations created yet. Click &ldquo;+ Create New Quote&rdquo; to begin.
                  </td>
                </tr>
              ) : (
                recentQuotes.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5 font-semibold text-[#082154] align-top">
                      <Link
                        href="/quotes"
                        className="hover:text-[#0B6E99] transition-colors"
                      >
                        {row.quoteId}
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <div className="font-semibold text-slate-900">{row.guestName}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {row.phoneE164}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <div className="font-medium text-slate-800">
                        {row.primaryDestination}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {row.primaryState}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-top whitespace-nowrap">
                      <div className="font-medium text-slate-800">
                        {formatDateIN(row.checkInDate)} – {formatDateIN(row.checkOutDate)}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {row.nights}N / {row.days}D
                      </div>
                    </td>
                    <td className="px-4 py-3.5 align-top font-semibold text-[#082154] tabular-nums whitespace-nowrap">
                      {formatINR(row.finalPayable)}
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <StatusBadge status={row.status} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
