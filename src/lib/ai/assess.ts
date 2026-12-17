import { questionBounds } from "@/lib/ai/bounds";
import {
  guidedInterviewSchema,
  objectiveSetSchema,
  questionSetSchema,
  singleQuestionSchema,
  strategistDecisionSchema,
  type GuidedInterview,
  type ObjectiveSet,
  type QuestionSet,
  type SingleQuestion,
  type StrategistDecision,
} from "@/lib/ai/schemas";

const LEADING =
  /\b(don't you|do you agree|wouldn't you|you need our|how much do you love|would you buy this|isn't this|our solution is)\b/i;

const PUBLIC_PITCH = /\b(would you buy|our solution|our product|our startup|sign up|download our)\b/i;

export function cleanText(value: string, max: number): string {
  return value.replace(/\u0000/g, "").replace(/\s+/g, " ").trim().slice(0, max);
}

export function assessDecision(
  raw: unknown,
  options: { duration: number | null; forceStrategy: boolean; previousQuestions: string[] },
): { ok: true; value: StrategistDecision } | { ok: false; reason: string } {
  const parsed = strategistDecisionSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, reason: "The response did not match the strategy schema." };
  const value = normalizeDecision(parsed.data);
  if (value.kind === "clarification") {
    if (options.forceStrategy) {
      return { ok: false, reason: "A strategy is required. Return kind strategy and label gaps as inferred assumptions." };
    }
    if (value.clarificationQuestions.length < 1 || value.clarificationQuestions.length > 3) {
      return { ok: false, reason: "Ask 1 to 3 clarification questions, or return a strategy." };
    }
    if (value.clarificationQuestions.some((question) => question.length < 12)) {
      return { ok: false, reason: "Clarification questions are too short to be specific." };
    }
    const repeated = value.clarificationQuestions.every((question) =>
      options.previousQuestions.includes(question),
    );
    if (options.previousQuestions.length > 0 && repeated) {
      return { ok: false, reason: "Ask new clarification questions or return a strategy." };
    }
    return { ok: true, value };
  }
  return assessStrategyShape(value, options.duration);
}

function assessStrategyShape(
  value: StrategistDecision,
  duration: number | null,
): { ok: true; value: StrategistDecision } | { ok: false; reason: string } {
  const bounds = questionBounds(duration);
  if (value.objectives.length < 1 || value.objectives.length > 6) {
    return { ok: false, reason: "Use 1 to 6 research objectives." };
  }
  if (value.questions.length < bounds.min || value.questions.length > bounds.max) {
    return {
      ok: false,
      reason: `Use ${bounds.min} to ${bounds.max} questions for this duration preference.`,
    };
  }
  if (value.assumptions.length < 1 || value.assumptions.length > 8) {
    return { ok: false, reason: "Include 1 to 8 assumptions." };
  }
  const keys = new Set(value.objectives.map((objective) => objective.key));
  if (keys.size !== value.objectives.length) return { ok: false, reason: "Objective keys must be unique." };
  if (value.objectives.some((objective) => objective.text.length < 8)) {
    return { ok: false, reason: "Each objective needs a specific sentence." };
  }
  for (const question of value.questions) {
    if (question.text.length < 12) return { ok: false, reason: "A question is too short." };
    if (!keys.has(question.objectiveKey)) {
      return { ok: false, reason: "Every question must use an objective key from the objective list." };
    }
    if (LEADING.test(question.text)) {
      return { ok: false, reason: "Rewrite leading questions so they ask about past behavior." };
    }
  }
  const texts = new Set(value.questions.map((question) => question.text.toLowerCase()));
  if (texts.size !== value.questions.length) return { ok: false, reason: "Questions must not repeat." };
  for (const key of keys) {
    if (!value.questions.some((question) => question.objectiveKey === key)) {
      return { ok: false, reason: "Every objective needs at least one question." };
    }
  }
  if (value.assumptions.some((assumption) => !keys.has(assumption.objectiveKey) || assumption.text.length < 8)) {
    return { ok: false, reason: "Each assumption needs text and a matching objective key." };
  }
  if (!Number.isFinite(value.estimatedMinutes) || value.estimatedMinutes < 8 || value.estimatedMinutes > 40) {
    return { ok: false, reason: "estimatedMinutes must be between 8 and 40." };
  }
  if (value.title.length < 3 || value.summary.length < 20 || value.problem.text.length < 8) {
    return { ok: false, reason: "The summary, title, or problem statement is incomplete." };
  }
  return { ok: true, value };
}

export function assessGuided(
  raw: unknown,
): { ok: true; value: GuidedInterview } | { ok: false; reason: string } {
  const parsed = guidedInterviewSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, reason: "The interview did not match the 10-question schema." };
  const value = normalizeGuided(parsed.data);
  if (value.kind !== "strategy") {
    return { ok: false, reason: "Return a strategy with exactly 10 questions. Do not ask clarification questions." };
  }
  if (PUBLIC_PITCH.test(value.title) || PUBLIC_PITCH.test(value.summary)) {
    return { ok: false, reason: "Rewrite the public title and description so they do not pitch a product." };
  }
  if (value.summary.length < 40) {
    return { ok: false, reason: "The public description needs a neutral sentence about the interview topic." };
  }
  if (value.questions.length !== 10) return { ok: false, reason: "Use exactly 10 questions." };
  if (value.objectives.length < 1 || value.objectives.length > 6) {
    return { ok: false, reason: "Use 1 to 6 research objectives." };
  }
  const keys = new Set(value.objectives.map((objective) => objective.key));
  if (keys.size !== value.objectives.length) return { ok: false, reason: "Objective keys must be unique." };
  for (const question of value.questions) {
    if (question.text.length < 12) return { ok: false, reason: "A question is too short." };
    if (question.rationale.length < 12) return { ok: false, reason: "Each question needs a short reason it matters." };
    if (!keys.has(question.objectiveKey)) {
      return { ok: false, reason: "Every question must use an objective key from the objective list." };
    }
    if (LEADING.test(question.text)) {
      return { ok: false, reason: "Rewrite leading questions so they ask about past behavior." };
    }
    if (question.suggestions.length < 4 || question.suggestions.length > 8) {
      return { ok: false, reason: "Each question needs 4 to 8 suggested answers." };
    }
    if (question.suggestions.some((suggestion) => suggestion.length < 2)) {
      return { ok: false, reason: "Suggested answers are too short." };
    }
  }
  const texts = new Set(value.questions.map((question) => question.text.toLowerCase()));
  if (texts.size !== value.questions.length) return { ok: false, reason: "Questions must not repeat." };
  for (const key of keys) {
    if (!value.questions.some((question) => question.objectiveKey === key)) {
      return { ok: false, reason: "Every objective needs at least one question." };
    }
  }
  if (!Number.isFinite(value.estimatedMinutes) || value.estimatedMinutes < 8 || value.estimatedMinutes > 40) {
    return { ok: false, reason: "estimatedMinutes must be between 8 and 40." };
  }
  return { ok: true, value };
}

function normalizeGuided(value: GuidedInterview): GuidedInterview {
  const normalized = normalizeDecision(value);
  return {
    ...normalized,
    questions: value.questions.map((question) => ({
      text: cleanText(question.text, 500),
      rationale: cleanText(question.rationale, 400),
      objectiveKey: question.objectiveKey.trim(),
      allowMultiple: question.allowMultiple,
      suggestions: question.suggestions.map((suggestion) => cleanText(suggestion, 160)).filter(Boolean).slice(0, 8),
    })),
  };
}

export function assessQuestionSet(
  raw: unknown,
  objectiveKeys: string[],
  duration: number | null,
): { ok: true; value: QuestionSet } | { ok: false; reason: string } {
  const parsed = questionSetSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, reason: "The question set did not match the schema." };
  const keys = new Set(objectiveKeys);
  const bounds = questionBounds(duration);
  const questions = parsed.data.questions.map((question) => ({
    ...question,
    text: cleanText(question.text, 500),
    rationale: cleanText(question.rationale, 500),
    objectiveKey: question.objectiveKey.trim(),
  }));
  if (questions.length < bounds.min || questions.length > bounds.max) {
    return { ok: false, reason: `Use ${bounds.min} to ${bounds.max} questions for this duration preference.` };
  }
  if (questions.some((question) => question.text.length < 12 || !keys.has(question.objectiveKey))) {
    return { ok: false, reason: "Each question needs text and an existing objective key." };
  }
  if (questions.some((question) => LEADING.test(question.text))) {
    return { ok: false, reason: "Rewrite leading questions so they ask about past behavior." };
  }
  for (const key of keys) {
    if (!questions.some((question) => question.objectiveKey === key)) {
      return { ok: false, reason: "Every current objective needs at least one question." };
    }
  }
  return { ok: true, value: { ...parsed.data, questions, fitNote: cleanText(parsed.data.fitNote, 400) } };
}

export function assessObjectiveSet(
  raw: unknown,
  questionCount: number,
): { ok: true; value: ObjectiveSet } | { ok: false; reason: string } {
  const parsed = objectiveSetSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, reason: "The objectives did not match the schema." };
  const objectives = parsed.data.objectives.map((objective) => ({
    key: objective.key.trim(),
    text: cleanText(objective.text, 400),
  }));
  if (objectives.length < 1 || objectives.length > 6) return { ok: false, reason: "Use 1 to 6 research objectives." };
  const keys = new Set(objectives.map((objective) => objective.key));
  if (keys.size !== objectives.length || objectives.some((objective) => objective.text.length < 8)) {
    return { ok: false, reason: "Objectives need unique keys and specific text." };
  }
  const assumptions = parsed.data.assumptions.map((assumption) => ({
    ...assumption,
    text: cleanText(assumption.text, 400),
    objectiveKey: assumption.objectiveKey.trim(),
  }));
  if (
    assumptions.length < 1 ||
    assumptions.some((assumption) => assumption.text.length < 8 || !keys.has(assumption.objectiveKey))
  ) {
    return { ok: false, reason: "Each assumption needs text and a matching objective key." };
  }
  const questionObjectiveKeys = parsed.data.questionObjectiveKeys.map((key) => key.trim());
  if (questionObjectiveKeys.length !== questionCount || questionObjectiveKeys.some((key) => !keys.has(key))) {
    return { ok: false, reason: "Link every existing question to one of the new objective keys." };
  }
  return { ok: true, value: { objectives, assumptions, questionObjectiveKeys } };
}

export function assessSingleQuestion(
  raw: unknown,
): { ok: true; value: SingleQuestion } | { ok: false; reason: string } {
  const parsed = singleQuestionSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, reason: "The question did not match the schema." };
  const text = cleanText(parsed.data.text, 500);
  const rationale = cleanText(parsed.data.rationale, 500);
  if (text.length < 12 || rationale.length < 8) return { ok: false, reason: "The question and rationale are too short." };
  if (LEADING.test(text)) return { ok: false, reason: "Rewrite the leading question so it asks about past behavior." };
  return { ok: true, value: { text, rationale } };
}

function normalizeDecision(value: StrategistDecision): StrategistDecision {
  return {
    ...value,
    clarificationReason: cleanText(value.clarificationReason, 400),
    clarificationQuestions: value.clarificationQuestions
      .map((question) => cleanText(question, 280))
      .filter(Boolean)
      .slice(0, 3),
    title: cleanText(value.title, 140),
    summary: cleanText(value.summary, 900),
    audience: cleanText(value.audience, 240),
    problem: { ...value.problem, text: cleanText(value.problem.text, 500) },
    solution: { ...value.solution, text: cleanText(value.solution.text, 500) },
    customers: { ...value.customers, text: cleanText(value.customers.text, 500) },
    pains: value.pains.slice(0, 6).map((item) => ({ ...item, text: cleanText(item.text, 300) })).filter((item) => item.text),
    alternatives: value.alternatives
      .slice(0, 6)
      .map((item) => ({ ...item, text: cleanText(item.text, 300) }))
      .filter((item) => item.text),
    uncertainties: value.uncertainties
      .slice(0, 6)
      .map((item) => ({ ...item, text: cleanText(item.text, 300) }))
      .filter((item) => item.text),
    assumptions: value.assumptions
      .slice(0, 8)
      .map((item) => ({ ...item, text: cleanText(item.text, 400), objectiveKey: item.objectiveKey.trim() })),
    objectives: value.objectives
      .slice(0, 6)
      .map((item) => ({ key: item.key.trim(), text: cleanText(item.text, 400) })),
    questions: value.questions.map((item) => ({
      text: cleanText(item.text, 500),
      rationale: cleanText(item.rationale, 500),
      objectiveKey: item.objectiveKey.trim(),
    })),
    fitNote: cleanText(value.fitNote, 400),
    estimatedMinutes: Math.round(value.estimatedMinutes),
  };
}
