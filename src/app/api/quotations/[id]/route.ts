import { NextResponse } from "next/server";
import { ApprovalStatus, QuotationStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth/session";
import {
  canApproveDiscount,
  canArchiveQuotations,
  canViewAllQuotations,
  sanitizeQuotationForRole,
} from "@/lib/auth/permissions";
import { logAudit } from "@/lib/pricing-loader";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireApiSession();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const quote = await prisma.quotation.findUnique({
    where: { id },
    include: {
      createdBy: { select: { id: true, name: true, email: true, role: true } },
      shareLogs: {
        orderBy: { createdAt: "desc" },
        include: { sharedBy: { select: { name: true, email: true } } },
      },
    },
  });

  if (!quote) {
    return NextResponse.json({ error: "Quotation not found." }, { status: 404 });
  }

  if (!canViewAllQuotations(session.role) && quote.createdById !== session.userId) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  return NextResponse.json({
    quotation: sanitizeQuotationForRole(
      quote as unknown as Record<string, unknown>,
      session.role
    ),
  });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireApiSession();
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const existing = await prisma.quotation.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Quotation not found." }, { status: 404 });
  }

  if (!canViewAllQuotations(session.role) && existing.createdById !== session.userId) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const body = await request.json();
  const data: Record<string, unknown> = {};
  const actions: string[] = [];

  if (typeof body.status === "string" && body.status in QuotationStatus) {
    data.status = body.status as QuotationStatus;
    actions.push(`status -> ${body.status}`);
  }

  if (typeof body.specialRemarks === "string") {
    data.specialRemarks = body.specialRemarks.slice(0, 2000);
    actions.push("updated remarks");
  }

  if (typeof body.isArchived === "boolean") {
    if (!canArchiveQuotations(session.role)) {
      return NextResponse.json(
        { error: "Only Managers or Super Admins can archive quotations." },
        { status: 403 }
      );
    }
    data.isArchived = body.isArchived;
    actions.push(body.isArchived ? "archived" : "unarchived");
  }

  if (typeof body.discountApprovalStatus === "string") {
    if (!canApproveDiscount(session.role)) {
      return NextResponse.json(
        { error: "Only Managers or Super Admins can approve or reject discounts." },
        { status: 403 }
      );
    }
    if (body.discountApprovalStatus in ApprovalStatus) {
      data.discountApprovalStatus = body.discountApprovalStatus as ApprovalStatus;
      data.discountApprovedById = session.userId;
      actions.push(`discount approval -> ${body.discountApprovalStatus}`);
    }
  }

  const updated = await prisma.quotation.update({
    where: { id },
    data,
    include: {
      createdBy: { select: { id: true, name: true, email: true, role: true } },
    },
  });

  await logAudit({
    actorId: session.userId,
    actorEmail: session.email,
    actorRole: session.role,
    action: "QUOTATION_UPDATED",
    entityType: "Quotation",
    entityId: id,
    summary: `Updated ${existing.quoteId}: ${actions.join(", ") || "metadata updated"}.`,
  });

  return NextResponse.json({
    quotation: sanitizeQuotationForRole(
      updated as unknown as Record<string, unknown>,
      session.role
    ),
  });
}
