import React from "react";

export default function AppLoading() {
  return (
    <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Loading page">
      <div className="flex items-center justify-between gap-3">
        <div className="h-7 w-48 rounded-lg bg-slate-200/80" />
        <div className="h-9 w-32 rounded-lg bg-slate-200/80" />
      </div>
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-24 rounded-2xl border border-slate-200/70 bg-white p-4"
          >
            <div className="h-3 w-24 rounded bg-slate-200/80" />
            <div className="mt-3 h-6 w-28 rounded bg-slate-200/90" />
            <div className="mt-2 h-2.5 w-20 rounded bg-slate-100" />
          </div>
        ))}
      </div>
      <div className="h-64 rounded-2xl border border-slate-200/70 bg-white p-5">
        <div className="h-4 w-40 rounded bg-slate-200/80" />
        <div className="mt-5 space-y-3">
          <div className="h-4 w-full rounded bg-slate-100" />
          <div className="h-4 w-5/6 rounded bg-slate-100" />
          <div className="h-4 w-4/6 rounded bg-slate-100" />
          <div className="h-4 w-3/4 rounded bg-slate-100" />
        </div>
      </div>
    </div>
  );
}
