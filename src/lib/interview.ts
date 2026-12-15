import { uid } from "@/lib/ids";
import type {
  AnswerRecord,
  ChatMessage,
  GuideQuestion,
  InterviewSession,
  Stance,
} from "@/lib/types";

const INTRO =
  "Thanks for making time. I am a scripted demonstration interviewer, not a live AI model. I will ask about what you have actually done. There are no right answers, and you can skip a question or stop whenever you want.";

const CLOSING =
  "That is the end of this scripted demonstration. Your answers are stored in this browser for the founder results page. This interview did not use a live model, and it does not validate a business idea.";

const EARLY =
  "You stopped the demonstration. Partial answers are saved in this browser. This was a scripted interview, not a live model, and stopping does not validate or reject the idea.";

function note(text: string): ChatMessage {
  return { id: uid(), role: "note", text };
}

function interviewer(text: string): ChatMessage {
  return { id: uid(), role: "interviewer", text };
}

function participant(text: string): ChatMessage {
  return { id: uid(), role: "participant", text };
}

function linesOf(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

export function stanceForText(question: GuideQuestion, text: string): Stance {
  const lines = linesOf(text);
  const stances = lines
    .map((line) => {
      const match = question.suggestions.find((suggestion) => suggestion.text === line);
      if (match) return match.stance;
      const expanded = question.suggestions.find(
        (suggestion) => line.includes(suggestion.text) && line.length > suggestion.text.length,
      );
      return expanded?.stance;
    })
    .filter((stance): stance is Stance => Boolean(stance));
  if (stances.length === 0) return text.trim().length >= 40 ? "mixed" : "neutral";
  return new Set(stances).size === 1 ? stances[0] : "mixed";
}

function snippet(text: string): string {
  const cleaned = text.replace(/[.?!]+$/g, "").replace(/\s+/g, " ").trim();
  return cleaned.length > 80 ? `${cleaned.slice(0, 77)}…` : cleaned;
}

/** A blank question follow-up means move on. A selected suggestion can supply its own follow-up. */
export function resolveFollowUp(question: GuideQuestion, text: string): string | null {
  const lines = linesOf(text);
  const matched = question.suggestions.find(
    (suggestion) =>
      suggestion.followUp &&
      lines.some((line) => line === suggestion.text || line.startsWith(`${suggestion.text} `)),
  );
  const template = matched?.followUp ?? question.followUp;
  if (!template.trim()) return null;
  return template.replaceAll("{answer}", snippet(text));
}

export function createLiveSession(
  campaignId: string,
  guide: GuideQuestion[],
): InterviewSession {
  const first = guide[0];
  const messages = [interviewer(INTRO)];
  if (first) messages.push(interviewer(first.text));
  const now = new Date().toISOString();
  return {
    id: uid(),
    campaignId,
    fictional: false,
    participantLabel: "Browser demonstration participant",
    status: guide.length ? "in_progress" : "completed",
    phase: guide.length ? "asking" : "completed",
    questionIndex: 0,
    guide,
    messages,
    answers: [],
    startedAt: now,
    completedAt: guide.length ? null : now,
  };
}

function current(session: InterviewSession): GuideQuestion | undefined {
  return session.guide[session.questionIndex];
}

function goNext(session: InterviewSession, messages: ChatMessage[], answers: AnswerRecord[]): InterviewSession {
  const nextIndex = session.questionIndex + 1;
  const next = session.guide[nextIndex];
  if (!next) {
    return {
      ...session,
      messages: [...messages, interviewer(CLOSING)],
      answers,
      status: "completed",
      phase: "completed",
      completedAt: new Date().toISOString(),
    };
  }
  return {
    ...session,
    messages: [...messages, interviewer(next.text)],
    answers,
    questionIndex: nextIndex,
    phase: "asking",
  };
}

export function sendAnswer(session: InterviewSession, text: string): InterviewSession {
  const question = current(session);
  const trimmed = text.trim();
  if (!question || !trimmed || session.status !== "in_progress") return session;
  const messages = [...session.messages, participant(trimmed)];
  if (session.phase === "asking") {
    const stance = stanceForText(question, trimmed);
    const followUp = resolveFollowUp(question, trimmed);
    const answers: AnswerRecord[] = [
      ...session.answers,
      {
        questionId: question.id,
        questionText: question.text,
        objectiveKey: question.objectiveKey,
        text: trimmed,
        followUpText: null,
        stance,
        skipped: false,
      },
    ];
    if (!followUp) return goNext(session, messages, answers);
    return {
      ...session,
      messages: [...messages, interviewer(followUp)],
      answers,
      phase: "followup",
    };
  }
  const answers = session.answers.map((answer, index) =>
    index === session.answers.length - 1 ? { ...answer, followUpText: trimmed } : answer,
  );
  return goNext(session, messages, answers);
}

export function askClarification(session: InterviewSession): InterviewSession {
  const question = current(session);
  if (!question || session.status !== "in_progress") return session;
  return {
    ...session,
    messages: [
      ...session.messages,
      participant("Could you say more about what you are asking?"),
      interviewer(question.clarification),
    ],
  };
}

export function skipQuestion(session: InterviewSession): InterviewSession {
  const question = current(session);
  if (!question || session.status !== "in_progress") return session;
  if (session.phase === "followup") {
    return goNext(session, [...session.messages, note("Follow-up skipped.")], session.answers);
  }
  const answers: AnswerRecord[] = [
    ...session.answers,
    {
      questionId: question.id,
      questionText: question.text,
      objectiveKey: question.objectiveKey,
      text: "",
      followUpText: null,
      stance: "neutral",
      skipped: true,
    },
  ];
  return goNext(session, [...session.messages, note("Question skipped.")], answers);
}

export function endInterview(session: InterviewSession): InterviewSession {
  if (session.status !== "in_progress") return session;
  return {
    ...session,
    status: "ended_early",
    phase: "ended_early",
    completedAt: new Date().toISOString(),
    messages: [...session.messages, interviewer(EARLY)],
  };
}

export function progressLabel(session: InterviewSession): string {
  const total = session.guide.length;
  if (!total) return "No questions";
  if (session.phase === "completed") return "Complete";
  if (session.phase === "ended_early") return "Ended early";
  const number = Math.min(session.questionIndex + 1, total);
  const suffix = session.phase === "followup" ? " · Follow-up" : "";
  return `Question ${number} of ${total}${suffix}`;
}
