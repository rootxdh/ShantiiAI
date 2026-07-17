import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/staff";
import { asanaInputSchema } from "@/lib/admin-schemas";

export async function POST(req: Request) {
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
    const asana = await db.asana.create({
      data: {
        ...fields,
        contraindications: {
          create: contraindications.map((c) => ({ flag: c.flag, note: c.note ?? null })),
        },
      },
    });
    return NextResponse.json({ id: asana.id }, { status: 201 });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return NextResponse.json({ error: "SLUG_TAKEN" }, { status: 409 });
    }
    throw e;
  }
}
