import { NextResponse } from "next/server";
import { ContentStatus, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/staff";
import { conditionInputSchema } from "@/lib/admin-schemas";

type Params = { params: { id: string } };

export async function PATCH(req: Request, { params }: Params) {
  const { error } = await requireStaff();
  if (error) return error;

  const parsed = conditionInputSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_BODY", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  try {
    await db.condition.update({ where: { id: params.id }, data: parsed.data });
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === "P2002") return NextResponse.json({ error: "SLUG_TAKEN" }, { status: 409 });
      if (e.code === "P2025") return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
    }
    throw e;
  }
}

export async function DELETE(_req: Request, { params }: Params) {
  const { error } = await requireStaff();
  if (error) return error;

  const condition = await db.condition.findUnique({
    where: { id: params.id },
    select: { status: true, _count: { select: { protocols: true, chunks: true } } },
  });
  if (!condition) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  if (condition.status !== ContentStatus.DRAFT) {
    return NextResponse.json({ error: "ONLY_DRAFT_DELETABLE" }, { status: 400 });
  }
  if (condition._count.protocols > 0 || condition._count.chunks > 0) {
    return NextResponse.json({ error: "HAS_DEPENDENTS" }, { status: 400 });
  }

  await db.$transaction([
    db.redFlagRule.deleteMany({ where: { conditionId: params.id } }),
    db.condition.delete({ where: { id: params.id } }),
  ]);
  return NextResponse.json({ ok: true });
}
