import { NextResponse } from "next/server";
import { ContentStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { requireStaff } from "@/lib/staff";
import { statusActionSchema } from "@/lib/admin-schemas";

// Review workflow: DRAFT -submit-> IN_REVIEW -publish-> PUBLISHED
//                  IN_REVIEW -reject-> DRAFT
//                  PUBLISHED -archive-> ARCHIVED -restore-> DRAFT
// All staff (ADMIN / THERAPIST_REVIEWER) may perform every action; publish
// additionally records who reviewed a protocol.
const TRANSITIONS: Record<string, { from: ContentStatus[]; to: ContentStatus }> = {
  submit: { from: [ContentStatus.DRAFT], to: ContentStatus.IN_REVIEW },
  publish: { from: [ContentStatus.IN_REVIEW], to: ContentStatus.PUBLISHED },
  reject: { from: [ContentStatus.IN_REVIEW], to: ContentStatus.DRAFT },
  archive: { from: [ContentStatus.PUBLISHED], to: ContentStatus.ARCHIVED },
  restore: { from: [ContentStatus.ARCHIVED], to: ContentStatus.DRAFT },
};

export async function POST(req: Request) {
  const { user, error } = await requireStaff();
  if (error) return error;

  const parsed = statusActionSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_BODY", issues: parsed.error.issues },
      { status: 400 }
    );
  }
  const { entity, id, action, reviewNote } = parsed.data;
  const transition = TRANSITIONS[action];

  const current =
    entity === "asana"
      ? await db.asana.findUnique({ where: { id }, select: { status: true } })
      : entity === "condition"
        ? await db.condition.findUnique({ where: { id }, select: { status: true } })
        : await db.protocol.findUnique({ where: { id }, select: { status: true } });

  if (!current) return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  if (!transition.from.includes(current.status)) {
    return NextResponse.json(
      { error: "INVALID_TRANSITION", from: current.status, action },
      { status: 400 }
    );
  }

  // SAFETY: a protocol may only be published when every asana it references
  // is itself PUBLISHED — users must never receive unvetted asana content.
  if (entity === "protocol" && action === "publish") {
    const unpublished = await db.protocolStep.findMany({
      where: { protocolId: id, asana: { status: { not: ContentStatus.PUBLISHED } } },
      select: { asana: { select: { name: true, status: true } } },
    });
    if (unpublished.length > 0) {
      return NextResponse.json(
        {
          error: "UNPUBLISHED_ASANAS",
          asanas: unpublished.map((s) => `${s.asana.name} (${s.asana.status})`),
        },
        { status: 400 }
      );
    }
  }

  if (entity === "asana") {
    await db.asana.update({ where: { id }, data: { status: transition.to } });
  } else if (entity === "condition") {
    await db.condition.update({ where: { id }, data: { status: transition.to } });
  } else {
    await db.protocol.update({
      where: { id },
      data: {
        status: transition.to,
        ...(action === "publish"
          ? { reviewedById: user.id, reviewedAt: new Date(), reviewNote: reviewNote ?? null }
          : {}),
        ...(action === "reject" ? { reviewNote: reviewNote ?? null } : {}),
      },
    });
  }

  return NextResponse.json({ ok: true, status: transition.to });
}
