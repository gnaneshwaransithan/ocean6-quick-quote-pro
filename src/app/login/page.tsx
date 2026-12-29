"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Eye, EyeOff, Loader2 } from "lucide-react";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign-in failed.");
        return;
      }
      router.push(nextPath.startsWith("/") ? nextPath : "/");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-[496px] rounded-2xl border border-slate-200/80 bg-white px-7 py-9 sm:px-10 sm:py-11 shadow-[0_10px_36px_rgba(8,33,84,0.07)]">
      {/* Top row: Centered Ocean6 Logo + Staff Portal pill */}
      <div className="mb-8 flex flex-col items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/ocean6-logo.png"
          alt="Ocean6 Holidays"
          width={400}
          height={77}
          className="h-auto w-full max-w-[400px] object-contain"
        />
        <span className="rounded-full bg-[#EBF4FA] px-3.5 py-1 text-xs font-medium text-[#0B6E99]">
          Staff Portal
        </span>
      </div>

      {/* Heading & Subtitle */}
      <div className="mb-7 text-center">
        <h1 className="text-[24px] sm:text-[26px] font-bold tracking-tight text-[#082154] leading-snug">
          Sign in to Quick Quote Pro
        </h1>
        <p className="mt-2 text-[14.5px] leading-relaxed text-slate-500">
          Authorised Ocean6 Holidays sales &amp; management team only.
        </p>
      </div>

      {/* Error Message */}
      {error && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label
            htmlFor="email"
            className="mb-2 block text-[13.5px] font-semibold text-[#082154]"
          >
            Work Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            autoFocus
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@ocean6holidays.com"
            className="block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-[15px] text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#0B6E99] focus:outline-none focus:ring-2 focus:ring-[#0E9AA7]/20"
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="mb-2 block text-[13.5px] font-semibold text-[#082154]"
          >
            Password
          </label>
          <div className="relative">
            <input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="block w-full rounded-xl border border-slate-300 bg-white pl-4 pr-12 py-3 text-[15px] text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#0B6E99] focus:outline-none focus:ring-2 focus:ring-[#0E9AA7]/20"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-[#082154] focus:outline-none focus:ring-2 focus:ring-[#0E9AA7]/30"
            >
              {showPassword ? (
                <EyeOff className="h-[18px] w-[18px]" aria-hidden="true" />
              ) : (
                <Eye className="h-[18px] w-[18px]" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#082154] px-5 py-3.5 text-[15px] font-semibold text-white shadow-sm transition-colors hover:bg-[#0B6E99] focus:outline-none focus:ring-2 focus:ring-[#0E9AA7]/40 disabled:cursor-not-allowed disabled:opacity-65"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-[#F5A623]" aria-hidden="true" />
                <span>Signing in…</span>
              </>
            ) : (
              <span>Sign In</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-[#F4F7FA] px-4 sm:px-6 py-12">
      <Suspense
        fallback={
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-4 text-sm text-slate-500 shadow-sm">
            <Loader2 className="h-4 w-4 animate-spin text-[#0B6E99]" />
            Loading…
          </div>
        }
      >
        <LoginForm />
      </Suspense>
    </main>
  );
}
