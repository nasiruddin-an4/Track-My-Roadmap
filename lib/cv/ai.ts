import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import Groq from "groq-sdk";
import { z } from "zod";

/*
 * AI for the CV Builder: reading uploaded CVs, reading keywords from job descriptions, and rewriting bullets and
 * summaries. Every call returns JSON in a fixed shape, checked with zod. Claude when it's set up, otherwise Groq
 * (like the AI Tutor, lib/assistant/providers.ts):
 *   ANTHROPIC_API_KEY + CV_AI_MODEL   Claude, and which model (e.g. claude-opus-5-5): structured outputs
 *   GROQ_API_KEY                      Groq, model CV_GROQ_MODEL or openai/gpt-oss-120b: JSON schema output
 * Nothing the person wrote is logged.
 */

export type CvAiProvider = "claude" | "groq";
export function cvAiProvider(): CvAiProvider | null {
  if (process.env.ANTHROPIC_API_KEY && process.env.CV_AI_MODEL) return "claude";
  if (process.env.GROQ_API_KEY) return "groq";
  return null;
}
export const cvAiConfigured = () => cvAiProvider() !== null;

/** "busy": rate limited, try later. "refused": the model declined. "invalid": no usable answer after a retry. */
export class CvAiError extends Error {
  constructor(public reason: "busy" | "refused" | "invalid") { super(reason); }
}

let client: Anthropic | null = null;

/**
 * Ask for JSON matching `schema`. `accept` can check or tidy the answer further; returning null counts as a bad
 * answer. One retry on a bad answer.
 */
export async function askStructured<S extends z.ZodType, R>(
  schema: S, system: string, user: string, accept: (out: z.infer<S>) => R | null, maxTokens = 16000,
): Promise<R> {
  if (cvAiProvider() === "groq") return askGroq(schema, system, user, accept, maxTokens);
  client ??= new Anthropic({ maxRetries: 1, timeout: 90_000 });
  for (let attempt = 0; attempt < 2; attempt++) {
    let res;
    try {
      res = await client.beta.messages.parse({
        model: process.env.CV_AI_MODEL!,
        max_tokens: maxTokens,
        output_config: { effort: "low", format: betaZodOutputFormat(schema) },
        // if the model declines on a false positive, the API retries on its default fallback model in the same call
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        system,
        messages: [{ role: "user", content: user }],
      });
    } catch (e) {
      if (e instanceof Anthropic.RateLimitError) throw new CvAiError("busy");
      throw e;
    }
    if (res.stop_reason === "refusal") throw new CvAiError("refused");
    if (res.stop_reason === "max_tokens" || !res.parsed_output) continue;
    const ok = accept(res.parsed_output as z.infer<S>);
    if (ok !== null) return ok;
  }
  throw new CvAiError("invalid");
}

let groq: Groq | null = null;

async function askGroq<S extends z.ZodType, R>(
  schema: S, system: string, user: string, accept: (out: z.infer<S>) => R | null, maxTokens: number,
): Promise<R> {
  groq ??= new Groq({ maxRetries: 1, timeout: 90_000 });
  const jsonSchema = z.toJSONSchema(schema) as Record<string, unknown>;
  for (let attempt = 0; attempt < 2; attempt++) {
    let text: string | null | undefined;
    try {
      const res = await groq.chat.completions.create({
        model: process.env.CV_GROQ_MODEL || "openai/gpt-oss-120b",
        messages: [{ role: "system", content: system }, { role: "user", content: user }],
        response_format: { type: "json_schema", json_schema: { name: "answer", schema: jsonSchema } },
        reasoning_effort: "low",
        include_reasoning: false,
        temperature: 0,
        // Groq's free tier counts the room asked for against a small per-minute budget, so ask for no more than a CV needs
        max_completion_tokens: Math.min(maxTokens, 6000),
      });
      text = res.choices[0]?.message?.content;
    } catch (e) {
      // 429: too many requests; 413: bigger than the per-minute budget allows
      if (e instanceof Groq.RateLimitError || (e instanceof Groq.APIError && e.status === 413)) throw new CvAiError("busy");
      // 400 json_validate_failed: the answer didn't fit the shape; one more try
      if (e instanceof Groq.BadRequestError) continue;
      throw e;
    }
    if (!text) continue;
    let parsed: unknown;
    try { parsed = JSON.parse(text); } catch { continue; }
    const r = schema.safeParse(parsed);
    if (!r.success) continue;
    const ok = accept(r.data as z.infer<S>);
    if (ok !== null) return ok;
  }
  throw new CvAiError("invalid");
}

/** A friendly reply for an AI failure. */
export function aiErrorReply(e: unknown, what: string): { status: number; error: string } {
  if (e instanceof CvAiError && e.reason === "busy") return { status: 503, error: "Our AI is busy right now. Please try again in a minute." };
  if (e instanceof CvAiError && e.reason === "refused") return { status: 422, error: `We couldn’t ${what} for that text. Please check it and try again.` };
  return { status: 502, error: `We couldn’t ${what} just now. Please try again.` };
}
