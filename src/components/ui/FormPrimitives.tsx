import React from "react";
import { cn } from "@/lib/utils/format";

export function SectionCard({
  title,
  subtitle,
  icon,
  children,
  className,
  headerAction,
}: {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  headerAction?: React.ReactNode;
}) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_3px_rgba(8,33,84,0.04)] overflow-hidden",
        className
      )}
    >
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div className="flex items-center gap-2 min-w-0">
          {icon && (
            <span className="shrink-0 text-[#0E9AA7]">{icon}</span>
          )}
          <h2 className="text-[15px] font-bold tracking-tight text-[#082154] truncate">
            {title}
          </h2>
        </div>
        {headerAction ? (
          headerAction
        ) : subtitle ? (
          <p className="text-xs text-slate-500 shrink-0 text-right">{subtitle}</p>
        ) : null}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

export function FieldLabel({
  children,
  required,
  htmlFor,
}: {
  children: React.ReactNode;
  required?: boolean;
  htmlFor?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="mb-1.5 block text-[13px] font-semibold text-[#082154]"
    >
      {children}
      {required && <span className="ml-0.5 text-rose-600">*</span>}
    </label>
  );
}

export const inputClassName =
  "w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#0B6E99] focus:outline-none focus:ring-2 focus:ring-[#0E9AA7]/20 disabled:bg-[#F2F6FA] disabled:text-slate-500";

export function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    DRAFT: "bg-slate-100 text-slate-700 border-slate-200",
    SHARED: "bg-[#EBF4FA] text-[#0B6E99] border-[#0B6E99]/20",
    UNDER_DISCUSSION: "bg-[#FFF7E6] text-[#B45309] border-[#F5A623]/30",
    REVISED: "bg-indigo-50 text-indigo-700 border-indigo-200",
    ACCEPTED: "bg-[#E6F6F7] text-[#0B6E99] border-[#0E9AA7]/30",
    BOOKING_CONFIRMED: "bg-emerald-50 text-emerald-700 border-emerald-200",
    LOST: "bg-rose-50 text-rose-700 border-rose-200",
    EXPIRED: "bg-orange-50 text-orange-800 border-orange-200",
    CANCELLED: "bg-slate-200 text-slate-600 border-slate-300",
  };
  const label = status.replace(/_/g, " ");
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap",
        styles[status] ?? "bg-slate-100 text-slate-700 border-slate-200"
      )}
    >
      {label}
    </span>
  );
}

export function KpiCard({
  label,
  value,
  subtext,
  accent = "navy",
  icon,
}: {
  label: string;
  value: string | number;
  subtext?: string;
  accent?: "navy" | "teal" | "amber" | "emerald" | "rose";
  icon?: React.ReactNode;
}) {
  const valueColor: Record<string, string> = {
    navy: "text-[#082154]",
    teal: "text-[#0E9AA7]",
    amber: "text-[#082154]",
    emerald: "text-[#0E9AA7]",
    rose: "text-rose-700",
  };

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-[0_1px_3px_rgba(8,33,84,0.04)]">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        {icon && <span className="text-[#0B6E99] opacity-80">{icon}</span>}
      </div>
      <p
        className={cn(
          "mt-2 text-xl sm:text-2xl font-bold tracking-tight tabular-nums leading-tight break-words",
          valueColor[accent]
        )}
      >
        {value}
      </p>
      {subtext && (
        <p className="mt-1.5 text-[11px] sm:text-xs text-slate-500 leading-snug">
          {subtext}
        </p>
      )}
    </div>
  );
}
