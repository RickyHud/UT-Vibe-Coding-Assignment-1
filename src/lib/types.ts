export type Source = "founder" | "inferred";

export type Stance = "support" | "contradict" | "mixed" | "neutral";

export type EvidenceClass =
  | "supports"
  | "contradicts"
  | "mixed"
  | "insufficient";

export type ScenarioId = "nightshift" | "locker" | "focus" | "custom";

export type QuestionBank = "primary" | "alternate";

export type LabeledText = {
  id: string;
  text: string;
  source: Source;
};

export type Assumption = {
  id: string;
  text: string;
  source: Source;
  objectiveKey: string;
};

export type Objective = {
  id: string;
  key: string;
  text: string;
};

export type Suggestion = {
  text: string;
  stance: Stance;
  /** Used instead of the question follow-up when the participant selects this reply. */
  followUp?: string;
};

export type SampleAnswer = {
  participantLabel: string;
  text: string;
  stance: Stance;
};

export type GuideQuestion = {
  id: string;
  text: string;
  rationale: string;
  objectiveKey: string;
  /** Empty means this question has no automatic follow-up. */
  followUp: string;
  clarification: string;
  /** When true, suggestion buttons toggle and can be combined. Other campaigns stay single-select. */
  allowMultiple?: boolean;
  suggestions: Suggestion[];
  samples: SampleAnswer[];
};

export type Strategy = {
  scenarioId: ScenarioId;
  scenarioLabel: string;
  questionBank: QuestionBank;
  title: string;
  summary: string;
  audience: string;
  audienceSource: Source;
  problem: LabeledText;
  solution: LabeledText;
  customers: LabeledText;
  pains: LabeledText[];
  alternatives: LabeledText[];
  uncertainties: LabeledText[];
  assumptions: Assumption[];
  objectives: Objective[];
  questions: GuideQuestion[];
  estimatedMinutes: number;
  fitNote: string | null;
  /** True when a scripted demonstration produced this strategy. Live model output is false. */
  simulated: boolean;
  /** Model id used for a live strategy. Scripted strategies leave this empty. */
  model: string | null;
};

export type ClarificationAnswer = {
  question: string;
  answer: string;
};

export type Campaign = {
  id: string;
  createdAt: string;
  updatedAt: string;
  status: "draft" | "published";
  prompt: string;
  audience: string;
  preferences: string;
  additionalContext: string;
  durationMinutes: number | null;
  /** Live calls the research strategist. Demo uses the scripted Phase 2 generator. */
  generationMode: "live" | "demo";
  clarificationRound: number;
  pendingQuestions: string[];
  clarificationAnswers: ClarificationAnswer[];
  pendingClarification: boolean;
  strategy: Strategy | null;
  publishedGuide: GuideQuestion[] | null;
  publishedAt: string | null;
};

export type AnswerRecord = {
  questionId: string;
  questionText: string;
  objectiveKey: string;
  text: string;
  followUpText: string | null;
  stance: Stance;
  skipped: boolean;
};

export type ChatMessage = {
  id: string;
  role: "interviewer" | "participant" | "note";
  text: string;
};

export type InterviewSession = {
  id: string;
  campaignId: string;
  fictional: boolean;
  participantLabel: string;
  status: "in_progress" | "completed" | "ended_early";
  phase: "asking" | "followup" | "completed" | "ended_early";
  questionIndex: number;
  guide: GuideQuestion[];
  messages: ChatMessage[];
  answers: AnswerRecord[];
  startedAt: string;
  completedAt: string | null;
};

export type DemoStore = {
  campaigns: Campaign[];
  sessions: InterviewSession[];
};
