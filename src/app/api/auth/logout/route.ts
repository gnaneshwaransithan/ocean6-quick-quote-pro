import { NextResponse } from "next/server";
import { clearSessionCookie, getSession } from "@/lib/auth/session";
import { logAudit } from "@/lib/pricing-loader";

export async function POST() {
  const session = await getSession();
  await clearSessionCookie();

  if (session) {
    await logAudit({
      actorId: session.userId,
      actorEmail: session.email,
      actorRole: session.role,
      action: "USER_LOGOUT",
      entityType: "User",
      entityId: session.userId,
      summary: `User signed out: ${session.email}`,
    });
  }

  return NextResponse.json({ success: true });
}
