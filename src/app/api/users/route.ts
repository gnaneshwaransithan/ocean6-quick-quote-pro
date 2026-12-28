import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, requireApiRole } from "@/lib/auth/session";
import { createUserSchema } from "@/lib/validation/schemas";
import { logAudit } from "@/lib/pricing-loader";

export async function GET() {
  const { errorResponse } = await requireApiRole(["SUPER_ADMIN", "MANAGER"]);
  if (errorResponse) return errorResponse;

  const users = await prisma.user.findMany({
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
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ users });
}

export async function POST(request: Request) {
  const { session, errorResponse } = await requireApiRole(["SUPER_ADMIN"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid user details." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "A user with this email already exists." }, { status: 409 });
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const user = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email,
        phone: parsed.data.phone || null,
        passwordHash,
        role: parsed.data.role,
        maxDiscountPercent: parsed.data.maxDiscountPercent,
        maxRateOverridePercent: parsed.data.maxRateOverridePercent,
        isActive: true,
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
        createdAt: true,
      },
    });

    await logAudit({
      actorId: session.userId,
      actorEmail: session.email,
      actorRole: session.role,
      action: "USER_CREATED",
      entityType: "User",
      entityId: user.id,
      summary: `Created user ${user.email} with role ${user.role}.`,
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error("Create user error:", err);
    return NextResponse.json({ error: "Failed to create user." }, { status: 500 });
  }
}
