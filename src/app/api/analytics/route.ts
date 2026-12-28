import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth/session";
import {
  canViewAllQuotations,
  canViewFinancialAnalytics,
} from "@/lib/auth/permissions";
import { todayISOInIST } from "@/lib/utils/format";

export async function GET(request: Request) {
  const { session, errorResponse } = await requireApiSession();
  if (errorResponse) return errorResponse;

  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from")?.trim();
  const to = searchParams.get("to")?.trim();

  const whereScope = canViewAllQuotations(session.role)
    ? { isArchived: false }
    : { isArchived: false, createdById: session.userId };

  const dateFilter =
    from || to
      ? {
          createdAt: {
            ...(from ? { gte: new Date(`${from}T00:00:00+05:30`) } : {}),
            ...(to ? { lte: new Date(`${to}T23:59:59+05:30`) } : {}),
          },
        }
      : {};

  const rows = await prisma.quotation.findMany({
    where: { ...whereScope, ...dateFilter },
    include: {
      createdBy: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const todayISO = todayISOInIST();
  const currentMonth = todayISO.slice(0, 7);

  let todayCount = 0;
  let monthCount = 0;
  let sharedCount = 0;
  let acceptedCount = 0;
  let confirmedCount = 0;
  let pendingCount = 0;
  let expiredCount = 0;
  let lostCount = 0;
  let draftCount = 0;

  let eligibleForConversion = 0;
  let totalQuotedValue = 0;
  let confirmedBookingValue = 0;
  let estimatedGrossProfit = 0;
  let marginSum = 0;
  let marginCount = 0;

  const destMap = new Map<string, number>();
  const catMap = new Map<string, number>();
  const execMap = new Map<string, { name: string; count: number; confirmed: number; value: number }>();

  for (const q of rows) {
    const createdIST = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(q.createdAt);

    if (createdIST === todayISO) todayCount++;
    if (createdIST.startsWith(currentMonth)) monthCount++;

    if (q.status === "DRAFT") draftCount++;
    if (q.status === "SHARED") sharedCount++;
    if (q.status === "ACCEPTED") acceptedCount++;
    if (q.status === "BOOKING_CONFIRMED") confirmedCount++;
    if (q.status === "UNDER_DISCUSSION" || q.status === "SHARED") pendingCount++;
    if (q.status === "EXPIRED") expiredCount++;
    if (q.status === "LOST") lostCount++;

    // Exclude drafts and superseded revisions from conversion & revenue stats
    const isActiveCommercial = q.status !== "DRAFT" && q.status !== "REVISED" && q.status !== "CANCELLED";
    if (isActiveCommercial) {
      eligibleForConversion++;
      const payable = Number(q.finalPayable);
      totalQuotedValue += payable;

      if (q.status === "BOOKING_CONFIRMED") {
        confirmedBookingValue += payable;
      }

      estimatedGrossProfit += Number(q.grossProfit);
      marginSum += Number(q.grossProfitMargin);
      marginCount++;

      destMap.set(q.primaryDestination, (destMap.get(q.primaryDestination) ?? 0) + 1);
      catMap.set(q.accommodationCategoryName, (catMap.get(q.accommodationCategoryName) ?? 0) + 1);

      const execEntry = execMap.get(q.createdById) ?? {
        name: q.createdBy.name,
        count: 0,
        confirmed: 0,
        value: 0,
      };
      execEntry.count++;
      if (q.status === "BOOKING_CONFIRMED") execEntry.confirmed++;
      execEntry.value += payable;
      execMap.set(q.createdById, execEntry);
    }
  }

  const popularDestinations = Array.from(destMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const popularCategories = Array.from(catMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const executivePerformance = Array.from(execMap.values()).sort((a, b) => b.value - a.value);

  const allowFinancials = canViewFinancialAnalytics(session.role);

  return NextResponse.json({
    allowFinancials,
    summary: {
      totalQuotations: rows.length,
      todayQuotations: todayCount,
      monthlyQuotations: monthCount,
      draftQuotations: draftCount,
      sharedQuotations: sharedCount,
      acceptedQuotations: acceptedCount,
      confirmedBookings: confirmedCount,
      pendingQuotations: pendingCount,
      expiredQuotations: expiredCount,
      lostQuotations: lostCount,
      conversionRate:
        eligibleForConversion > 0
          ? Number((((acceptedCount + confirmedCount) / eligibleForConversion) * 100).toFixed(2))
          : 0,
      totalQuotedValue: allowFinancials ? Number(totalQuotedValue.toFixed(2)) : null,
      confirmedBookingValue: allowFinancials ? Number(confirmedBookingValue.toFixed(2)) : null,
      averageQuotationValue: allowFinancials
        ? eligibleForConversion > 0
          ? Number((totalQuotedValue / eligibleForConversion).toFixed(2))
          : 0
        : null,
      estimatedGrossProfit: allowFinancials ? Number(estimatedGrossProfit.toFixed(2)) : null,
      averageGrossProfitMargin: allowFinancials
        ? marginCount > 0
          ? Number((marginSum / marginCount).toFixed(2))
          : 0
        : null,
    },
    popularDestinations,
    popularCategories,
    executivePerformance: allowFinancials ? executivePerformance : [],
  });
}
