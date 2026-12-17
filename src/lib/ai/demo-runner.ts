import { forceStrategy } from "@/lib/ai/bounds";
import type { StrategyRequest } from "@/lib/ai/contract";
import { buildSampleInterview } from "@/lib/sample-interview";
import {
  buildStrategy,
  CLARIFICATION_QUESTIONS,
  regenerateObjectives,
  regenerateOneDemoQuestion,
  regenerateQuestions,
  shouldClarify,
} from "@/lib/scenarios";
import type { Strategy } from "@/lib/types";

export type StrategyActionResult =
  | { result: "clarification"; questions: string[]; reason: string; round: number }
  | { result: "strategy"; strategy: Strategy };

const DEMO_REASON =
  "Scripted demonstration: this description is too thin for the sample scenarios. These three questions are predetermined, not a live model.";

function buildInput(request: StrategyRequest) {
  return {
    prompt: request.prompt,
    audience: request.audience,
    preferences: request.preferences,
    durationMinutes: request.durationMinutes,
    clarificationAnswers: request.clarificationAnswers,
    scenarioId: request.snapshot?.scenarioId,
    questionBank: request.snapshot?.questionBank,
  };
}

export function runDemoAction(request: StrategyRequest): StrategyActionResult {
  if (
    request.questionCount === 10 &&
    (request.action === "generate" || request.action === "regenerate-strategy" || request.action === "regenerate-questions")
  ) {
    return { result: "strategy", strategy: buildSampleInterview(request.prompt) };
  }
  const input = buildInput(request);
  const hasAnswers = request.clarificationAnswers.some((item) => item.answer.trim());
  if (
    request.action === "generate" &&
    !forceStrategy(request.clarificationRound, request.proceedAnyway) &&
    shouldClarify(request.prompt, hasAnswers)
  ) {
    return {
      result: "clarification",
      questions: [...CLARIFICATION_QUESTIONS],
      reason: DEMO_REASON,
      round: request.clarificationRound + 1,
    };
  }

  if (request.action === "generate" || request.action === "regenerate-strategy" || !request.snapshot) {
    return { result: "strategy", strategy: buildStrategy(input) };
  }

  const current = request.snapshot as Strategy;
  if (request.action === "regenerate-questions") {
    return { result: "strategy", strategy: regenerateQuestions(current, input) };
  }
  if (request.action === "regenerate-objectives") {
    return { result: "strategy", strategy: regenerateObjectives(current, input) };
  }
  if (request.action === "regenerate-question" && request.questionId) {
    return {
      result: "strategy",
      strategy: regenerateOneDemoQuestion(current, input, request.questionId),
    };
  }
  return { result: "strategy", strategy: buildStrategy(input) };
}
