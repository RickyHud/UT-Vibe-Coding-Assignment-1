import { uid } from "@/lib/ids";
import type { GuideQuestion } from "@/lib/types";

/** Neutral interview lines for the still-scripted participant interview. Not model output. */
export function withScriptedInterview(question: {
  text: string;
  rationale: string;
  objectiveKey: string;
  id?: string;
}): GuideQuestion {
  return {
    id: question.id ?? uid(),
    text: question.text,
    rationale: question.rationale,
    objectiveKey: question.objectiveKey,
    followUp: 'When you said "{answer}", what happened next in that specific situation?',
    clarification:
      "A recent example is enough. If it has not come up, say so. This line is scripted, not a live interviewer.",
    suggestions: [
      { text: "The last time it happened, I handled it the way I usually do.", stance: "neutral" },
      { text: "I am not sure, and I do not have a clear recent example.", stance: "neutral" },
      { text: "I would rather describe it in my own words.", stance: "neutral" },
    ],
    samples: [],
  };
}
