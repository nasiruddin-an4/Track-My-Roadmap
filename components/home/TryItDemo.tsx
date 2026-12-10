"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimateIcon } from "@animate-ui/react/icons";
import { ArrowRight } from "@/components/animate-ui/icons/arrow-right";
import { Check } from "@/components/animate-ui/icons/check";

/**
 * A playable mini tracker for the home page: real topics from the first phase of a roadmap. Ticking them fills the
 * ring and the bar, moves "Up next" along, and finishing them all turns the phase green. Nothing is saved.
 */
export function TryItDemo({ roadmap, slug, card, topics, phases }: {
  roadmap: string;
  slug: string;
  card: string;
  topics: string[];
  phases: string[];
}) {
  const [done, setDone] = useState<boolean[]>(() => topics.map((_, i) => i < 2));
  const count = done.filter(Boolean).length;
  const complete = count === topics.length;
  const next = done.indexOf(false);
  const pct = Math.round((count / topics.length) * 100);
  const rc = 2 * Math.PI * 26;

  const toggle = (i: number) => setDone((d) => d.map((v, j) => (j === i ? !v : v)));

  return (
    <div className="relative">
      <div aria-hidden="true" className="absolute inset-[-8%] -z-10 rounded-full bg-[radial-gradient(closest-side,rgba(124,149,255,.22),transparent_75%)] blur-2xl" />
      <div className="grid gap-5 rounded-[24px] border border-line bg-surface p-5 shadow-[var(--shadow)] sm:p-6">
        {/* header: roadmap name and a "demo" label */}
        <div className="flex items-center justify-between gap-3">
          <div className="grid">
            <span className="eyebrow">Roadmap</span>
            <span className="font-display text-[1.15rem] font-bold">{roadmap}</span>
          </div>
          <span className="rounded-full bg-sunk px-3 py-1 text-[.75rem] font-semibold text-muted">Demo · not saved</span>
        </div>

        {/* the route: phase 1 turns green when its topics are all ticked */}
        <ol className="m-0 flex list-none items-center gap-0 overflow-hidden p-0" aria-label="Phases">
          {phases.map((p, i) => {
            const st = i === 0 ? (complete ? "done" : "current") : i === 1 && complete ? "current" : "next";
            return (
              <li key={p} className="flex min-w-0 flex-1 items-center last:flex-none">
                <span className="grid min-w-0 justify-items-center gap-1.5">
                  <span className={"grid size-8 place-items-center rounded-full border-2 font-mono text-[.78rem] font-semibold transition-colors duration-300 " +
                    (st === "done" ? "border-done bg-done text-bg"
                      : st === "current" ? "border-route bg-route text-bg shadow-[0_0_0_4px_var(--route-soft)]"
                      : "border-dashed border-line text-muted")}>
                    {st === "done" ? <Check size={13} strokeWidth={3.4} animate aria-hidden="true" /> : i + 1}
                  </span>
                  <span className={"max-w-[11ch] truncate text-[.72rem] font-medium " + (st === "next" ? "text-muted" : "text-ink")}>{p}</span>
                </span>
                {i < phases.length - 1 && (
                  <span aria-hidden="true" className={"mx-1 mb-5 h-0.5 min-w-3 flex-1 rounded-full transition-colors duration-300 " +
                    (i === 0 && complete ? "bg-done" : "bg-[repeating-linear-gradient(90deg,var(--line)_0_4px,transparent_4px_8px)]")} />
                )}
              </li>
            );
          })}
        </ol>

        {/* progress */}
        <div className="flex items-center gap-4 rounded-[16px] bg-bg p-4">
          <div className="pring !size-16">
            <svg viewBox="0 0 64 64">
              <circle className="trk" cx="32" cy="32" r="26" fill="none" strokeWidth="7" />
              <circle className="val" cx="32" cy="32" r="26" fill="none" strokeWidth="7" strokeLinecap="round"
                strokeDasharray={rc.toFixed(2)} strokeDashoffset={(rc * (1 - count / topics.length)).toFixed(2)} />
            </svg>
            <b>{pct}%</b>
          </div>
          <div className="grid gap-0.5" aria-live="polite">
            <span className="font-display text-[1.08rem] font-semibold">{count} of {topics.length} topics done</span>
            <span className="text-[.88rem] text-muted">
              {complete ? "Phase 1 finished. On to the next one!" : <>Up next: <b className="font-semibold text-[#FF8A00]">{topics[next]}</b></>}
            </span>
          </div>
        </div>

        {/* the topics */}
        <div className={"card !m-0 transition-colors duration-300 " + (complete ? "complete" : "is-next")}>
          <div className="card-h">
            <h3>{card}</h3>
            <span className="cc mono">{count}/{topics.length}</span>
          </div>
          <div className="cbar"><i style={{ width: pct + "%" }} /></div>
          <div className="rows">
            {topics.map((t, i) => (
              <label key={t} className={"row" + (i === next ? " is-next" : "")}>
                <input type="checkbox" checked={done[i]} onChange={() => toggle(i)} />
                <span className="cb"><Check size={12} strokeWidth={3.4} animate={done[i]} aria-hidden="true" /></span>
                <span className="rl">{t}</span>
              </label>
            ))}
          </div>
        </div>

        {complete ? (
          <div className="grid gap-3 rounded-[16px] border border-done/35 bg-done-soft p-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center">
            <span className="grid size-10 place-items-center rounded-full bg-done text-bg"><Check size={18} strokeWidth={3} animate aria-hidden="true" /></span>
            <div className="grid gap-2.5">
              <p className="m-0 font-semibold">That’s how it feels to finish a phase. Ready for the real one?</p>
              <div className="flex flex-wrap items-center gap-3">
                <AnimateIcon animateOnHover asChild>
                  <Link href={`/roadmaps/${slug}`} className="btn primary !min-h-10">Start the full roadmap <ArrowRight size={15} aria-hidden="true" /></Link>
                </AnimateIcon>
                <button type="button" onClick={() => setDone(topics.map(() => false))} className="link">Try again</button>
              </div>
            </div>
          </div>
        ) : (
          <p className="m-0 text-center text-[.88rem] text-muted">
            👆 Tap a topic to tick it off
          </p>
        )}
      </div>
    </div>
  );
}
