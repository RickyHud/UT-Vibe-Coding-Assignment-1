import { z } from "zod";

import { MAX_CLARIFICATION_ROUNDS } from "@/lib/ai/bounds";

const source = z.enum(["founder", "inferred"]);
const stance = z.enum(["support", "contradict", "mixed", "neutral"]);

const labeled = z.object({
  id: z.string().min(1).max(80),
  text: z.string().max(800),
  source,
});

export const strategySnapshotSchema = z.object({
  scenarioId: z.enum(["nightshift", "locker", "focus", "custom"]),
  scenarioLabel: z.string().max(80),
  questionBank: z.enum(["primary", "alternate"]),
  title: z.string().max(160),
  summary: z.string().max(1500),
  audience: z.string().max(300),
  audienceSource: source,
  problem: labeled,
  solution: labeled,
  customers: labeled,
  pains: z.array(labeled).max(10),
  alternatives: z.array(labeled).max(10),
  uncertainties: z.array(labeled).max(10),
  assumptions: z
    .array(
      z.object({
        id: z.string().min(1).max(80),
        text: z.string().max(800),
        source,
        objectiveKey: z.string().max(40),
      }),
    )
    .max(10),
  objectives: z
    .array(
      z.object({
        id: z.string().min(1).max(80),
        key: z.string().min(1).max(40),
        text: z.string().max(500),
      }),
    )
    .max(8),
  questions: z
    .array(
      z.object({
        id: z.string().min(1).max(80),
        text: z.string().max(600),
        rationale: z.string().max(800),
        objectiveKey: z.string().max(40),
        followUp: z.string().max(400),
        clarification: z.string().max(500),
        allowMultiple: z.boolean().optional(),
        suggestions: z
          .array(z.object({ text: z.string().max(400), stance, followUp: z.string().max(400).optional() }))
          .max(12),
        samples: z
          .array(z.object({ participantLabel: z.string().max(80), text: z.string().max(500), stance }))
          .max(4),
      }),
    )
    .max(12),
  estimatedMinutes: z.number().min(1).max(90),
  fitNote: z.string().max(800).nullable(),
  simulated: z.boolean(),
  model: z.string().max(64).nullable(),
});

export const strategyRequestSchema = z.object({
  clientRequestId: z.uuid(),
  mode: z.enum(["live", "demo"]),
  action: z.enum([
    "generate",
    "regenerate-strategy",
    "regenerate-objectives",
    "regenerate-questions",
    "regenerate-question",
  ]),
  prompt: z.string().trim().min(1).max(4000),
  audience: z.string().max(300),
  preferences: z.string().max(500),
  additionalContext: z.string().max(1000),
  durationMinutes: z.union([z.literal(10), z.literal(15), z.literal(20), z.literal(30), z.null()]),
  questionCount: z.union([z.literal(10), z.null()]),
  clarificationAnswers: z
    .array(
      z.object({
        question: z.string().max(400),
        answer: z.string().max(800),
      }),
    )
    .max(6),
  clarificationRound: z.number().int().min(0).max(MAX_CLARIFICATION_ROUNDS),
  proceedAnyway: z.boolean(),
  questionId: z.string().max(80).nullable(),
  snapshot: strategySnapshotSchema.nullable(),
});

export type StrategyRequest = z.infer<typeof strategyRequestSchema>;
export type StrategySnapshot = z.infer<typeof strategySnapshotSchema>;
