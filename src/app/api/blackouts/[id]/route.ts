import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/auth/session";
import { blackoutRuleSchema } from "@/lib/validation/schemas";
import { invalidatePricingConfigCache, logAudit } from "@/lib/pricing-loader";
import { parseISODateUTC } from "@/lib/utils/format";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireApiRole(["SUPER_ADMIN", "MANAGER"]);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const existing = await prisma.blackoutRule.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Blackout rule not found." }, { status: 404 });
  }

  const body = await request.json();
  const parsed = blackoutRuleSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid blackout update." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const updated = await prisma.blackoutRule.update({
    where: { id },
    data: {
      name: d.name ?? existing.name,
      isRecurringAnnual: d.isRecurringAnnual ?? existing.isRecurringAnnual,
      startDate:
        d.startDate !== undefined
          ? d.startDate
            ? parseISODateUTC(d.startDate)
            : null
          : existing.startDate,
      endDate:
        d.endDate !== undefined
          ? d.endDate
            ? parseISODateUTC(d.endDate)
            : null
          : existing.endDate,
      startMonth: d.startMonth !== undefined ? d.startMonth : existing.startMonth,
      startDay: d.startDay !== undefined ? d.startDay : existing.startDay,
      endMonth: d.endMonth !== undefined ? d.endMonth : existing.endMonth,
      endDay: d.endDay !== undefined ? d.endDay : existing.endDay,
      applicableState:
        d.applicableState !== undefined ? d.applicableState || null : existing.applicableState,
      applicableDestination:
        d.applicableDestination !== undefined
          ? d.applicableDestination || null
          : existing.applicableDestination,
      markupPercent: d.markupPercent ?? existing.markupPercent,
      isActive: d.isActive ?? existing.isActive,
      notes: d.notes !== undefined ? d.notes || null : existing.notes,
    },
  });

  await logAudit({
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    action: "BLACKOUT_RULE_UPDATED",
    entityType: "BlackoutRule",
    entityId: id,
    summary: `Updated blackout rule "${updated.name}".`,
    beforeJson: existing,
    afterJson: updated,
  });

  invalidatePricingConfigCache();
  return NextResponse.json({ rule: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireApiRole(["SUPER_ADMIN"]);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const existing = await prisma.blackoutRule.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Blackout rule not found." }, { status: 404 });
  }

  await prisma.blackoutRule.delete({ where: { id } });

  await logAudit({
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    action: "BLACKOUT_RULE_DELETED",
    entityType: "BlackoutRule",
    entityId: id,
    summary: `Deleted blackout rule "${existing.name}".`,
    beforeJson: existing,
  });

  invalidatePricingConfigCache();
  return NextResponse.json({ success: true });
}
