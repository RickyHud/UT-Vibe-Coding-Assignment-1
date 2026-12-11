import { connection } from "next/server";

import { liveKeyReady, selectedModel } from "@/lib/ai/config";
import { strategyRequestSchema } from "@/lib/ai/contract";
import { runDemoAction } from "@/lib/ai/demo-runner";
import { claimRequest, clientAddress } from "@/lib/ai/guard";
import { messages } from "@/lib/ai/messages";
import { publicStrategistError, runLiveAction } from "@/lib/ai/strategist";

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: { "cache-control": "no-store" } });
}

export async function GET() {
  await connection();
  return json({ configured: liveKeyReady(), model: selectedModel() });
}

export async function POST(request: Request) {
  await connection();
  let text = "";
  try {
    text = await request.text();
  } catch {
    return json({ ok: false, error: "invalid_input", message: messages.invalid_input }, 400);
  }
  if (text.length > 100_000) {
    return json({ ok: false, error: "invalid_input", message: messages.invalid_input }, 413);
  }
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return json({ ok: false, error: "invalid_input", message: messages.invalid_input }, 400);
  }
  const parsed = strategyRequestSchema.safeParse(body);
  if (!parsed.success) {
    return json({ ok: false, error: "invalid_input", message: messages.invalid_input }, 400);
  }
  const input = parsed.data;
  if (
    input.action !== "generate" &&
    input.action !== "regenerate-strategy" &&
    !input.snapshot
  ) {
    return json({ ok: false, error: "invalid_input", message: messages.invalid_input }, 400);
  }
  if (input.action === "regenerate-question" && !input.questionId) {
    return json({ ok: false, error: "invalid_input", message: messages.invalid_input }, 400);
  }
  if (input.mode === "live" && !liveKeyReady()) {
    return json({ ok: false, error: "missing_key", message: messages.missing_key }, 503);
  }

  const claim = claimRequest(clientAddress(request), input.clientRequestId, input.mode);
  if (claim === "duplicate") {
    return json({ ok: false, error: "duplicate", message: messages.duplicate }, 409);
  }
  if (claim === "rate_limited") {
    return json({ ok: false, error: "rate_limited", message: messages.rate_limited }, 429);
  }

  try {
    const result = input.mode === "demo" ? runDemoAction(input) : await runLiveAction(input);
    return json({ ok: true, ...result });
  } catch (error) {
    const publicError = publicStrategistError(error);
    return json({ ok: false, error: publicError.code, message: publicError.message }, publicError.status);
  }
}
