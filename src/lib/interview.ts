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

export function stanceForText(question: GuideQuestion, text: string): Stance {
  const trimmed = text.trim();
  const match = question.suggestions.find((suggestion) => suggestion.text === trimmed);
  if (match) return match.stance;
  const expanded = question.suggestions.find(
    (suggestion) => trimmed.includes(suggestion.text) && trimmed.length > suggestion.text.length,
  );
  if (expanded) return expanded.stance;
  return trimmed.length >= 40 ? "mixed" : "neutral";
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
    const cleaned = trimmed.replace(/[.?!]+$/g, "");
    const snippet = cleaned.length > 80 ? `${cleaned.slice(0, 77)}…` : cleaned;
    const followUp = question.followUp.replace("{answer}", snippet);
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
