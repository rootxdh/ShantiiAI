import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/staff";
import { conditionInputSchema } from "@/lib/admin-schemas";

export async function POST(req: Request) {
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
    const condition = await db.condition.create({ data: parsed.data });
    return NextResponse.json({ id: condition.id }, { status: 201 });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return NextResponse.json({ error: "SLUG_TAKEN" }, { status: 409 });
    }
    throw e;
  }
}
