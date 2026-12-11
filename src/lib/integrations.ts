/**
 * Phase 2 leaves these integrations unconnected on purpose.
 * Later phases may call them from server code only.
 * Do not put API keys in client components or in the repository.
 */
export const plannedIntegrations = {
  openai: {
    status: "not_connected" as const,
    serverEnv: "OPENAI_API_KEY",
    note: "Future research, interview, and analysis calls belong on the server. Phase 2 uses a scripted engine and does not import an OpenAI SDK.",
  },
  supabase: {
    status: "not_connected" as const,
    serverEnv: ["SUPABASE_URL", "SUPABASE_ANON_KEY"],
    note: "Future campaign storage and authentication can use Supabase. Phase 2 keeps demonstration data in the browser only.",
  },
};
