import { z } from "zod";

const source = z.enum(["founder", "inferred"]);

const labeled = z.object({
  text: z.string(),
  source,
});

/** Root object for a full strategist decision. Structured Outputs cannot use a root union. */
export const strategistDecisionSchema = z.object({
  kind: z.enum(["clarification", "strategy"]),
  clarificationReason: z.string(),
  clarificationQuestions: z.array(z.string()),
  title: z.string(),
  summary: z.string(),
  audience: z.string(),
  audienceSource: source,
  problem: labeled,
  solution: labeled,
  customers: labeled,
  pains: z.array(labeled),
  alternatives: z.array(labeled),
  uncertainties: z.array(labeled),
  assumptions: z.array(
    z.object({
      text: z.string(),
      source,
      objectiveKey: z.string(),
    }),
  ),
  objectives: z.array(
    z.object({
      key: z.string(),
      text: z.string(),
    }),
  ),
  questions: z.array(
    z.object({
      text: z.string(),
      rationale: z.string(),
      objectiveKey: z.string(),
    }),
  ),
  estimatedMinutes: z.number(),
  fitNote: z.string(),
});

export const questionSetSchema = z.object({
  questions: z.array(
    z.object({
      text: z.string(),
      rationale: z.string(),
      objectiveKey: z.string(),
    }),
  ),
  estimatedMinutes: z.number(),
  fitNote: z.string(),
});

export const objectiveSetSchema = z.object({
  objectives: z.array(
    z.object({
      key: z.string(),
      text: z.string(),
    }),
  ),
  assumptions: z.array(
    z.object({
      text: z.string(),
      source,
      objectiveKey: z.string(),
    }),
  ),
  questionObjectiveKeys: z.array(z.string()),
});

export const singleQuestionSchema = z.object({
  text: z.string(),
  rationale: z.string(),
});

/** Homepage generation. Exactly 10 questions, with answer choices the participant can select. */
export const guidedInterviewSchema = strategistDecisionSchema.extend({
  questions: z.array(
    z.object({
      text: z.string(),
      rationale: z.string(),
      objectiveKey: z.string(),
      allowMultiple: z.boolean(),
      suggestions: z.array(z.string()),
    }),
  ),
});

export type StrategistDecision = z.infer<typeof strategistDecisionSchema>;
export type QuestionSet = z.infer<typeof questionSetSchema>;
export type ObjectiveSet = z.infer<typeof objectiveSetSchema>;
export type SingleQuestion = z.infer<typeof singleQuestionSchema>;
export type GuidedInterview = z.infer<typeof guidedInterviewSchema>;
