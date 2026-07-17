import { z } from "zod";
import {
  AsanaCategory,
  ConditionTrack,
  ContraindicationFlag,
  ExperienceLevel,
  RedFlagSeverity,
} from "@prisma/client";

export const slugSchema = z
  .string()
  .min(2)
  .max(80)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "lowercase words separated by hyphens");

export const asanaInputSchema = z.object({
  slug: slugSchema,
  name: z.string().min(1).max(120),
  englishName: z.string().max(120).optional().nullable(),
  hindiName: z.string().max(120).optional().nullable(),
  category: z.nativeEnum(AsanaCategory),
  difficulty: z.nativeEnum(ExperienceLevel),
  instructions: z.string().min(1),
  breathingCues: z.string().optional().nullable(),
  imageUrl: z.string().url().optional().nullable(),
  videoUrl: z.string().url().optional().nullable(),
  contraindications: z
    .array(
      z.object({
        flag: z.nativeEnum(ContraindicationFlag),
        note: z.string().max(300).optional().nullable(),
      })
    )
    .default([]),
});

export const conditionInputSchema = z.object({
  slug: slugSchema,
  name: z.string().min(1).max(120),
  nameHindi: z.string().max(120).optional().nullable(),
  track: z.nativeEnum(ConditionTrack),
  description: z.string().min(1),
  aliases: z.array(z.string().min(1).max(80)).default([]),
});

export const protocolInputSchema = z.object({
  conditionId: z.string().min(1),
  level: z.nativeEnum(ExperienceLevel),
  version: z.number().int().positive().default(1),
  title: z.string().min(1).max(200),
  overview: z.string().min(1),
  durationMins: z.number().int().positive().max(240),
  frequency: z.string().min(1).max(120),
  expectedTimeline: z.string().max(300).optional().nullable(),
  precautions: z.string().min(1),
  steps: z
    .array(
      z.object({
        asanaId: z.string().min(1),
        durationSec: z.number().int().positive().max(3600).optional().nullable(),
        reps: z.number().int().positive().max(100).optional().nullable(),
        modification: z.string().max(300).optional().nullable(),
      })
    )
    .min(1),
});

export const redFlagInputSchema = z.object({
  conditionId: z.string().min(1).nullable(), // null = global rule
  name: z.string().min(1).max(150),
  patterns: z.array(z.string().min(1).max(80)).min(1),
  message: z.string().min(1),
  severity: z.nativeEnum(RedFlagSeverity),
  active: z.boolean().default(true),
});

export const statusActionSchema = z.object({
  entity: z.enum(["asana", "condition", "protocol"]),
  id: z.string().min(1),
  action: z.enum(["submit", "publish", "reject", "archive", "restore"]),
  reviewNote: z.string().max(500).optional(),
});
