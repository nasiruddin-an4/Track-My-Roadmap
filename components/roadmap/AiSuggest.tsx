"use client";

/*
 * "Ask AI" on the roadmaps page: the AI Tutor (app/api/assistant) answers right on the page with the roadmaps that
 * fit the visitor's search, shown as the same image cards as the catalogue, each with the tutor's reason.
 * "Continue in the AI Tutor" carries the conversation over to /ai for follow-up questions.
 */
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { parseReply } from "@/components/ai/AiChat";
import { AI_PAGE, CHAT_KEY, Sparkle } from "@/components/ai/shared";
import { Arrow, Close } from "@/components/icons";
import { readJSON } from "@/lib/storage";
import type { BrowseRoadmap } from "./RoadmapBrowser";
import { RoadmapCoverCard } from "./RoadmapCoverCard";

export type AiAnswer = {
  /** what the visitor searched for, shown in the panel's title */
  label: string;
  /** the question sent to the tutor */
  question: string;
  text: string;
  status: "loading" | "done" | "error";
  error?: string;
  /** a guest who used the free questions: offer sign-in instead of "try again" */
  signIn?: boolean;
};

export const PANEL_ID = "ai-suggest";

/** The tutor's answer for this page, and ask() to get one. */
export function useAiSuggest(roadmaps: BrowseRoadmap[]) {
  const [ai, setAi] = useState<AiAnswer | null>(null);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []);

  async function ask(label: string, question: string) {
    abort.current?.abort();
    const ctl = (abort.current = new AbortController());
    const set = (a: AiAnswer) => { if (abort.current === ctl) setAi(a); };
    set({ label, question, text: "", status: "loading" });
    requestAnimationFrame(() => document.getElementById(PANEL_ID)?.scrollIntoView({ behavior: "smooth", block: "start" }));

    // this browser's progress, so the tutor can take it into account (the server prefers the account's copy)
    const local: Record<string, string[]> = {};
    for (const r of roadmaps) {
      const d = readJSON<{ done?: unknown }>(r.localKey);
      if (Array.isArray(d?.done) && d.done.length) local[r.slug] = d.done.filter((k): k is string => typeof k === "string");
    }

    try {
      const res = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: [{ role: "user", content: question }], local }),
        signal: ctl.signal,
      });
      if (!res.ok || !res.body) {
        const info = (await res.json().catch(() => ({}))) as { error?: string; signedIn?: boolean };
        set({ label, question, text: "", status: "error", error: info.error ?? "The AI couldn’t answer. Please try again.", signIn: res.status === 429 && !info.signedIn });
        return;
      }
      const reader = res.body.getReader(), dec = new TextDecoder();
      let text = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        text += dec.decode(value, { stream: true });
        set({ label, question, text, status: "loading" });
      }
      if (text.includes("[[busy]]")) set({ label, question, text: text.replace("[[busy]]", "").trim(), status: "error", error: "The AI is busy right now. Please try again in a minute." });
      else if (text.includes("[[error]]")) set({ label, question, text: text.replace("[[error]]", "").trim(), status: "error", error: "The answer was cut off. Please try again." });
      else set({ label, question, text, status: "done" });
    } catch (e) {
      if ((e as Error).name === "AbortError") return;
      set({ label, question, text: "", status: "error", error: "Couldn’t reach the AI. Check your connection and try again." });
    } finally {
      if (abort.current === ctl) abort.current = null;
    }
  }

  const close = () => { abort.current?.abort(); abort.current = null; setAi(null); };
  return { ai, ask, close };
}

/** The answer, inline under the search bar. */
export function AiSuggestPanel({ ai, roadmaps, progress, onClose, onRetry }: {
  ai: AiAnswer; roadmaps: BrowseRoadmap[]; progress: Record<string, number | null>; onClose: () => void; onRetry: () => void;
}) {
  const bySlug = new Map(roadmaps.map((r) => [r.slug, r]));
  const { blocks } = parseReply(ai.text, ai.status === "loading");
  const picks = blocks.flatMap((b) => (b.k === "card" && bySlug.has(b.slug) ? [{ rm: bySlug.get(b.slug)!, reason: b.reason }] : []));
  const firstCard = blocks.findIndex((b) => b.k === "card");
  // the tutor's words around the cards; its closing question is answered in the AI Tutor, so it's left out here
  const words = blocks.flatMap((b, i) => {
    if (b.k === "p") return b.text.endsWith("?") && i > firstCard ? [] : [b.text];
    if (b.k === "ul" || b.k === "ol") return [b.items.map((it) => "• " + it).join("\n")];
    return [];
  });
  const continueInTutor = () => {
    try { sessionStorage.setItem(CHAT_KEY, JSON.stringify([{ role: "user", content: ai.question }, { role: "assistant", content: ai.text }])); } catch {}
  };

  return (
    <section id={PANEL_ID} aria-live="polite" aria-busy={ai.status === "loading"}
      className="grid scroll-mt-6 gap-5 rounded-2xl border border-highlight/30 bg-[linear-gradient(180deg,rgba(255,90,0,.08),rgba(255,90,0,.015)_55%,transparent)] p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-highlight/12 text-highlight ring-1 ring-highlight/30"><Sparkle size={18} /></span>
          <div className="grid min-w-0 gap-0.5">
            <h2 className="m-0 font-display text-[1.25rem] leading-tight font-bold tracking-[-.02em]">AI suggestions</h2>
            <p className="m-0 truncate text-[.88rem] text-muted">For “{ai.label}”</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {ai.status === "done" && (
            <Link href={AI_PAGE} onClick={continueInTutor}
              className="inline-flex items-center gap-1.5 rounded-xl border border-line px-3 py-2 text-[.86rem] font-semibold text-ink/85 transition hover:border-route hover:text-ink">
              Continue in AI Tutor <Arrow size={14} />
            </Link>
          )}
          <button type="button" onClick={onClose} aria-label="Close AI suggestions"
            className="grid size-9 place-items-center rounded-xl text-muted transition hover:bg-sunk hover:text-ink">
            <Close size={15} />
          </button>
        </div>
      </div>

      {words.length > 0 && (
        <div className="grid max-w-[75ch] gap-2 text-[.98rem] leading-relaxed whitespace-pre-line text-ink/85">
          {words.map((w, i) => <p key={i} className="m-0">{bold(w)}</p>)}
        </div>
      )}

      {ai.status === "loading" && !picks.length && (
        <div className="grid gap-4">
          <span className="inline-flex items-center gap-2 text-[.95rem] text-muted"><Dots /> Finding the roadmaps that fit…</span>
          <ul className="m-0 grid list-none gap-7 p-0 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <li key={i} className={"h-[300px] animate-pulse rounded-md border border-line/70 bg-surface/60 " + (i > 0 ? "max-sm:hidden " : "") + (i > 1 ? "max-lg:hidden" : "")} />
            ))}
          </ul>
        </div>
      )}

      {picks.length > 0 && (
        <ul className="m-0 grid list-none gap-7 p-0 sm:grid-cols-2 lg:grid-cols-3 [&>li]:min-w-0">
          {picks.map(({ rm, reason }, i) => (
            <li key={rm.slug} className="grid content-start gap-3">
              <RoadmapCoverCard rm={rm} pct={progress[rm.slug]} />
              {(reason || i === 0) && (
                <p className="m-0 flex gap-2 rounded-md bg-surface/70 px-3.5 py-2.5 text-[.88rem] leading-relaxed text-ink/85 ring-1 ring-line/70">
                  <span className="mt-[3px] shrink-0 text-highlight"><Sparkle size={13} /></span>
                  <span>{i === 0 && <b className="font-semibold text-ink">Best match. </b>}{reason}</span>
                </p>
              )}
            </li>
          ))}
        </ul>
      )}

      {ai.status === "done" && !picks.length && !words.length && (
        <p className="m-0 text-muted">The AI didn’t find a roadmap for that. Try describing what you want to learn in a few words.</p>
      )}

      {ai.status === "error" && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface/70 px-4 py-3 text-[.95rem]">
          <span className="min-w-0 flex-1">{ai.error}</span>
          {ai.signIn
            ? <Link href="/login?next=/roadmaps" className="rounded-xl bg-route px-3.5 py-2 text-[.88rem] font-semibold text-route-ink hover:brightness-110">Sign in for more (free)</Link>
            : <button type="button" onClick={onRetry} className="rounded-xl border border-line px-3.5 py-2 text-[.88rem] font-semibold hover:border-muted">Try again</button>}
        </div>
      )}

      <p className="m-0 text-[.75rem] text-muted">AI suggestions can be wrong; check the roadmap before you commit.</p>
    </section>
  );
}

const Dots = () => (
  <span className="inline-flex gap-1" aria-hidden="true">
    {[0, 1, 2].map((i) => <i key={i} className="size-1.5 animate-pulse rounded-full bg-muted" style={{ animationDelay: `${i * 150}ms` }} />)}
  </span>
);

function bold(s: string): React.ReactNode[] {
  return s.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") && part.length > 4 ? <strong key={i} className="font-semibold text-ink">{part.slice(2, -2)}</strong> : part);
}
