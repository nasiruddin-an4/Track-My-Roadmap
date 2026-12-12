import { createHash } from "node:crypto";
import { getServiceSupabase } from "@/lib/supabase/service";

/*
 * Feedback from guests (visitors who aren't signed in). Signed-in learners write theirs straight to the feedback
 * table under row level security; guests can't, so this route writes it with the secret key. Abuse limits:
 * 5 messages a day per IP address and 300 a day from all guests (a database trigger counts them), a hidden
 * field bots fill in, and a minimum time on the form. The IP is stored only as a one-way hash.
 */

const KINDS = new Set(["idea", "bug", "content", "other"]);

type Body = { kind?: unknown; rating?: unknown; message?: unknown; page?: unknown; contact?: unknown; website?: unknown; ms?: unknown };

function guestKey(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
  return createHash("sha256").update("tmr-feedback:" + ip).digest("hex").slice(0, 32);
}

const reply = (status: number, error?: string) => Response.json(error ? { ok: false, error } : { ok: true }, { status });

export async function POST(req: Request) {
  let b: Body;
  try { b = (await req.json()) as Body; } catch { return reply(400, "bad-request"); }

  // a bot: the hidden "website" field is filled in, or the form was sent faster than a person could. Look as if it worked.
  if ((typeof b.website === "string" && b.website) || (typeof b.ms === "number" && b.ms < 1500)) return reply(200);

  const kind = typeof b.kind === "string" && KINDS.has(b.kind) ? b.kind : null;
  const rating = b.rating === null || b.rating === undefined ? null : Number.isInteger(b.rating) && (b.rating as number) >= 1 && (b.rating as number) <= 5 ? (b.rating as number) : NaN;
  const message = typeof b.message === "string" ? b.message.trim() : "";
  const page = typeof b.page === "string" && b.page.startsWith("/") ? b.page.slice(0, 200) : null;
  const contact = typeof b.contact === "string" ? b.contact.trim().slice(0, 200) : "";
  if (!kind || Number.isNaN(rating) || message.length < 3 || message.length > 2000) return reply(400, "bad-request");

  const sb = getServiceSupabase();
  if (!sb) return reply(503, "not-set-up");

  const { error } = await sb.from("feedback").insert({
    kind, rating, message, page, contact: contact || null, guest_key: guestKey(req), user_id: null,
  });
  if (!error) return reply(200);
  if (error.code === "23514" && /today/i.test(error.message)) return reply(429, "too-many");
  // the guest columns aren't there yet (supabase/schema.sql hasn't been run again), or the table is missing
  if (["23502", "42703", "PGRST204", "PGRST205", "42P01"].includes(error.code ?? "")) return reply(503, "not-set-up");
  console.error("guest feedback:", error.message);
  return reply(500, "error");
}
