"use client";

import React, { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import { SectionCard } from "@/components/ui/FormPrimitives";
import { formatDateTimeIN } from "@/lib/utils/format";

interface AuditEntry {
  id: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  summary: string;
  createdAt: string;
}

export default function SettingsPage() {
  const [logs, setLogs] = useState<AuditEntry[]>([]);

  useEffect(() => {
    fetch("/api/audit-logs?limit=50")
      .then((r) => (r.ok ? r.json() : { logs: [] }))
      .then((d) => setLogs(d.logs ?? []));
  }, []);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#082154] flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-[#0e9aa7]" />
          Settings &amp; Audit Trail
        </h1>
        <p className="text-xs text-slate-500">
          Security posture, timezone configuration &amp; pricing/activity audit logs
        </p>
      </div>

      <SectionCard title="System Information">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
            <p className="text-slate-500">Application</p>
            <p className="font-bold text-[#082154] mt-0.5">Ocean6 Quick Quote Pro</p>
          </div>
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
            <p className="text-slate-500">Timezone &amp; Currency</p>
            <p className="font-bold text-[#082154] mt-0.5">Asia/Kolkata (IST) &bull; INR (₹)</p>
          </div>
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
            <p className="text-slate-500">Official Terms</p>
            <p className="font-bold text-[#0b6e99] mt-0.5 truncate">
              https://www.ocean6holidays.com/faqs
            </p>
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Recent Audit Log (Super Admin)">
        {logs.length === 0 ? (
          <p className="text-xs text-slate-500">
            No audit events loaded (or restricted to Super Admin).
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px]">
                <tr>
                  <th className="px-3 py-2">Timestamp</th>
                  <th className="px-3 py-2">Actor</th>
                  <th className="px-3 py-2">Action</th>
                  <th className="px-3 py-2">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((l) => (
                  <tr key={l.id}>
                    <td className="px-3 py-2 whitespace-nowrap text-slate-500">
                      {formatDateTimeIN(l.createdAt)}
                    </td>
                    <td className="px-3 py-2 font-medium text-[#082154]">
                      {l.actorEmail}
                    </td>
                    <td className="px-3 py-2">{l.action}</td>
                    <td className="px-3 py-2 text-slate-700">{l.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
