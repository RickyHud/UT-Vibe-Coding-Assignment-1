import { uid } from "@/lib/ids";
import type { Assumption, GuideQuestion, Objective, Strategy } from "@/lib/types";

export function moveItem<T>(items: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (target < 0 || target >= items.length) return items;
  const next = [...items];
  const [item] = next.splice(index, 1);
  next.splice(target, 0, item);
  return next;
}

export function blankQuestion(objectiveKey: string): GuideQuestion {
  return {
    id: uid(),
    text: "What did you do the last time this came up?",
    rationale: "Added during founder review. The scripted interview uses neutral suggestions for this question.",
    objectiveKey,
    followUp: "What happened after you did that?",
    clarification:
      "A recent example is enough. If it has not happened, say so.",
    suggestions: [
      { text: "I handled it the way I usually do.", stance: "neutral" },
      { text: "I am not sure.", stance: "neutral" },
      { text: "I would rather describe it in my own words.", stance: "neutral" },
    ],
    samples: [],
  };
}

export function blankObjective(): Objective {
  return {
    id: uid(),
    key: `custom-${uid().slice(0, 8)}`,
    text: "Learn one more specific behavior from a recent example.",
  };
}

export function withQuestions(strategy: Strategy, questions: GuideQuestion[]): Strategy {
  return { ...strategy, questions };
}

export function withObjectives(
  strategy: Strategy,
  objectives: Objective[],
  assumptions: Assumption[] = strategy.assumptions,
): Strategy {
  const keys = new Set(objectives.map((objective) => objective.key));
  const fallback = objectives[0]?.key ?? "";
  return {
    ...strategy,
    objectives,
    assumptions: assumptions.filter((assumption) => keys.has(assumption.objectiveKey)),
    questions: strategy.questions.map((question) =>
      keys.has(question.objectiveKey) ? question : { ...question, objectiveKey: fallback },
    ),
  };
}
