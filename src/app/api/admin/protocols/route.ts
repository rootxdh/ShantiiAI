import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/staff";
import { protocolInputSchema } from "@/lib/admin-schemas";

export async function POST(req: Request) {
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
    const protocol = await db.protocol.create({
      data: {
        ...fields,
        steps: {
          create: steps.map((s, i) => ({
            asanaId: s.asanaId,
            order: i + 1,
            durationSec: s.durationSec ?? null,
            reps: s.reps ?? null,
            modification: s.modification ?? null,
          })),
        },
      },
    });
    return NextResponse.json({ id: protocol.id }, { status: 201 });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError) {
      if (e.code === "P2002") {
        return NextResponse.json({ error: "LEVEL_VERSION_EXISTS" }, { status: 409 });
      }
      if (e.code === "P2003") {
        return NextResponse.json({ error: "UNKNOWN_REFERENCE" }, { status: 400 });
      }
    }
    throw e;
  }
}
