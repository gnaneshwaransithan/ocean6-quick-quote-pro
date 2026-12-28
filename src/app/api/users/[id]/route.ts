import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, requireApiRole } from "@/lib/auth/session";
import { updateUserSchema } from "@/lib/validation/schemas";
import { logAudit } from "@/lib/pricing-loader";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireApiRole(["SUPER_ADMIN"]);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  const body = await request.json();
  const parsed = updateUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid user update." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const updated = await prisma.user.update({
    where: { id },
    data: {
      ...(d.name !== undefined ? { name: d.name } : {}),
      ...(d.phone !== undefined ? { phone: d.phone } : {}),
      ...(d.role !== undefined ? { role: d.role } : {}),
      ...(d.isActive !== undefined ? { isActive: d.isActive } : {}),
      ...(d.maxDiscountPercent !== undefined ? { maxDiscountPercent: d.maxDiscountPercent } : {}),
      ...(d.maxRateOverridePercent !== undefined
        ? { maxRateOverridePercent: d.maxRateOverridePercent }
        : {}),
      ...(d.password ? { passwordHash: await hashPassword(d.password) } : {}),
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      isActive: true,
      maxDiscountPercent: true,
      maxRateOverridePercent: true,
      lastLoginAt: true,
    },
  });

  await logAudit({
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    action: "USER_UPDATED",
    entityType: "User",
    entityId: id,
    summary: `Updated user ${updated.email} (role: ${updated.role}, active: ${updated.isActive}).`,
  });

  return NextResponse.json({ user: updated });
}
