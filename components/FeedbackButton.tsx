"use client";

/*
 * The feedback form on every page (except /admin), opened by any link to "#feedback" (the footer has one).
 * Three short steps: an optional rating, what it's about, then the message; the page they were on is attached.
 * Signed-in learners write to the feedback table themselves; guests send it through /api/feedback.
 */
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { useAuth } from "@/components/auth";
import { Close } from "@/components/icons";
import { profileOf } from "@/components/account/AccountData";
import { getSupabase } from "@/lib/supabase/client";

type Kind = "idea" | "bug" | "content" | "other";
const KINDS: { v: Kind; label: string; text: string; hint: string; starters: string[]; icon: React.ReactNode }[] = [
  { v: "idea", label: "An idea", text: "Something to add or change", hint: "What would make this more useful for you?",
    starters: ["It would help if…", "I wish I could…"], icon: <path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.1V17h6v-.2c0-.8.4-1.6 1-2.1A7 7 0 0 0 12 2Z" /> },
  { v: "bug", label: "Something broke", text: "An error or a wrong result", hint: "What happened, and what did you expect? Which device?",
    starters: ["When I clicked…", "On my phone…"], icon: <><path d="M8 2l1.9 1.9M16 2l-1.9 1.9M9 7.1V6a3 3 0 0 1 6 0v1.1" /><path d="M12 20c-3.3 0-6-2.7-6-6v-3a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v3c0 3.3-2.7 6-6 6ZM12 20v-9M6 13H2M22 13h-4M3 21l3-2.5M21 21l-3-2.5M3 7l3 2M21 7l-3 2" /></> },
  { v: "content", label: "Roadmap or topic", text: "Missing, wrong or unclear", hint: "Which roadmap or topic is missing, wrong or unclear?",
    starters: ["Please add a roadmap for…", "This topic is unclear:"], icon: <><path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3Z" /><path d="M9 3v15M15 6v15" /></> },
  { v: "other", label: "Something else", text: "Praise, questions, anything", hint: "Tell us anything.",
    starters: ["I like that…", "I found you through…"], icon: <path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12Z" /> },
];
/** mouth path per rating, on a 24×24 face */
const RATINGS: { v: number; label: string; mouth: string; tone: string }[] = [
  { v: 1, label: "Bad", mouth: "M8 16.5c2.4-2.2 5.6-2.2 8 0", tone: "border-danger bg-danger/10 text-danger" },
  { v: 2, label: "Poor", mouth: "M8.5 16c2.2-1.2 4.8-1.2 7 0", tone: "border-highlight bg-highlight/10 text-[#FF8A4C]" },
  { v: 3, label: "Okay", mouth: "M8.5 15.5h7", tone: "border-warm bg-warm/10 text-warm" },
  { v: 4, label: "Good", mouth: "M8.5 14.5c2.2 1.4 4.8 1.4 7 0", tone: "border-done bg-done-soft text-done" },
  { v: 5, label: "Love it", mouth: "M7.5 13.5c2.6 3.6 6.4 3.6 9 0Z", tone: "border-done bg-done-soft text-done" },
];

function Glyph({ children, size = 20 }: { children: React.ReactNode; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

/*
 * Open/closed lives in a tiny store rather than being read from the address each render: "#feedback" is
 * recorded as soon as this script loads (some pages' prefetching rewrites the address moments later), and links
 * to "#feedback" clicked later open it through the hashchange event.
 */
let wanted = typeof window !== "undefined" &&
  ((window as unknown as { __tmrHash?: string }).__tmrHash ?? window.location.hash) === "#feedback";
const listeners = new Set<() => void>();
function setWanted(v: boolean) { wanted = v; listeners.forEach((l) => l()); }
function subscribe(cb: () => void) {
  listeners.add(cb);
  const onHash = () => { if (location.hash === "#feedback") setWanted(true); };
  window.addEventListener("hashchange", onHash);
  return () => { listeners.delete(cb); window.removeEventListener("hashchange", onHash); };
}
const useWanted = () => useSyncExternalStore(subscribe, () => wanted, () => false);

export function FeedbackButton() {
  const path = usePathname();
  const open = useWanted();
  if (path.startsWith("/admin")) return null;

  const close = () => {
    setWanted(false);
    if (location.hash === "#feedback") history.replaceState(null, "", location.pathname + location.search);
  };

  // no floating button any more (the AI Tutor's sits there); the form opens from "#feedback" links, e.g. the footer
  return open ? <FeedbackDialog path={path} onClose={close} /> : null;
}

function FeedbackDialog({ path, onClose }: { path: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const downOnBackdrop = useRef(false);
  const quietClose = useRef(false); // a close made by the cleanup below, not by the person
  const textRef = useRef<HTMLTextAreaElement>(null);
  const { user } = useAuth();
  const [contact, setContact] = useState(""); // guests only: an optional way to reply
  const [honey, setHoney] = useState(""); // a field people never see; bots fill it in
  const openedAt = useRef(0);
  const [kind, setKind] = useState<Kind>("idea");
  const [rating, setRating] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [state, setState] = useState<"edit" | "sending" | "sent">("edit");
  // one short step at a time: 1 rating, 2 what it's about, 3 the message
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const stepHead = useRef<HTMLHeadingElement>(null);
  const go = (n: 1 | 2 | 3) => { setStep(n); setError(""); requestAnimationFrame(() => (n === 3 ? textRef.current : stepHead.current)?.focus()); };
  const [error, setError] = useState("");

  // open as a modal; layout-effect cleanup also closes it if Next hides this page after navigation
  useLayoutEffect(() => {
    const d = ref.current, root = document.documentElement;
    if (!d) return;
    if (!d.open) d.showModal();
    openedAt.current = performance.now();
    root.dataset.modal = "open";
    // runs when Next hides this page after navigation, and when React re-runs effects in development:
    // close without treating it as the person closing the form (the next setup reopens it)
    return () => { delete root.dataset.modal; if (d.open) { quietClose.current = true; d.close(); } };
  }, []);

  const fail = (why: "too-many" | "not-set-up" | "error") => {
    setState("edit");
    setError(why === "too-many" ? "You’ve sent a lot of feedback today. Thank you! Please try again tomorrow."
      : why === "not-set-up" ? "Feedback isn’t switched on yet. Please try again later."
      : "Couldn’t send it. Check your connection and try again.");
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = message.trim();
    if (text.length < 3) { setError("Please write a little more."); return; }
    setState("sending"); setError("");
    const row = { kind, rating, message: text.slice(0, 2000), page: path.slice(0, 200) };

    if (user) {
      const sb = getSupabase();
      if (!sb) return fail("not-set-up");
      // no .select() after insert: learners can add feedback but not read it back
      const { error: err } = await sb.from("feedback").insert(row);
      if (err) return fail(err.code === "23514" && /today/i.test(err.message) ? "too-many" : err.code === "42P01" || err.code === "PGRST205" ? "not-set-up" : "error");
      return setState("sent");
    }

    // guests: the server writes it (they can't write to the table themselves)
    try {
      const r = await fetch("/api/feedback", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...row, contact: contact.trim(), website: honey, ms: Math.round(e.timeStamp - openedAt.current) }),
      });
      const j = (await r.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (r.ok && j.ok) return setState("sent");
      fail(j.error === "too-many" ? "too-many" : j.error === "not-set-up" ? "not-set-up" : "error");
    } catch {
      fail("error");
    }
  };

  const current = KINDS.find((k) => k.v === kind)!;
  const thanks = thankYou(kind, rating, user ? profileOf(user).firstName : "", user ? "" : contact.trim());
  // the dialog only ever renders in the browser, so navigator is there
  const sendKey = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘↵" : "Ctrl ↵";
  const addStarter = (t: string) => {
    setMessage((m) => (m.trim() ? m.trimEnd() + " " : "") + t + " ");
    setError("");
    requestAnimationFrame(() => { const el = textRef.current; if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } });
  };

  return (
    <dialog ref={ref} aria-labelledby="fb-title"
      onClose={() => { if (quietClose.current) { quietClose.current = false; return; } onClose(); }}
      onMouseDown={(e) => { downOnBackdrop.current = e.target === e.currentTarget; }}
      onClick={(e) => { if (e.target === e.currentTarget && downOnBackdrop.current) e.currentTarget.close(); }}
      className="m-auto w-[min(560px,calc(100vw-20px))] max-w-none bg-transparent p-0 text-ink backdrop:bg-black/70 backdrop:backdrop-blur-sm">
      <div className="grid max-h-[calc(100svh-20px)] grid-rows-[auto_minmax(0,1fr)] overflow-hidden rounded-[22px] border border-line bg-surface shadow-[var(--shadow)]">
        <header className="flex items-center gap-3.5 px-5 pt-5 pb-4 sm:px-6">
          <span className="grid size-11 flex-none place-items-center self-start rounded-[14px] bg-route-soft text-route">
            <Glyph size={22}><path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12Z" /><path d="M8.5 12h.01M12 12h.01M15.5 12h.01" /></Glyph>
          </span>
          <div className="grid min-w-0 flex-1 gap-0.5">
            {/* focus the title on open (not the close button), so no ring shows and phones don't pop the keyboard */}
            <h2 id="fb-title" tabIndex={-1} autoFocus className="m-0 font-display text-[1.25rem] leading-tight font-bold outline-none">Send feedback</h2>
            <p className="m-0 text-[.88rem] text-muted">Takes 30 seconds. Every message is read.</p>
            {state !== "sent" && (
              <div className="mt-2 flex items-center gap-2" aria-label={`Step ${step} of 3`}>
                {[1, 2, 3].map((n) => <span key={n} className={"h-1 w-8 rounded-full transition-colors " + (n <= step ? "bg-route" : "bg-line")} />)}
                <span className="text-[.75rem] text-muted">{step} of 3</span>
              </div>
            )}
          </div>
          <button type="button" onClick={() => ref.current?.close()} aria-label="Close feedback" className="grid size-9 flex-none place-items-center self-start rounded-lg text-muted hover:bg-sunk hover:text-ink">
            <Close size={18} />
          </button>
        </header>

        {state === "sent" ? (
          <div className="grid justify-items-center gap-3 px-6 pt-6 pb-10 text-center">
            <span className="grid size-16 place-items-center rounded-full bg-done-soft text-done">
              <Glyph size={30}><path d="M20 6 9 17l-5-5" /></Glyph>
            </span>
            <h3 className="m-0 font-display text-[1.25rem] font-bold">{thanks.title}</h3>
            <p className="m-0 max-w-[40ch] text-muted">{thanks.text}</p>
            {thanks.extra && <p className="m-0 max-w-[40ch] text-[.88rem] text-muted">{thanks.extra}</p>}
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              <button type="button" className="btn" onClick={() => { setMessage(""); setRating(null); setKind("idea"); setStep(1); setState("edit"); }}>Send another</button>
              <button type="button" className="btn primary" onClick={() => ref.current?.close()} autoFocus>Done</button>
            </div>
          </div>
        ) : (
          <form onSubmit={send} className="grid min-h-0 grid-rows-[minmax(0,1fr)_auto]">
            <div className="grid content-start gap-4 overflow-y-auto px-5 pt-2 pb-5 sm:px-6">
              {step === 1 && (
                <>
                  <h3 ref={stepHead} tabIndex={-1} className="m-0 text-[1.02rem] font-semibold outline-none">How is Track My Roadmap for you?</h3>
                  <div className="grid grid-cols-5 gap-2">
                    {RATINGS.map((r) => (
                      <button key={r.v} type="button" aria-pressed={rating === r.v} onClick={() => { setRating(r.v); go(2); }}
                        className={"grid justify-items-center gap-1.5 rounded-[14px] border px-1 pt-3.5 pb-2.5 transition " +
                          (rating === r.v ? r.tone : "border-line bg-bg/50 text-muted hover:border-muted hover:text-ink")}>
                        <Glyph size={32}>
                          <circle cx="12" cy="12" r="9.5" />
                          <path d="M9 9.5h.01M15 9.5h.01" strokeWidth="2.6" />
                          <path d={r.mouth} fill={r.v === 5 ? "currentColor" : "none"} />
                        </Glyph>
                        <span className="text-[.76rem] font-semibold sm:text-[.82rem]">{r.label}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {step === 2 && (
                <>
                  <h3 ref={stepHead} tabIndex={-1} className="m-0 text-[1.02rem] font-semibold outline-none">What is it about?</h3>
                  <div className="grid grid-cols-2 gap-2">
                    {KINDS.map((k) => (
                      <button key={k.v} type="button" aria-pressed={kind === k.v} onClick={() => { setKind(k.v); go(3); }}
                        className={"flex items-start gap-2.5 rounded-[14px] border p-3 text-left transition " +
                          (kind === k.v ? "border-route bg-route-soft" : "border-line bg-bg/50 hover:border-muted")}>
                        <span className={"mt-0.5 " + (kind === k.v ? "text-route" : "text-muted")}><Glyph>{k.icon}</Glyph></span>
                        <span className="grid min-w-0 gap-0.5">
                          <span className="text-[.9rem] leading-tight font-semibold">{k.label}</span>
                          <span className="text-[.78rem] leading-snug text-muted">{k.text}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {step === 3 && (
                <>
                  <div className="flex flex-wrap items-center gap-1.5 text-[.8rem]">
                    {rating && (
                      <button type="button" onClick={() => go(1)} className="rounded-full border border-line px-2.5 py-1 font-medium text-muted hover:border-muted hover:text-ink">
                        {RATINGS.find((r) => r.v === rating)!.label}
                      </button>
                    )}
                    <button type="button" onClick={() => go(2)} className="rounded-full border border-line px-2.5 py-1 font-medium text-muted hover:border-muted hover:text-ink">
                      {current.label}
                    </button>
                  </div>
                  <div className="grid gap-2">
                    <label htmlFor="fb-message" className="flex items-baseline justify-between gap-3 text-[1.02rem] font-semibold">
                      Tell us more
                      <span className="text-[.8rem] font-normal text-muted">English or বাংলা</span>
                    </label>
                    <textarea id="fb-message" ref={textRef} value={message} rows={4} required maxLength={2000} placeholder={current.hint}
                      onChange={(e) => { setMessage(e.target.value); setError(""); }}
                      onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }}
                      className="w-full resize-y rounded-[14px] border border-line bg-bg px-3.5 py-3 text-[.95rem] leading-relaxed text-ink outline-none placeholder:text-muted/80 focus:border-route" />
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="mr-0.5 text-[.8rem] text-muted">Start with:</span>
                      {current.starters.map((t) => (
                        <button key={t} type="button" onClick={() => addStarter(t)}
                          className="rounded-full border border-line px-2.5 py-1 text-[.8rem] font-medium text-muted transition hover:border-route hover:text-ink">
                          {t}
                        </button>
                      ))}
                      {message.length > 1800 && <span className="ml-auto text-[.8rem] text-muted">{2000 - message.length} left</span>}
                    </div>
                  </div>
                  {!user && (
                    <label className="grid gap-1.5">
                      <span className="flex items-baseline justify-between gap-3 text-[.88rem] font-semibold">
                        Email, if you’d like a reply <span className="text-[.8rem] font-normal text-muted">Optional</span>
                      </span>
                      <input type="email" value={contact} onChange={(e) => setContact(e.target.value)} maxLength={200} autoComplete="email" placeholder="you@example.com"
                        className="h-11 w-full rounded-[12px] border border-line bg-bg px-3.5 text-[.95rem] text-ink outline-none placeholder:text-muted/70 focus:border-route" />
                    </label>
                  )}
                  {/* hidden from people; a bot that fills in every field gives itself away */}
                  <input type="text" name="website" value={honey} onChange={(e) => setHoney(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] size-px opacity-0" />
                  <p className="m-0 truncate text-[.78rem] text-muted" title={path}>
                    {user ? "Sent with your name, from " : "Sent from "}<span className="font-mono text-ink/80">{path}</span>
                  </p>
                  {error && <p role="alert" className="m-0 text-[.88rem] text-danger">{error}</p>}
                </>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-line bg-sunk/40 px-5 py-3 sm:px-6">
              {step === 1
                ? <span className="text-[.82rem] text-muted">Tap one to continue</span>
                : <button type="button" className="btn ghost" onClick={() => go(step === 3 ? 2 : 1)}>Back</button>}
              {step === 1 && <button type="button" className="btn ghost" onClick={() => { setRating(null); go(2); }}>Skip</button>}
              {step === 2 && <span className="text-[.82rem] text-muted">Tap one to continue</span>}
              {step === 3 && (
                <button type="submit" className="btn primary flex-none disabled:cursor-not-allowed disabled:opacity-50" disabled={state === "sending" || message.trim().length < 3}>
                  {state === "sending" ? "Sending…" : "Send"}
                  {state !== "sending" && <kbd className="hidden rounded border border-current/30 px-1 font-sans text-[.7rem] opacity-70 sm:inline">{sendKey}</kbd>}
                </button>
              )}
            </div>
          </form>
        )}
      </div>
    </dialog>
  );
}

/** The reply after sending: it answers what they said, not a generic "thanks". */
function thankYou(kind: Kind, rating: number | null, firstName: string, contact: string): { title: string; text: string; extra?: string } {
  const to = firstName ? `, ${firstName}` : "";
  const base = {
    idea: { title: `Thanks for the idea${to}!`, text: "Ideas like yours decide what gets built next. We’ll look at it properly." },
    bug: { title: `Thanks for telling us${to}`, text: "Sorry that broke. We’ll look into it and fix it as soon as we can." },
    content: { title: `Thanks, noted${to}!`, text: "We’ll check that roadmap or topic and fix it, or add what’s missing." },
    other: { title: `Thank you${to}!`, text: "Your message was sent, and every message is read." },
  }[kind];
  const mood = rating === null ? "" : rating >= 4 ? "Glad Track My Roadmap is useful to you." : rating <= 2 ? "Sorry it isn’t good enough yet. What you wrote helps change that." : "";
  const reply = contact ? `If we need more details, we’ll reply to ${contact}.` : "";
  const extra = [mood, reply].filter(Boolean).join(" ");
  return { ...base, ...(extra ? { extra } : {}) };
}
