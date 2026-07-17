import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/staff";
import { redFlagInputSchema } from "@/lib/admin-schemas";

export async function POST(req: Request) {
  const { error } = await requireStaff();
  if (error) return error;

  const parsed = redFlagInputSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_BODY", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  try {
    const rule = await db.redFlagRule.create({ data: parsed.data });
    return NextResponse.json({ id: rule.id }, { status: 201 });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2003") {
      return NextResponse.json({ error: "UNKNOWN_CONDITION" }, { status: 400 });
    }
    throw e;
  }
}
