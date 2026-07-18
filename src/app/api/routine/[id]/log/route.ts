import { NextResponse } from "next/server";
import { z } from "zod";
import { RoutineStatus, SessionFeedback } from "@prisma/client";
import { auth } from "@/auth";
import { db } from "@/lib/db";

// Log a completed practice session. SAFETY: FELT_PAIN (or pain >= 7) pauses
// the routine and opens a check-in — no further nudging until the user
// confirms how they feel (CTO decision, pause-on-pain).

const bodySchema = z.object({
  durationMins: z.number().int().min(1).max(240).optional(),
  feedback: z.nativeEnum(SessionFeedback).optional(),
  painLevel: z.number().int().min(0).max(10).optional(),
});

type Params = { params: { id: string } };

export async function POST(req: Request, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });

  const routine = await db.userRoutine.findFirst({
    where: { id: params.id, userId: session.user.id },
    include: {
      protocol: { select: { condition: { select: { name: true } } } },
    },
  });
  if (!routine) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  if (routine.status !== RoutineStatus.ACTIVE && routine.status !== RoutineStatus.PAUSED) {
    return NextResponse.json({ error: "ROUTINE_NOT_ACTIVE" }, { status: 400 });
  }

  const { durationMins, feedback, painLevel } = parsed.data;
  await db.sessionLog.create({
    data: {
      userRoutineId: routine.id,
      durationMins: durationMins ?? null,
      feedback: feedback ?? null,
      painLevel: painLevel ?? null,
    },
  });

  const painful = feedback === SessionFeedback.FELT_PAIN || (painLevel ?? 0) >= 7;
  if (painful) {
    await db.userRoutine.update({
      where: { id: routine.id },
      data: { status: RoutineStatus.PAUSED },
    });
    const checkIn = await db.checkIn.create({
      data: {
        userId: session.user.id,
        question: `You felt pain during your ${routine.protocol.condition.name} practice. How are you feeling now?`,
        scheduled: new Date(),
      },
    });
    return NextResponse.json({
      ok: true,
      paused: true,
      checkIn: { id: checkIn.id, question: checkIn.question },
    });
  }

  return NextResponse.json({ ok: true, paused: false });
}
