import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({ status: "ok", database: "connected", timezone: "Asia/Kolkata" });
  } catch {
    return NextResponse.json(
      { status: "degraded", database: "unreachable", timezone: "Asia/Kolkata" },
      { status: 503 }
    );
  }
}
