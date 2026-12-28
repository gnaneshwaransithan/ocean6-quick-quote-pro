"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  CalendarOff,
  FilePlus2,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  SlidersHorizontal,
  UserCog,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils/format";

export interface ShellUser {
  userId: string;
  name: string;
  email: string;
  role: "SUPER_ADMIN" | "MANAGER" | "SALES_EXECUTIVE";
  maxDiscountPercent: number;
  maxRateOverridePercent: number;
}

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  roles?: ShellUser["role"][];
}

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "Create New Quote", href: "/quotes/new", icon: FilePlus2 },
  { label: "Quotation History", href: "/quotes", icon: History },
  { label: "Guest Database", href: "/guests", icon: Users },
  {
    label: "Pricing Configuration",
    href: "/admin/pricing",
    icon: SlidersHorizontal,
    roles: ["SUPER_ADMIN"],
  },
  {
    label: "Blackout Dates",
    href: "/admin/blackouts",
    icon: CalendarOff,
    roles: ["SUPER_ADMIN", "MANAGER"],
  },
  { label: "Reports & Analytics", href: "/reports", icon: BarChart3 },
  {
    label: "User Management",
    href: "/admin/users",
    icon: UserCog,
    roles: ["SUPER_ADMIN"],
  },
  {
    label: "Settings",
    href: "/settings",
    icon: Settings,
    roles: ["SUPER_ADMIN", "MANAGER"],
  },
];

const ROLE_LABELS: Record<ShellUser["role"], string> = {
  SUPER_ADMIN: "Super Admin",
  MANAGER: "Manager",
  SALES_EXECUTIVE: "Sales Executive",
};

export function AppShell({
  user,
  children,
}: {
  user: ShellUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const visibleNav = NAV_ITEMS.filter(
    (item) => !item.roles || item.roles.includes(user.role)
  );

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">
        <Link href="/" className="flex items-center gap-2 min-w-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/ocean6-logo.png"
            alt="Ocean6 Holidays"
            className="h-8 w-auto object-contain"
          />
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* App subtitle */}
      <div className="bg-[#082154] px-4 py-2 text-[11px] font-semibold tracking-wider text-[#f5a623] uppercase">
        Quick Quote Pro
      </div>

      {/* Navigation links */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/"
              ? pathname === "/"
              : item.href === "/quotes"
                ? pathname === "/quotes"
                : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-[#082154] text-white shadow-sm"
                  : "text-slate-700 hover:bg-[#e6f6f7] hover:text-[#082154]"
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0",
                  active ? "text-[#f5a623]" : "text-[#0b6e99]"
                )}
              />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* User card & logout */}
      <div className="border-t border-slate-200 p-3 space-y-2 bg-slate-50/70">
        <div className="px-2 py-1">
          <p className="truncate text-sm font-semibold text-[#082154]">{user.name}</p>
          <p className="truncate text-xs text-slate-500">{user.email}</p>
          <span className="mt-1.5 inline-flex items-center rounded-full bg-[#e6f6f7] px-2 py-0.5 text-[11px] font-semibold text-[#0b6e99]">
            {ROLE_LABELS[user.role]}
          </span>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-rose-700 hover:bg-rose-50 transition-colors disabled:opacity-60"
        >
          <LogOut className="h-4 w-4" />
          <span>{loggingOut ? "Signing out…" : "Logout"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f4f7fb]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[82vw] h-full shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main area */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        {/* Mobile top header */}
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-1.5 text-[#082154] hover:bg-slate-100"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/ocean6-logo.png"
              alt="Ocean6 Holidays"
              className="h-7 w-auto object-contain"
            />
          </div>
          <Link
            href="/quotes/new"
            className="rounded-lg bg-[#082154] px-3 py-1.5 text-xs font-semibold text-white"
          >
            + New Quote
          </Link>
        </header>

        <main className="flex-1 px-4 py-5 sm:px-6 lg:px-8 max-w-[1600px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
