import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth/session";
import { masterStayDataCreateSchema } from "@/lib/validation/schemas";
import { SPECIAL_DESTINATIONS } from "@/lib/constants/india";

const FALLBACK_ROOM_TYPES = [
  "Standard Room",
  "Deluxe Room",
  "Super Deluxe Room",
  "Premium Room",
  "Executive Suite",
  "Family Room",
  "Honeymoon Suite",
  "Luxury Cottage",
];

export async function GET() {
  const { errorResponse } = await requireApiSession();
  if (errorResponse) return errorResponse;

  try {
    const [destinations, properties, roomTypes] = await Promise.all([
      prisma.masterDestination.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        select: { id: true, name: true, stateName: true },
      }),
      prisma.masterProperty.findMany({
        where: { isActive: true },
        orderBy: [{ destinationName: "asc" }, { name: "asc" }],
        select: { id: true, name: true, destinationName: true, defaultRoomType: true },
      }),
      prisma.masterRoomType.findMany({
        where: { isActive: true },
        orderBy: { name: "asc" },
        select: { id: true, name: true },
      }),
    ]);

    return NextResponse.json({
      destinations,
      properties,
      roomTypes:
        roomTypes.length > 0
          ? roomTypes
          : FALLBACK_ROOM_TYPES.map((name, i) => ({ id: `default-${i}`, name })),
    });
  } catch {
    return NextResponse.json({
      destinations: SPECIAL_DESTINATIONS.map((d, i) => ({
        id: `default-dest-${i}`,
        name: d.destinationName,
        stateName: d.stateName,
      })),
      properties: [],
      roomTypes: FALLBACK_ROOM_TYPES.map((name, i) => ({ id: `default-${i}`, name })),
      fallback: true,
    });
  }
}

export async function POST(request: Request) {
  const { errorResponse } = await requireApiSession();
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const parsed = masterStayDataCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid master data payload." },
        { status: 400 }
      );
    }

    const data = parsed.data;

    if (data.type === "destination") {
      const existing = await prisma.masterDestination.findFirst({
        where: { name: { equals: data.name, mode: "insensitive" } },
      });
      const item = existing
        ? await prisma.masterDestination.update({
            where: { id: existing.id },
            data: {
              isActive: true,
              stateName: data.stateName ?? existing.stateName,
            },
            select: { id: true, name: true, stateName: true },
          })
        : await prisma.masterDestination.create({
            data: {
              name: data.name,
              stateName: data.stateName ?? null,
              isActive: true,
            },
            select: { id: true, name: true, stateName: true },
          });
      return NextResponse.json({ type: "destination", item }, { status: existing ? 200 : 201 });
    }

    if (data.type === "property") {
      const destKey = data.destinationName?.trim() || "";
      const existing = await prisma.masterProperty.findFirst({
        where: {
          name: { equals: data.name, mode: "insensitive" },
          destinationName: { equals: destKey, mode: "insensitive" },
        },
      });
      const item = existing
        ? await prisma.masterProperty.update({
            where: { id: existing.id },
            data: {
              isActive: true,
              defaultRoomType: data.defaultRoomType ?? existing.defaultRoomType,
            },
            select: { id: true, name: true, destinationName: true, defaultRoomType: true },
          })
        : await prisma.masterProperty.create({
            data: {
              name: data.name,
              destinationName: destKey,
              defaultRoomType: data.defaultRoomType ?? null,
              isActive: true,
            },
            select: { id: true, name: true, destinationName: true, defaultRoomType: true },
          });
      return NextResponse.json({ type: "property", item }, { status: existing ? 200 : 201 });
    }

    const existing = await prisma.masterRoomType.findFirst({
      where: { name: { equals: data.name, mode: "insensitive" } },
    });
    const item = existing
      ? await prisma.masterRoomType.update({
          where: { id: existing.id },
          data: { isActive: true },
          select: { id: true, name: true },
        })
      : await prisma.masterRoomType.create({
          data: { name: data.name, isActive: true },
          select: { id: true, name: true },
        });
    return NextResponse.json({ type: "roomType", item }, { status: existing ? 200 : 201 });
  } catch (err) {
    console.error("Master stay data save error:", err);
    return NextResponse.json(
      { error: "Unable to save reusable master data. Check database connection." },
      { status: 500 }
    );
  }
}
