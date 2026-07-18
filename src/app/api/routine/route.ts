import { NextResponse } from "next/server";
import { RoutineStatus } from "@prisma/client";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { computeStreak, dayKeyIST } from "@/lib/streak";

// Routine dashboard data: active/paused routines with today's status, streak,
// and any pending check-in.

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

  const routines = await db.userRoutine.findMany({
    where: {
      userId: session.user.id,
      status: { in: [RoutineStatus.ACTIVE, RoutineStatus.PAUSED] },
    },
    orderBy: { startedAt: "desc" },
    include: {
      protocol: {
        select: {
          title: true,
          durationMins: true,
          frequency: true,
          condition: { select: { name: true, nameHindi: true, slug: true } },
          _count: { select: { steps: true } },
        },
      },
      sessions: {
        orderBy: { completedAt: "desc" },
        select: { completedAt: true, feedback: true, painLevel: true },
      },
    },
  });

  const pendingCheckIn = await db.checkIn.findFirst({
    where: { userId: session.user.id, answeredAt: null },
    orderBy: { scheduled: "desc" },
    select: { id: true, question: true },
  });

  const today = dayKeyIST(new Date());
  return NextResponse.json({
    routines: routines.map((r) => ({
      id: r.id,
      status: r.status,
      startedAt: r.startedAt,
      protocol: {
        title: r.protocol.title,
        durationMins: r.protocol.durationMins,
        frequency: r.protocol.frequency,
        stepCount: r.protocol._count.steps,
      },
      condition: r.protocol.condition,
      todayLogged: r.sessions.some((s) => dayKeyIST(s.completedAt) === today),
      streak: computeStreak(r.sessions.map((s) => s.completedAt)),
      totalSessions: r.sessions.length,
    })),
    pendingCheckIn,
  });
}
