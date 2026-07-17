import { NextResponse } from "next/server";
import { ContentStatus, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/staff";
import { asanaInputSchema } from "@/lib/admin-schemas";

type Params = { params: { id: string } };

export async function PATCH(req: Request, { params }: Params) {
  const { error } = await requireStaff();
  if (error) return error;

  const parsed = asanaInputSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_BODY", issues: parsed.error.issues },
      { status: 400 }
    );
  }
  const { contraindications, ...fields } = parsed.data;

  try {
    await db.$transaction([
      db.asana.update({ where: { id: params.id }, data: fields }),
      db.asanaContraindication.deleteMany({ where: { asanaId: params.id } }),
      db.asanaContraindication.createMany({
        data: contraindications.map((c) => ({
          asanaId: params.id,
          flag: c.flag,
          note: c.note ?? null,
        })),
      }),
    ]);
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

  const asana = await db.asana.findUnique({
    where: { id: params.id },
    select: { status: true, _count: { select: { protocolSteps: true } } },
  });
  if (!asana) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  if (asana.status !== ContentStatus.DRAFT) {
    return NextResponse.json({ error: "ONLY_DRAFT_DELETABLE" }, { status: 400 });
  }
  if (asana._count.protocolSteps > 0) {
    return NextResponse.json({ error: "IN_USE_BY_PROTOCOL" }, { status: 400 });
  }

  await db.asana.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
