"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Copy,
  Download,
  FilePlus2,
  GitBranch,
  MessageCircle,
  Pencil,
  Search,
} from "lucide-react";
import { QUOTATION_STATUS_LABELS } from "@/lib/constants/india";
import { inputClassName, StatusBadge } from "@/components/ui/FormPrimitives";
import { formatDateIN, formatINR } from "@/lib/utils/format";

interface QuoteRow {
  id: string;
  quoteId: string;
  version: number;
  guestName: string;
  phoneE164: string;
  primaryDestination: string;
  primaryState: string;
  checkInDate: string;
  checkOutDate: string;
  nights: number;
  days: number;
  totalPax: number;
  accommodationCategoryName: string;
  finalPayable: number | string;
  grossProfit?: number | string;
  status: string;
  createdAt: string;
  createdBy?: { name: string };
}

export default function QuotationHistoryPage() {
  const [quotes, setQuotes] = useState<QuoteRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("ALL");
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadQuotes = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (status !== "ALL") params.set("status", status);
      const res = await fetch(`/api/quotations?${params.toString()}`, { signal });
      if (res.ok) {
        const data = await res.json();
        setQuotes(data.quotations ?? []);
      }
    } catch (err) {
      if ((err as { name?: string })?.name !== "AbortError") {
        // Keep current rows on transient error
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [q, status]);

  useEffect(() => {
    const controller = new AbortController();
    // Fetch immediately when search box is empty; debounce only while typing
    if (!q.trim()) {
      loadQuotes(controller.signal);
      return () => controller.abort();
    }
    const timer = setTimeout(() => loadQuotes(controller.signal), 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [loadQuotes, q]);

  async function updateStatus(id: string, nextStatus: string) {
    const res = await fetch(`/api/quotations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      setFeedback("Status updated.");
      loadQuotes();
    }
  }

  async function duplicateQuote(id: string) {
    const res = await fetch(`/api/quotations/${id}/duplicate`, { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      setFeedback(`Duplicated as ${data.quotation.quoteId}.`);
      loadQuotes();
    }
  }

  async function reviseQuote(id: string) {
    const res = await fetch(`/api/quotations/${id}/revise`, { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      setFeedback(`Created revision ${data.quotation.quoteId} (previous version preserved).`);
      loadQuotes();
    }
  }

  async function shareViaWhatsApp(id: string) {
    const res = await fetch(`/api/quotations/${id}/share`, { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      window.open(data.whatsappUrl, "_blank", "noopener,noreferrer");
      setFeedback("WhatsApp conversation opened for manual review.");
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#082154]">
            Quotation History
          </h1>
          <p className="text-xs text-slate-500">
            Permanent records with immutable pricing snapshots
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="/api/quotations/export"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </a>
          <Link
            href="/quotes/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#082154] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#051638]"
          >
            <FilePlus2 className="h-3.5 w-3.5 text-[#f5a623]" />
            New Quote
          </Link>
        </div>
      </div>

      {feedback && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-800">
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="sm:col-span-2 relative">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by Quote ID, guest name, phone, destination or state…"
            className={`${inputClassName} pl-9`}
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className={inputClassName}
        >
          <option value="ALL">All Statuses</option>
          {Object.entries(QUOTATION_STATUS_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase tracking-wide text-[11px]">
            <tr>
              <th className="px-4 py-3 font-semibold">Quote ID</th>
              <th className="px-4 py-3 font-semibold">Guest</th>
              <th className="px-4 py-3 font-semibold">Destination</th>
              <th className="px-4 py-3 font-semibold">Travel Dates</th>
              <th className="px-4 py-3 font-semibold">Payable</th>
              <th className="px-4 py-3 font-semibold">Status</th>
              <th className="px-4 py-3 font-semibold text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                  Loading quotations…
                </td>
              </tr>
            ) : quotes.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                  No quotations found.
                </td>
              </tr>
            ) : (
              quotes.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-semibold text-[#082154] whitespace-nowrap">
                    {row.quoteId}
                    <div className="text-[10px] font-normal text-slate-400">
                      {formatDateIN(row.createdAt)} &bull; {row.createdBy?.name || "—"}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900">{row.guestName}</div>
                    <div className="text-[11px] text-slate-500">{row.phoneE164}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-800">{row.primaryDestination}</div>
                    <div className="text-[11px] text-slate-500">
                      {row.primaryState} &bull; {row.accommodationCategoryName}
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div>{formatDateIN(row.checkInDate)}</div>
                    <div className="text-[11px] text-slate-500">
                      {row.nights}N / {row.days}D &bull; {row.totalPax} Pax
                    </div>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="font-bold text-[#082154]">
                      {formatINR(row.finalPayable)}
                    </div>
                    {row.grossProfit !== undefined && (
                      <div className="text-[11px] text-emerald-700">
                        Profit: {formatINR(row.grossProfit)}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="space-y-1">
                      <StatusBadge status={row.status} />
                      <select
                        value={row.status}
                        onChange={(e) => updateStatus(row.id, e.target.value)}
                        className="block rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] text-slate-700"
                      >
                        {Object.entries(QUOTATION_STATUS_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <Link
                        href={`/quotes/${row.id}/edit`}
                        title="Edit Quotation"
                        className="rounded p-1.5 text-[#082154] hover:bg-[#EBF4FA]"
                      >
                        <Pencil className="h-4 w-4" />
                      </Link>
                      <a
                        href={`/api/quotations/${row.id}/pdf`}
                        title="Download PDF"
                        className="rounded p-1.5 text-[#0b6e99] hover:bg-sky-50"
                      >
                        <Download className="h-4 w-4" />
                      </a>
                      <button
                        type="button"
                        onClick={() => shareViaWhatsApp(row.id)}
                        title="Share via WhatsApp"
                        className="rounded p-1.5 text-emerald-600 hover:bg-emerald-50"
                      >
                        <MessageCircle className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicateQuote(row.id)}
                        title="Duplicate Quotation"
                        className="rounded p-1.5 text-slate-600 hover:bg-slate-100"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => reviseQuote(row.id)}
                        title="Revise Quotation (preserve old version)"
                        className="rounded p-1.5 text-indigo-600 hover:bg-indigo-50"
                      >
                        <GitBranch className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
