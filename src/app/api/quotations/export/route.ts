import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiRole } from "@/lib/auth/session";
import { formatDateIN } from "@/lib/utils/format";

function csvCell(val: unknown): string {
  const s = String(val ?? "").replace(/"/g, '""');
  return `"${s}"`;
}

export async function GET() {
  const { errorResponse } = await requireApiRole(["SUPER_ADMIN", "MANAGER"]);
  if (errorResponse) return errorResponse;

  const rows = await prisma.quotation.findMany({
    where: { isArchived: false },
    include: { createdBy: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
    take: 5000,
  });

  const headers = [
    "Quote ID",
    "Version",
    "Date",
    "Guest Name",
    "WhatsApp",
    "Destination",
    "State",
    "Check-in",
    "Check-out",
    "Nights",
    "Days",
    "Pax",
    "Rooms",
    "Category",
    "Meal Plan",
    "Vehicle",
    "Internal Cost",
    "Markup %",
    "Net Quotation",
    "GST",
    "Final Payable",
    "Gross Profit",
    "Status",
    "Executive",
  ];

  const lines = [
    headers.map(csvCell).join(","),
    ...rows.map((q) =>
      [
        q.quoteId,
        q.version,
        formatDateIN(q.createdAt),
        q.guestName,
        q.phoneE164,
        q.primaryDestination,
        q.primaryState,
        formatDateIN(q.checkInDate),
        formatDateIN(q.checkOutDate),
        q.nights,
        q.days,
        q.totalPax,
        q.roomCount,
        q.accommodationCategoryName,
        q.mealPlan,
        q.vehicleCategoryName,
        Number(q.internalCost).toFixed(2),
        Number(q.appliedMarkupPercent).toFixed(2),
        Number(q.netQuotation).toFixed(2),
        Number(q.gstAmount).toFixed(2),
        Number(q.finalPayable).toFixed(2),
        Number(q.grossProfit).toFixed(2),
        q.status,
        q.createdBy.name,
      ]
        .map(csvCell)
        .join(",")
    ),
  ];

  return new NextResponse(lines.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ocean6-quotations-export.csv"`,
    },
  });
}
