export const messages = {
  missing_key:
    "The server does not have OPENAI_API_KEY. Add it to .env.local, restart the dev server, and try again. No strategy was generated.",
  invalid_input: "The description is missing, too long, or not in the expected shape. Nothing was generated.",
  invalid_output:
    "The model returned a strategy that failed validation. Nothing was saved. A scripted strategy was not substituted. You can try again.",
  timeout: "The research strategist took too long. Nothing was saved. You can try again.",
  upstream:
    "The research strategist request failed. Nothing was saved, and a scripted strategy was not substituted.",
  rate_limited: "Too many live strategy requests from this session. Wait a few minutes and try again.",
  duplicate: "That request was already sent. Wait for it to finish before trying again.",
} as const;
