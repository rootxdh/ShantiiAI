import { NextResponse } from "next/server";
import { z } from "zod";
import { RoutineStatus } from "@prisma/client";
import { auth } from "@/auth";
import { db } from "@/lib/db";

// Answer a pain check-in. "better" resumes paused routines; "worse" keeps
// them paused and the UI advises seeing a doctor before continuing.

const bodySchema = z.object({
  answer: z.enum(["better", "same", "worse"]),
});

type Params = { params: { id: string } };

export async function POST(req: Request, { params }: Params) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });

  const checkIn = await db.checkIn.findFirst({
    where: { id: params.id, userId: session.user.id, answeredAt: null },
  });
  if (!checkIn) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });

  await db.checkIn.update({
    where: { id: checkIn.id },
    data: { answer: parsed.data.answer, answeredAt: new Date() },
  });

  let resumed = false;
  if (parsed.data.answer === "better") {
    await db.userRoutine.updateMany({
      where: { userId: session.user.id, status: RoutineStatus.PAUSED },
      data: { status: RoutineStatus.ACTIVE },
    });
    resumed = true;
  }

  return NextResponse.json({ ok: true, resumed, answer: parsed.data.answer });
}
