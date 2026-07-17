import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import {
  PrismaClient,
  AsanaCategory,
  ConditionTrack,
  ContentStatus,
  ContraindicationFlag,
  ExperienceLevel,
  RedFlagSeverity,
} from "@prisma/client";
import { z } from "zod";

// SAFETY (CLAUDE.md): seeds always land as DRAFT. Publishing happens only
// through the admin review workflow.
const SEED_STATUS = ContentStatus.DRAFT;

const prisma = new PrismaClient();

const contraindicationSchema = z.object({
  flag: z.nativeEnum(ContraindicationFlag),
  note: z.string().optional(),
});

const asanaSchema = z.object({
  slug: z.string().min(1),
  name: z.string().min(1),
  englishName: z.string().optional(),
  hindiName: z.string().optional(),
  category: z.nativeEnum(AsanaCategory),
  difficulty: z.nativeEnum(ExperienceLevel).default("BEGINNER"),
  instructions: z.string().min(1),
  breathingCues: z.string().optional(),
  contraindications: z.array(contraindicationSchema).default([]),
});

const conditionSchema = z.object({
  slug: z.string().min(1),
  name: z.string().min(1),
  nameHindi: z.string().optional(),
  track: z.nativeEnum(ConditionTrack),
  description: z.string().min(1),
  aliases: z.array(z.string()).default([]),
});

const redFlagSchema = z.object({
  name: z.string().min(1),
  patterns: z.array(z.string()).min(1),
  severity: z.nativeEnum(RedFlagSeverity),
  message: z.string().min(1),
});

const protocolStepSchema = z.object({
  asanaSlug: z.string().min(1),
  order: z.number().int().positive(),
  durationSec: z.number().int().positive().nullable().optional(),
  reps: z.number().int().positive().nullable().optional(),
  modification: z.string().nullable().optional(),
});

const protocolSchema = z.object({
  level: z.nativeEnum(ExperienceLevel).default("BEGINNER"),
  version: z.number().int().positive().default(1),
  title: z.string().min(1),
  overview: z.string().min(1),
  durationMins: z.number().int().positive(),
  frequency: z.string().min(1),
  expectedTimeline: z.string().optional(),
  precautions: z.string().min(1),
  steps: z.array(protocolStepSchema).min(1),
});

const seedFileSchema = z.object({
  _comment: z.string().optional(),
  asanas: z.array(asanaSchema).default([]),
  condition: conditionSchema.optional(),
  redFlags: z.array(redFlagSchema).default([]),
  // Global escalation rules (conditionId null) — apply to every conversation
  globalRedFlags: z.array(redFlagSchema).default([]),
  protocol: protocolSchema.optional(),
});

async function seedFile(filePath: string) {
  const raw = JSON.parse(await readFile(filePath, "utf-8"));
  const data = seedFileSchema.parse(raw);
  const fileName = path.basename(filePath);

  // Asanas + structured contraindications (idempotent by slug)
  for (const asana of data.asanas) {
    const { contraindications, ...fields } = asana;
    const record = await prisma.asana.upsert({
      where: { slug: fields.slug },
      create: { ...fields, status: SEED_STATUS },
      update: { ...fields },
    });
    await prisma.asanaContraindication.deleteMany({
      where: { asanaId: record.id },
    });
    if (contraindications.length > 0) {
      await prisma.asanaContraindication.createMany({
        data: contraindications.map((c) => ({ asanaId: record.id, ...c })),
      });
    }
  }

  if (data.globalRedFlags.length > 0) {
    await prisma.redFlagRule.deleteMany({
      where: { conditionId: null, name: { in: data.globalRedFlags.map((r) => r.name) } },
    });
    await prisma.redFlagRule.createMany({
      data: data.globalRedFlags.map((r) => ({ conditionId: null, ...r })),
    });
  }

  if (!data.condition) {
    console.log(
      `  ${fileName}: ${data.asanas.length} asana(s), ` +
        `${data.globalRedFlags.length} global red flag(s), no condition`
    );
    return;
  }

  const { slug, ...conditionFields } = data.condition;
  const condition = await prisma.condition.upsert({
    where: { slug },
    create: { slug, ...conditionFields, status: SEED_STATUS },
    update: { ...conditionFields },
  });

  // Red-flag rules: replace this condition's rules wholesale on re-seed
  await prisma.redFlagRule.deleteMany({ where: { conditionId: condition.id } });
  if (data.redFlags.length > 0) {
    await prisma.redFlagRule.createMany({
      data: data.redFlags.map((r) => ({ conditionId: condition.id, ...r })),
    });
  }

  if (data.protocol) {
    const { steps, ...protocolFields } = data.protocol;

    const asanaIds = new Map<string, string>();
    for (const step of steps) {
      if (asanaIds.has(step.asanaSlug)) continue;
      const asana = await prisma.asana.findUnique({
        where: { slug: step.asanaSlug },
        select: { id: true },
      });
      if (!asana) {
        throw new Error(
          `${fileName}: protocol step references unknown asana "${step.asanaSlug}"`
        );
      }
      asanaIds.set(step.asanaSlug, asana.id);
    }

    const protocol = await prisma.protocol.upsert({
      where: {
        conditionId_level_version: {
          conditionId: condition.id,
          level: protocolFields.level,
          version: protocolFields.version,
        },
      },
      create: {
        conditionId: condition.id,
        ...protocolFields,
        status: SEED_STATUS,
      },
      update: { ...protocolFields },
    });

    await prisma.protocolStep.deleteMany({ where: { protocolId: protocol.id } });
    await prisma.protocolStep.createMany({
      data: steps.map((s) => ({
        protocolId: protocol.id,
        asanaId: asanaIds.get(s.asanaSlug)!,
        order: s.order,
        durationSec: s.durationSec ?? null,
        reps: s.reps ?? null,
        modification: s.modification ?? null,
      })),
    });
  }

  console.log(
    `  ${fileName}: condition "${condition.slug}", ` +
      `${data.asanas.length} asana(s), ${data.redFlags.length} red flag(s)` +
      `${data.protocol ? ", 1 protocol" : ""} — all DRAFT`
  );
}

async function main() {
  const seedDir = path.join(__dirname, "..", "data", "seed");
  const files = (await readdir(seedDir))
    .filter((f) => f.endsWith(".json"))
    .sort();

  if (files.length === 0) {
    console.log(`No seed files found in ${seedDir}`);
    return;
  }

  console.log(`Seeding ${files.length} file(s) from data/seed/ as DRAFT:`);
  for (const file of files) {
    await seedFile(path.join(seedDir, file));
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
