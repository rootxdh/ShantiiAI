import { NextResponse } from "next/server";
import { z } from "zod";
import { AgeBand, ConsentType, ExperienceLevel, InjuryArea, Sex } from "@prisma/client";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { CONSENT_VERSION } from "@/lib/consent";

const intakeSchema = z
  .object({
    ageBand: z.nativeEnum(AgeBand),
    sex: z.nativeEnum(Sex).optional(),
    experienceLevel: z.nativeEnum(ExperienceLevel),
    injuries: z.array(z.nativeEnum(InjuryArea)).default([]),
    hasHypertension: z.boolean().default(false),
    hasHeartCondition: z.boolean().default(false),
    hasGlaucoma: z.boolean().default(false),
    recentSurgery: z.boolean().default(false),
    surgeryNote: z.string().max(500).optional(),
    isPregnant: z.boolean().default(false),
    pregnancyTrimester: z.number().int().min(1).max(3).optional(),
    otherConditions: z.string().max(1000).optional(),
    // Age policy: under-13 not allowed; 13+ attestation required
    age13Confirmed: z.literal(true),
    healthDataConsent: z.literal(true),
  })
  .refine((d) => !d.isPregnant || d.pregnancyTrimester !== undefined, {
    path: ["pregnancyTrimester"],
    message: "Trimester is required when pregnant",
  });

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const parsed = intakeSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_BODY", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const userId = session.user.id;

  const profileData = {
    ageBand: d.ageBand,
    sex: d.sex ?? null,
    experienceLevel: d.experienceLevel,
    injuries: d.injuries,
    hasHypertension: d.hasHypertension,
    hasHeartCondition: d.hasHeartCondition,
    hasGlaucoma: d.hasGlaucoma,
    recentSurgery: d.recentSurgery,
    surgeryNote: d.recentSurgery ? (d.surgeryNote ?? null) : null,
    isPregnant: d.isPregnant,
    pregnancyTrimester: d.isPregnant ? d.pregnancyTrimester : null,
    otherConditions: d.otherConditions ?? null,
  };

  await db.$transaction([
    db.healthProfile.upsert({
      where: { userId },
      create: { userId, ...profileData },
      update: profileData,
    }),
    db.consent.create({
      data: {
        userId,
        type: ConsentType.HEALTH_DATA_PROCESSING,
        version: CONSENT_VERSION,
      },
    }),
  ]);

  return NextResponse.json({ ok: true });
}
