import { zodTextFormat } from "openai/helpers/zod";

import { assessDecision, assessGuided, assessSingleQuestion } from "@/lib/ai/assess";
import { questionBounds } from "@/lib/ai/bounds";
import { liveKeyReady } from "@/lib/ai/config";
import { claimRequest, resetGuards } from "@/lib/ai/guard";
import { STRATEGIST_INSTRUCTIONS } from "@/lib/ai/instructions";
import { strategistDecisionSchema } from "@/lib/ai/schemas";
import { createLiveSession, resolveFollowUp, sendAnswer } from "@/lib/interview";
import { buildStrategy, EXAMPLE_PROMPTS } from "@/lib/scenarios";
import { buildSampleInterview, SIMULATED_NOTICE } from "@/lib/sample-interview";
import { runDemoAction } from "@/lib/ai/demo-runner";
import type { GuideQuestion } from "@/lib/types";

function decision(overrides: Record<string, unknown> = {}) {
  return {
    kind: "strategy",
    clarificationReason: "",
    clarificationQuestions: [],
    title: "Campus parking",
    summary: "Students may already have a way to find a spot, and that routine is untested against a new app.",
    audience: "Students who drive to campus",
    audienceSource: "founder",
    problem: { text: "The founder says students circle campus looking for parking.", source: "founder" },
    solution: { text: "An app that shows open campus spots.", source: "founder" },
    customers: { text: "Students who drive.", source: "founder" },
    pains: [{ text: "Circling before class", source: "inferred" }],
    alternatives: [{ text: "Arrive earlier", source: "inferred" }],
    uncertainties: [{ text: "Whether parking is the real delay", source: "inferred" }],
    assumptions: [
      {
        text: "Students regularly lose time looking for a campus parking spot.",
        source: "founder",
        objectiveKey: "recent",
      },
    ],
    objectives: [{ key: "recent", text: "Learn what drivers did the last time they parked on campus." }],
    questions: [
      {
        text: "Walk me through the last time you parked for class. What did you do?",
        rationale: "Starts from a recent trip instead of asking if they would download an app.",
        objectiveKey: "recent",
      },
      {
        text: "What else have you tried when a spot was hard to find?",
        rationale: "Looks for the current alternative.",
        objectiveKey: "recent",
      },
      {
        text: "The last time parking cost you something, what was it?",
        rationale: "Asks about a real cost without assuming they will pay for an app.",
        objectiveKey: "recent",
      },
    ],
    estimatedMinutes: 15,
    fitNote: "",
    ...overrides,
  };
}

export function runLocalChecks(): string[] {
  const failures: string[] = [];
  const check = (name: string, ok: boolean) => {
    if (!ok) failures.push(name);
  };

  check("bounds-10", questionBounds(10).max === 3 && questionBounds(10).min === 3);
  check("bounds-30", questionBounds(30).max === 7 && questionBounds(30).min === 5);
  check("bounds-open", questionBounds(null).min === 3 && questionBounds(null).max === 7);
  check("bounds-differ", questionBounds(10).max !== questionBounds(null).max);

  const valid = assessDecision(decision(), { duration: null, forceStrategy: false, previousQuestions: [] });
  check("valid-strategy", valid.ok && valid.ok && valid.value.questions.length === 3);

  const leading = assessDecision(
    decision({
      questions: [
        {
          text: "Would you buy this app if it launched next month?",
          rationale: "Bad question.",
          objectiveKey: "recent",
        },
        ...decision().questions.slice(1),
      ],
    }),
    { duration: null, forceStrategy: false, previousQuestions: [] },
  );
  check("rejects-leading", !leading.ok);

  const base = decision();
  const tooMany = assessDecision(
    {
      ...base,
      questions: [
        ...base.questions,
        {
          text: "Who else was with you the last time you parked?",
          rationale: "Checks whether the routine involves other people.",
          objectiveKey: "recent",
        },
      ],
    },
    { duration: 10, forceStrategy: false, previousQuestions: [] },
  );
  check("rejects-count", !tooMany.ok);

  const guidedQuestions = Array.from({ length: 10 }, (_, index) => ({
    text: `What did you do the last time this came up, example ${index + 1}?`,
    rationale: "It asks for a recent choice instead of a product opinion.",
    objectiveKey: "recent",
    allowMultiple: index === 1,
    suggestions: ["The usual way", "A different way", "I avoided it", "Not sure"],
  }));
  const guided = assessGuided({ ...decision(), questions: guidedQuestions, summary: "A short conversation about what you did the last time this came up." });
  check("guided-10", guided.ok && guided.value.questions.length === 10 && guided.value.questions[1]?.allowMultiple === true);
  const shortGuided = assessGuided({ ...decision(), questions: guidedQuestions.slice(0, 9), summary: "A short conversation about what you did the last time this came up." });
  check("guided-rejects-9", !shortGuided.ok);
  const pitched = assessGuided({
    ...decision(),
    title: "Would you buy our product",
    questions: guidedQuestions,
    summary: "A short conversation about what you did the last time this came up.",
  });
  check("guided-rejects-pitch", !pitched.ok);

  const forced = assessDecision(
    { ...decision(), kind: "clarification", clarificationReason: "Need a customer.", clarificationQuestions: ["Who parks on campus today?"] },
    { duration: null, forceStrategy: true, previousQuestions: [] },
  );
  check("forced-strategy", !forced.ok);

  const broken = assessSingleQuestion({ text: "Hi", rationale: "x" });
  check("rejects-short-question", !broken.ok);

  resetGuards();
  check("dedupe-first", claimRequest("local", "11111111-1111-4111-8111-111111111111", "live") === "ok");
  check("dedupe-second", claimRequest("local", "11111111-1111-4111-8111-111111111111", "live") === "duplicate");
  resetGuards();
  let limited = false;
  for (let index = 0; index < 13; index += 1) {
    const result = claimRequest("local", `22222222-2222-4222-8222-2222222222${String(index).padStart(2, "0")}`, "live");
    if (result === "rate_limited") limited = true;
  }
  check("rate-limit", limited);

  const night = buildStrategy({
    prompt: EXAMPLE_PROMPTS.nightshift,
    audience: "",
    preferences: "",
    durationMinutes: null,
    clarificationAnswers: [],
  });
  const locker = buildStrategy({
    prompt: EXAMPLE_PROMPTS.locker,
    audience: "",
    preferences: "",
    durationMinutes: null,
    clarificationAnswers: [],
  });
  const short = buildStrategy({
    prompt: EXAMPLE_PROMPTS.nightshift,
    audience: "",
    preferences: "",
    durationMinutes: 10,
    clarificationAnswers: [],
  });
  check("demo-night-7", night.questions.length === 7 && night.simulated && night.model === null);
  check("demo-locker-4", locker.questions.length === 4);
  check("demo-different", night.questions.length !== locker.questions.length);
  check("demo-10-min", short.questions.length === 3);
  const sample = buildSampleInterview(
    "A campus coffee cart for students who study late. I want to learn whether they already buy food after the library closes.",
  );
  const sampleRun = runDemoAction({
    clientRequestId: "44444444-4444-4444-8444-444444444444",
    mode: "demo",
    action: "generate",
    prompt: "A campus coffee cart for students who study late.",
    audience: "",
    preferences: "",
    additionalContext: "",
    durationMinutes: null,
    questionCount: 10,
    clarificationAnswers: [],
    clarificationRound: 0,
    proceedAnyway: false,
    questionId: null,
    snapshot: null,
  });
  check(
    "sample-10",
    sample.questions.length === 10 &&
      sample.simulated &&
      sample.model === null &&
      sample.fitNote === SIMULATED_NOTICE &&
      sample.summary.includes("campus coffee cart") &&
      sample.questions.every((item) => item.suggestions.length >= 4) &&
      sample.questions.some((item) => item.allowMultiple) &&
      sample.questions.some((item) => item.text.includes("campus coffee cart")) &&
      sample.audience === "students who study late" &&
      sampleRun.result === "strategy" &&
      sampleRun.strategy.questions.length === 10,
  );
  check("objectives-differ", night.objectives.map((item) => item.key).join() !== locker.objectives.map((item) => item.key).join());

  const format = zodTextFormat(strategistDecisionSchema, "validation_strategy");
  const schema = format.schema as { type?: string; required?: string[] };
  check("schema-object", schema.type === "object");
  check("schema-required", Array.isArray(schema.required) && schema.required.includes("kind") && schema.required.includes("questions"));
  const multiQuestion: GuideQuestion = {
    id: "q1",
    text: "Which of these have you used?",
    rationale: "Allows more than one current tool.",
    objectiveKey: "tools",
    followUp: "",
    clarification: "Name whatever you actually use.",
    allowMultiple: true,
    suggestions: [
      { text: "A paper list", stance: "neutral" },
      { text: "A software tool", stance: "neutral", followUp: "What do you use that tool for?" },
    ],
    samples: [],
  };
  const nextQuestion: GuideQuestion = { ...multiQuestion, id: "q2", text: "What happened next?" };
  check("no-default-follow-up", resolveFollowUp(multiQuestion, "A paper list") === null);
  check(
    "suggestion-follow-up",
    resolveFollowUp(multiQuestion, "A software tool") === "What do you use that tool for?",
  );
  const started = createLiveSession("campaign", [multiQuestion, nextQuestion]);
  const skippedFollowUp = sendAnswer(started, "A paper list");
  check("skip-empty-follow-up", skippedFollowUp.phase === "asking" && skippedFollowUp.questionIndex === 1);
  const withFollowUp = sendAnswer(started, "A software tool");
  check("keeps-conditional-follow-up", withFollowUp.phase === "followup" && withFollowUp.messages.at(-1)?.text === "What do you use that tool for?");

  check("instructions-untrusted", STRATEGIST_INSTRUCTIONS.includes("untrusted"));
  check("instructions-no-key-value", !/sk-[a-zA-Z0-9]{10,}/.test(STRATEGIST_INSTRUCTIONS));

  const savedKey = process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_API_KEY;
  check("missing-key", liveKeyReady() === false);
  if (savedKey === undefined) delete process.env.OPENAI_API_KEY;
  else process.env.OPENAI_API_KEY = savedKey;

  return failures;
}
