import { NextResponse } from "next/server";
import { z } from "zod";
import { RoutineStatus } from "@prisma/client";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { getProfile } from "@/lib/chat";
import { getProtocolForUser } from "@/lib/retrieval";

// Start (or return the existing) routine for a condition. The protocol is
// selected for the user's experience level with contraindications applied.

const bodySchema = z.object({ conditionId: z.string().min(1) });

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  const profile = await getProfile(session.user.id);
  if (!profile) return NextResponse.json({ error: "NO_PROFILE" }, { status: 403 });

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });

  const result = await getProtocolForUser(parsed.data.conditionId, profile);
  if (!result) return NextResponse.json({ error: "NO_PROTOCOL" }, { status: 404 });

  const existing = await db.userRoutine.findFirst({
    where: {
      userId: session.user.id,
      protocolId: result.protocol.id,
      status: { in: [RoutineStatus.ACTIVE, RoutineStatus.PAUSED] },
    },
  });
  if (existing) {
    return NextResponse.json({ routineId: existing.id, alreadyStarted: true });
  }

  const routine = await db.userRoutine.create({
    data: { userId: session.user.id, protocolId: result.protocol.id },
  });
  return NextResponse.json({ routineId: routine.id, alreadyStarted: false }, { status: 201 });
}
