"use client";

import React, { useEffect, useState } from "react";
import { Plus, UserCog } from "lucide-react";
import { FieldLabel, inputClassName, SectionCard } from "@/components/ui/FormPrimitives";
import { formatDateIN } from "@/lib/utils/format";

interface UserRow {
  id: string;
  name: string;
  email: string;
  role: "SUPER_ADMIN" | "MANAGER" | "SALES_EXECUTIVE";
  isActive: boolean;
  maxDiscountPercent: number | string;
  maxRateOverridePercent: number | string;
  lastLoginAt?: string | null;
}

export default function UserManagementPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRow["role"]>("SALES_EXECUTIVE");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function loadUsers() {
    const res = await fetch("/api/users");
    if (res.ok) {
      const data = await res.json();
      setUsers(data.users ?? []);
    } else {
      setError("Restricted to Super Admins and Managers.");
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  async function createUser(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, role }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Failed to create user.");
      return;
    }
    setName("");
    setEmail("");
    setPassword("");
    setFeedback(`Created ${data.user.email} (${data.user.role}).`);
    loadUsers();
  }

  async function toggleActive(u: UserRow) {
    await fetch(`/api/users/${u.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !u.isActive }),
    });
    loadUsers();
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#082154] flex items-center gap-2">
          <UserCog className="h-5 w-5 text-[#0e9aa7]" />
          User Management
        </h1>
        <p className="text-xs text-slate-500">
          Role-based access control enforced server-side on every endpoint
        </p>
      </div>

      {feedback && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-800">
          {feedback}
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-medium text-rose-800">
          {error}
        </div>
      )}

      <SectionCard title="Create Staff Account">
        <form onSubmit={createUser} className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div>
            <FieldLabel required>Full Name</FieldLabel>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className={inputClassName}
            />
          </div>
          <div>
            <FieldLabel required>Work Email</FieldLabel>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClassName}
            />
          </div>
          <div>
            <FieldLabel required>Initial Password (10+ chars)</FieldLabel>
            <input
              type="password"
              required
              minLength={10}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClassName}
            />
          </div>
          <div>
            <FieldLabel required>Role</FieldLabel>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRow["role"])}
              className={inputClassName}
            >
              <option value="SALES_EXECUTIVE">Sales Executive</option>
              <option value="MANAGER">Manager</option>
              <option value="SUPER_ADMIN">Super Admin</option>
            </select>
          </div>
          <div className="sm:col-span-4">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#082154] px-4 py-2 text-xs font-semibold text-white hover:bg-[#051638]"
            >
              <Plus className="h-3.5 w-3.5 text-[#f5a623]" />
              Add User
            </button>
          </div>
        </form>
      </SectionCard>

      <SectionCard title="Team Accounts">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px]">
              <tr>
                <th className="px-4 py-2.5">Name</th>
                <th className="px-4 py-2.5">Email</th>
                <th className="px-4 py-2.5">Role</th>
                <th className="px-4 py-2.5">Last Login</th>
                <th className="px-4 py-2.5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-2.5 font-semibold text-[#082154]">{u.name}</td>
                  <td className="px-4 py-2.5 text-slate-600">{u.email}</td>
                  <td className="px-4 py-2.5">{u.role.replace("_", " ")}</td>
                  <td className="px-4 py-2.5">{formatDateIN(u.lastLoginAt)}</td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => toggleActive(u)}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        u.isActive
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-rose-50 text-rose-700"
                      }`}
                    >
                      {u.isActive ? "Active" : "Disabled"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}
