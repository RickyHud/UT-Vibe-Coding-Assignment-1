/**
 * Server-only seams. Do not import the OpenAI client from a client component.
 * Supabase stays unconnected. Do not put API keys in the repository.
 */
export const plannedIntegrations = {
  openai: {
    status: "strategist_only" as const,
    serverEnv: ["OPENAI_API_KEY", "OPENAI_MODEL"],
    roles: {
      strategist: "Phase 3. Analyzes the founder's description and drafts objectives and questions.",
      interviewer: "Later phase. The participant interview is still scripted.",
      analyst: "Later phase. Evidence labels are still a fixed demonstration rule.",
    },
  },
  supabase: {
    status: "not_connected" as const,
    serverEnv: ["SUPABASE_URL", "SUPABASE_ANON_KEY"],
    note: "Campaigns and transcripts still live in this browser. Authentication and a hosted database are later phases.",
  },
};
