import { NextResponse } from "next/server";
import { ContentStatus, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/staff";
import { protocolInputSchema } from "@/lib/admin-schemas";

type Params = { params: { id: string } };

export async function PATCH(req: Request, { params }: Params) {
  const { error } = await requireStaff();
  if (error) return error;

  const parsed = protocolInputSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_BODY", issues: parsed.error.issues },
      { status: 400 }
    );
  }
  const { steps, ...fields } = parsed.data;

  try {
    await db.$transaction([
      db.protocol.update({ where: { id: params.id }, data: fields }),
      db.protocolStep.deleteMany({ where: { protocolId: params.id } }),
      db.protocolStep.createMany({
        data: steps.map((s, i) => ({
          protocolId: params.id,
          asanaId: s.asanaId,
          order: i + 1,
          durationSec: s.durationSec ?? null,
          reps: s.reps ?? null,
          modification: s.modification ?? null,
        })),
      }),
    ]);
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === "P2002") {
        return NextResponse.json({ error: "LEVEL_VERSION_EXISTS" }, { status: 409 });
      }
      if (e.code === "P2025") return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
      if (e.code === "P2003") return NextResponse.json({ error: "UNKNOWN_REFERENCE" }, { status: 400 });
    }
    throw e;
  }
}

export async function DELETE(_req: Request, { params }: Params) {
  const { error } = await requireStaff();
  if (error) return error;

  const protocol = await db.protocol.findUnique({
    where: { id: params.id },
    select: { status: true, _count: { select: { userRoutines: true } } },
  });
  if (!protocol) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  if (protocol.status !== ContentStatus.DRAFT) {
    return NextResponse.json({ error: "ONLY_DRAFT_DELETABLE" }, { status: 400 });
  }
  if (protocol._count.userRoutines > 0) {
    return NextResponse.json({ error: "IN_USE_BY_USERS" }, { status: 400 });
  }

  await db.protocol.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
