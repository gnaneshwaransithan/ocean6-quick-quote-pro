import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth/session";
import { canViewAllQuotations } from "@/lib/auth/permissions";

export async function GET(request: Request) {
  const { session, errorResponse } = await requireApiSession();
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim();

  const guests = await prisma.guest.findMany({
    where: {
      ...(canViewAllQuotations(session.role)
        ? {}
        : { assignedExecutiveId: session.userId }),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { phoneE164: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: {
      assignedExecutive: { select: { id: true, name: true, email: true } },
      quotations: {
        select: {
          id: true,
          quoteId: true,
          primaryDestination: true,
          status: true,
          finalPayable: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        take: 10,
      },
    },
    orderBy: { lastEnquiryAt: "desc" },
    take: 200,
  });

  return NextResponse.json({ guests });
}

export async function PATCH(request: Request) {
  const { session, errorResponse } = await requireApiSession();
  if (errorResponse) return errorResponse;

  const body = await request.json();
  const id = typeof body.id === "string" ? body.id : "";
  const notes = typeof body.notes === "string" ? body.notes.slice(0, 2000) : "";

  const guest = await prisma.guest.findUnique({ where: { id } });
  if (!guest) {
    return NextResponse.json({ error: "Guest not found." }, { status: 404 });
  }
  if (!canViewAllQuotations(session.role) && guest.assignedExecutiveId !== session.userId) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const updated = await prisma.guest.update({
    where: { id },
    data: { notes },
  });

  return NextResponse.json({ guest: updated });
}
