export const DEFAULT_MODEL = "gpt-6.1-terra";

const MODEL_PATTERN = /^[a-zA-Z0-9._-]{1,64}$/;

export function selectedModel(): string {
  const configured = process.env.OPENAI_MODEL?.trim();
  if (configured && MODEL_PATTERN.test(configured)) return configured;
  return DEFAULT_MODEL;
}

export function liveKeyReady(): boolean {
  const key = process.env.OPENAI_API_KEY?.trim();
  return Boolean(key && key.length >= 20);
}
