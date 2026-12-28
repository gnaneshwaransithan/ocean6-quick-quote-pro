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
        "rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden",
        className
      )}
    >
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5 min-w-0">
          {icon && (
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#e6f6f7] text-[#0b6e99]">
              {icon}
            </div>
          )}
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-[#082154] truncate">{title}</h2>
            {subtitle && (
              <p className="text-xs text-slate-500 truncate">{subtitle}</p>
            )}
          </div>
        </div>
        {headerAction}
      </div>
      <div className="p-4 sm:p-5">{children}</div>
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
      className="mb-1 block text-xs font-semibold text-slate-700"
    >
      {children}
      {required && <span className="ml-0.5 text-rose-600">*</span>}
    </label>
  );
}

export const inputClassName =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0b6e99] focus:outline-none focus:ring-2 focus:ring-[#0e9aa7]/20 disabled:bg-slate-100 disabled:text-slate-500";

export function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    DRAFT: "bg-slate-100 text-slate-700 border-slate-200",
    SHARED: "bg-sky-50 text-sky-700 border-sky-200",
    UNDER_DISCUSSION: "bg-amber-50 text-amber-800 border-amber-200",
    REVISED: "bg-indigo-50 text-indigo-700 border-indigo-200",
    ACCEPTED: "bg-teal-50 text-teal-800 border-teal-200",
    BOOKING_CONFIRMED: "bg-emerald-50 text-emerald-800 border-emerald-200",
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
  const borderAccent: Record<string, string> = {
    navy: "border-l-[#082154]",
    teal: "border-l-[#0e9aa7]",
    amber: "border-l-[#f5a623]",
    emerald: "border-l-emerald-600",
    rose: "border-l-rose-600",
  };

  return (
    <div
      className={cn(
        "rounded-xl border border-slate-200 border-l-4 bg-white p-4 shadow-sm",
        borderAccent[accent]
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          {label}
        </p>
        {icon && <span className="text-[#0b6e99]">{icon}</span>}
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight text-[#082154]">
        {value}
      </p>
      {subtext && <p className="mt-1 text-xs text-slate-500">{subtext}</p>}
    </div>
  );
}
