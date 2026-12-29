"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Search, Users } from "lucide-react";
import { inputClassName, SectionCard, StatusBadge } from "@/components/ui/FormPrimitives";
import { formatDateIN, formatINR } from "@/lib/utils/format";

interface GuestRow {
  id: string;
  name: string;
  phoneE164: string;
  email?: string | null;
  notes?: string | null;
  lastEnquiryAt: string;
  assignedExecutive?: { name: string } | null;
  quotations: Array<{
    id: string;
    quoteId: string;
    primaryDestination: string;
    status: string;
    finalPayable: number | string;
    createdAt: string;
  }>;
}

export default function GuestDatabasePage() {
  const [guests, setGuests] = useState<GuestRow[]>([]);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);

  const loadGuests = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/guests?q=${encodeURIComponent(q.trim())}`, {
        signal,
      });
      if (res.ok) {
        const data = await res.json();
        setGuests(data.guests ?? []);
      }
    } catch (err) {
      if ((err as { name?: string })?.name !== "AbortError") {
        // Keep current rows on transient error
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [q]);

  useEffect(() => {
    const controller = new AbortController();
    // Fetch immediately on mount/empty search; debounce only while typing
    if (!q.trim()) {
      loadGuests(controller.signal);
      return () => controller.abort();
    }
    const t = setTimeout(() => loadGuests(controller.signal), 250);
    return () => {
      clearTimeout(t);
      controller.abort();
    };
  }, [loadGuests, q]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#082154] flex items-center gap-2">
          <Users className="h-5 w-5 text-[#0e9aa7]" />
          Guest Database
        </h1>
        <p className="text-xs text-slate-500">
          Deduplicated by normalized international phone number (E.164)
        </p>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search guest name, phone, or email…"
          className={`${inputClassName} pl-9`}
        />
      </div>

      {loading ? (
        <div className="py-10 text-center text-sm text-slate-500">Loading guests…</div>
      ) : guests.length === 0 ? (
        <SectionCard title="No guests yet">
          <p className="text-xs text-slate-500">
            Guests are automatically created or updated whenever quotations are saved.
          </p>
        </SectionCard>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {guests.map((g) => (
            <div
              key={g.id}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#082154]">{g.name}</h3>
                  <p className="text-xs text-slate-600">{g.phoneE164}</p>
                  {g.email && <p className="text-xs text-slate-400">{g.email}</p>}
                </div>
                <div className="text-right text-[11px] text-slate-500">
                  <div>Last enquiry: {formatDateIN(g.lastEnquiryAt)}</div>
                  <div>Exec: {g.assignedExecutive?.name || "—"}</div>
                </div>
              </div>
              {g.quotations.length > 0 && (
                <div className="border-t border-slate-100 pt-2.5 space-y-1.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Recent Quotations ({g.quotations.length})
                  </p>
                  {g.quotations.slice(0, 4).map((qt) => (
                    <div
                      key={qt.id}
                      className="flex items-center justify-between text-xs gap-2"
                    >
                      <span className="truncate font-medium text-slate-700">
                        {qt.quoteId} — {qt.primaryDestination}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-semibold text-[#082154]">
                          {formatINR(qt.finalPayable)}
                        </span>
                        <StatusBadge status={qt.status} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
