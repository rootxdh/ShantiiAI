import { NextResponse } from "next/server";
import { z } from "zod";
import { RoutineStatus } from "@prisma/client";
import { auth } from "@/auth";
import { db } from "@/lib/db";

const bodySchema = z.object({
  action: z.enum(["pause", "resume", "complete", "discontinue"]),
});

const TRANSITIONS: Record<string, { from: RoutineStatus[]; to: RoutineStatus }> = {
  pause: { from: [RoutineStatus.ACTIVE], to: RoutineStatus.PAUSED },
  resume: { from: [RoutineStatus.PAUSED], to: RoutineStatus.ACTIVE },
  complete: { from: [RoutineStatus.ACTIVE, RoutineStatus.PAUSED], to: RoutineStatus.COMPLETED },
  discontinue: { from: [RoutineStatus.ACTIVE, RoutineStatus.PAUSED], to: RoutineStatus.DISCONTINUED },
};

type Params = { params: { id: string } };

export async function POST(req: Request, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });

  const routine = await db.userRoutine.findFirst({
    where: { id: params.id, userId: session.user.id },
  });
  if (!routine) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

  const transition = TRANSITIONS[parsed.data.action];
  if (!transition.from.includes(routine.status)) {
    return NextResponse.json(
      { error: "INVALID_TRANSITION", from: routine.status },
      { status: 400 }
    );
  }

  await db.userRoutine.update({
    where: { id: routine.id },
    data: {
      status: transition.to,
      ...(transition.to === RoutineStatus.COMPLETED ||
      transition.to === RoutineStatus.DISCONTINUED
        ? { endedAt: new Date() }
        : {}),
    },
  });
  return NextResponse.json({ ok: true, status: transition.to });
}
