import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole, requireApiSession } from "@/lib/auth/session";
import { blackoutRuleSchema } from "@/lib/validation/schemas";
import { invalidatePricingConfigCache, logAudit } from "@/lib/pricing-loader";
import { parseISODateUTC } from "@/lib/utils/format";

export async function GET() {
  const { errorResponse } = await requireApiSession();
  if (errorResponse) return errorResponse;

  const rules = await prisma.blackoutRule.findMany({
    orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
  });

  return NextResponse.json({ rules });
}

export async function POST(request: Request) {
  const { session, errorResponse } = await requireApiRole(["SUPER_ADMIN", "MANAGER"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = blackoutRuleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid blackout rule." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const rule = await prisma.blackoutRule.create({
      data: {
        name: d.name,
        isRecurringAnnual: d.isRecurringAnnual,
        startDate: !d.isRecurringAnnual && d.startDate ? parseISODateUTC(d.startDate) : null,
        endDate: !d.isRecurringAnnual && d.endDate ? parseISODateUTC(d.endDate) : null,
        startMonth: d.isRecurringAnnual ? d.startMonth ?? null : null,
        startDay: d.isRecurringAnnual ? d.startDay ?? null : null,
        endMonth: d.isRecurringAnnual ? d.endMonth ?? null : null,
        endDay: d.isRecurringAnnual ? d.endDay ?? null : null,
        applicableState: d.applicableState?.trim() || null,
        applicableDestination: d.applicableDestination?.trim() || null,
        markupPercent: d.markupPercent,
        isActive: d.isActive,
        notes: d.notes || null,
      },
    });

    await logAudit({
      actorId: session.userId,
      actorEmail: session.email,
      actorRole: session.role,
      action: "BLACKOUT_RULE_CREATED",
      entityType: "BlackoutRule",
      entityId: rule.id,
      summary: `Created blackout rule "${rule.name}" (${d.markupPercent}% markup).`,
      afterJson: rule,
    });

    invalidatePricingConfigCache();
    return NextResponse.json({ rule }, { status: 201 });
  } catch (err) {
    console.error("Create blackout error:", err);
    return NextResponse.json({ error: "Failed to create blackout rule." }, { status: 500 });
  }
}
