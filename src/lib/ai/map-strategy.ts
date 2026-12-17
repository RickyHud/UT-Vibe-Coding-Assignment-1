import { uid } from "@/lib/ids";
import type { Assumption, LabeledText, Objective, Source, Strategy } from "@/lib/types";
import type { StrategistDecision } from "@/lib/ai/schemas";
import { withScriptedInterview } from "@/lib/ai/scaffold";
import type { GuideQuestion } from "@/lib/types";

type MappedQuestion = {
  text: string;
  rationale: string;
  objectiveKey: string;
  allowMultiple?: boolean;
  suggestions?: string[];
};

function slug(value: string, index: number): string {
  const cleaned = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  return cleaned.length >= 2 ? cleaned : `objective-${index + 1}`;
}

function uniqueKeys(keys: string[]): string[] {
  const used = new Map<string, number>();
  return keys.map((key, index) => {
    const base = slug(key, index);
    const count = used.get(base) ?? 0;
    used.set(base, count + 1);
    return count === 0 ? base : `${base}-${count + 1}`.slice(0, 40);
  });
}

function guideQuestion(question: MappedQuestion, objectiveKey: string): GuideQuestion {
  const choices = (question.suggestions ?? []).map((text) => text.trim()).filter(Boolean);
  if (choices.length === 0) {
    return withScriptedInterview({ text: question.text, rationale: question.rationale, objectiveKey });
  }
  return {
    id: uid(),
    text: question.text,
    rationale: question.rationale,
    objectiveKey,
    allowMultiple: question.allowMultiple === true,
    followUp: "",
    clarification: "A recent example is enough. Not sure is a complete answer.",
    suggestions: choices.map((text) => ({ text, stance: "neutral" })),
    samples: [],
  };
}

function labeled(text: string, source: Source): LabeledText {
  return { id: uid(), text, source };
}

export function decisionToStrategy(
  decision: Omit<StrategistDecision, "questions"> & { questions: MappedQuestion[] },
  options: { model: string; duration: number | null },
): Strategy {
  const slugs = uniqueKeys(decision.objectives.map((objective) => objective.key));
  const keyMap = new Map(decision.objectives.map((objective, index) => [objective.key, slugs[index] ?? slug("objective", index)]));
  const objectives: Objective[] = decision.objectives.map((objective, index) => ({
    id: uid(),
    key: slugs[index] ?? slug(objective.key, index),
    text: objective.text,
  }));
  const assumptions: Assumption[] = decision.assumptions.map((assumption) => ({
    id: uid(),
    text: assumption.text,
    source: assumption.source,
    objectiveKey: keyMap.get(assumption.objectiveKey) ?? objectives[0]?.key ?? "objective-1",
  }));
  let minutes = decision.estimatedMinutes;
  const notes = [decision.fitNote];
  if (options.duration != null && minutes > options.duration) {
    minutes = options.duration;
    notes.push(`Estimated time was kept within the ${options.duration}-minute preference.`);
  }
  const fitNote = notes.filter(Boolean).join(" ") || null;
  return {
    scenarioId: "custom",
    scenarioLabel: "Live research strategy",
    questionBank: "primary",
    title: decision.title,
    summary: decision.summary,
    audience: decision.audience || decision.customers.text || "Not specified",
    audienceSource: decision.audience ? decision.audienceSource : "inferred",
    problem: labeled(decision.problem.text, decision.problem.source),
    solution: labeled(decision.solution.text, decision.solution.source),
    customers: labeled(decision.customers.text, decision.customers.source),
    pains: decision.pains.map((item) => labeled(item.text, item.source)),
    alternatives: decision.alternatives.map((item) => labeled(item.text, item.source)),
    uncertainties: decision.uncertainties.map((item) => labeled(item.text, item.source)),
    assumptions,
    objectives,
    questions: decision.questions.map((question) =>
      guideQuestion(question, keyMap.get(question.objectiveKey) ?? objectives[0]?.key ?? "objective-1"),
    ),
    estimatedMinutes: minutes,
    fitNote,
    simulated: false,
    model: options.model,
  };
}
