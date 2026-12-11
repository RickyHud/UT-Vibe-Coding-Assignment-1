import { uid } from "@/lib/ids";
import type {
  AnswerRecord,
  Campaign,
  EvidenceClass,
  InterviewSession,
  Stance,
} from "@/lib/types";

export type Quote = {
  text: string;
  participantLabel: string;
  fictional: boolean;
  questionText: string;
};

export type AssumptionInsight = {
  assumptionId: string;
  text: string;
  source: "founder" | "inferred";
  objectiveText: string;
  classification: EvidenceClass;
  quotes: Quote[];
};

function rollup(stances: Stance[]): EvidenceClass {
  const meaningful = stances.filter((stance) => stance !== "neutral");
  if (meaningful.length === 0) return "insufficient";
  const support = meaningful.includes("support");
  const contradict = meaningful.includes("contradict");
  const mixed = meaningful.includes("mixed");
  if (support && !contradict && !mixed) return "supports";
  if (contradict && !support && !mixed) return "contradicts";
  if (mixed && !support && !contradict) return "mixed";
  return "mixed";
}

function quotesFor(answer: AnswerRecord, session: InterviewSession): Quote[] {
  const quotes: Quote[] = [];
  if (!answer.skipped && answer.text) {
    quotes.push({
      text: answer.text,
      participantLabel: session.participantLabel,
      fictional: session.fictional,
      questionText: answer.questionText,
    });
  }
  if (answer.followUpText) {
    quotes.push({
      text: answer.followUpText,
      participantLabel: session.participantLabel,
      fictional: session.fictional,
      questionText: `Follow-up: ${answer.questionText}`,
    });
  }
  return quotes;
}

export function buildInsights(campaign: Campaign, sessions: InterviewSession[]): AssumptionInsight[] {
  const strategy = campaign.strategy;
  if (!strategy) return [];
  const related = sessions.filter((session) => session.campaignId === campaign.id);
  return strategy.assumptions.map((assumption) => {
    const objective = strategy.objectives.find((item) => item.key === assumption.objectiveKey);
    const matching = related.flatMap((session) =>
      session.answers
        .filter((answer) => answer.objectiveKey === assumption.objectiveKey)
        .flatMap((answer) => quotesFor(answer, session).map((quote) => ({ answer, quote }))),
    );
    const stances = related
      .flatMap((session) => session.answers)
      .filter((answer) => answer.objectiveKey === assumption.objectiveKey && !answer.skipped && answer.text)
      .map((answer) => answer.stance);
    return {
      assumptionId: assumption.id,
      text: assumption.text,
      source: assumption.source,
      objectiveText: objective?.text ?? "No linked objective",
      classification: rollup(stances),
      quotes: matching.map((item) => item.quote),
    };
  });
}

export function buildFictionalSessions(campaign: Campaign): InterviewSession[] {
  const guide = campaign.publishedGuide ?? campaign.strategy?.questions ?? [];
  const labels = new Map<string, AnswerRecord[]>();
  for (const question of guide) {
    for (const sample of question.samples) {
      const bucket = labels.get(sample.participantLabel) ?? [];
      bucket.push({
        questionId: question.id,
        questionText: question.text,
        objectiveKey: question.objectiveKey,
        text: sample.text,
        followUpText: null,
        stance: sample.stance,
        skipped: false,
      });
      labels.set(sample.participantLabel, bucket);
    }
  }
  const now = new Date().toISOString();
  return [...labels.entries()].map(([participantLabel, answers]) => ({
    id: uid(),
    campaignId: campaign.id,
    fictional: true,
    participantLabel,
    status: "completed" as const,
    phase: "completed" as const,
    questionIndex: Math.max(guide.length - 1, 0),
    guide,
    messages: answers.flatMap((answer) => [
      { id: uid(), role: "interviewer" as const, text: answer.questionText },
      { id: uid(), role: "participant" as const, text: answer.text },
    ]),
    answers,
    startedAt: now,
    completedAt: now,
  }));
}

export const EVIDENCE_LABEL: Record<EvidenceClass, string> = {
  supports: "Supports the assumption",
  contradicts: "Contradicts the assumption",
  mixed: "Mixed evidence",
  insufficient: "Insufficient information",
};
