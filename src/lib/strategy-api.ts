import type { StrategyRequest } from "@/lib/ai/contract";
import type { StrategyActionResult } from "@/lib/ai/demo-runner";

export async function postStrategy(body: StrategyRequest): Promise<StrategyActionResult> {
  let response: Response;
  try {
    response = await fetch("/api/strategy", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(120_000),
    });
  } catch {
    throw new Error("The request did not finish. Nothing was saved.");
  }
  const payload = (await response.json().catch(() => null)) as
    | (StrategyActionResult & { ok: true })
    | { ok: false; message?: string }
    | null;
  if (!payload || payload.ok !== true) {
    throw new Error(payload && "message" in payload && payload.message ? payload.message : "The research strategist did not respond. Nothing was saved.");
  }
  return payload;
}

export async function strategyStatus(): Promise<{ configured: boolean; model: string }> {
  const response = await fetch("/api/strategy", { cache: "no-store" });
  const payload = (await response.json()) as { configured?: boolean; model?: string };
  return { configured: Boolean(payload.configured), model: payload.model ?? "" };
}
