"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { createContext, use, useState, type ReactNode } from "react";
import { AnimateIcon } from "@animate-ui/react/icons";
import { ArrowRight } from "@/components/animate-ui/icons/arrow-right";
import { Check } from "@/components/animate-ui/icons/check";
import { Count } from "@/components/home/HabitScene";
import { useIsClient } from "@/lib/useLocal";

/*
 * "Try it": a playable mini tracker with real topics from the first phase of a roadmap, and beside it three things
 * to try that tick themselves off as the visitor plays. <TryIt> holds what has been ticked and shares it with
 * <TryGoals> and <TryItDemo>. Ticking fills the ring and the bar, moves "Up next" along, and finishing every topic
 * turns the phase green. Nothing is saved.
 */

/** how many topics start ticked, so the ring isn't empty */
const START = 2;
const POP = { type: "spring", stiffness: 520, damping: 14 } as const;

type TryState = {
  topics: string[];
  done: boolean[];
  /** has the visitor ticked or unticked anything yet */
  touched: boolean;
  toggle: (i: number) => void;
  reset: () => void;
};

const TryContext = createContext<TryState | null>(null);

function useTry() {
  const t = use(TryContext);
  if (!t) throw new Error("TryGoals and TryItDemo go inside <TryIt>");
  return t;
}

/** reduced motion, known only once hydrated (render as the server did until then) */
function useStill() {
  const reduce = useReducedMotion();
  return useIsClient() && reduce === true;
}

function progress({ topics, done, touched }: TryState) {
  const count = done.filter(Boolean).length;
  const complete = count === topics.length;
  return {
    count,
    complete,
    next: done.indexOf(false),
    /** which of the GOALS are met */
    met: [touched, touched && count > topics.length / 2, complete],
  };
}

const fresh = (topics: string[]) => topics.map((_, i) => i < START);

/** Holds the demo's state for the goals and the demo inside it; renders a div with `className`. */
export function TryIt({ topics, className, children }: { topics: string[]; className?: string; children: ReactNode }) {
  const [done, setDone] = useState(() => fresh(topics));
  const [touched, setTouched] = useState(false);
  const state: TryState = {
    topics,
    done,
    touched,
    toggle: (i) => {
      setTouched(true);
      setDone((d) => d.map((v, j) => (j === i ? !v : v)));
    },
    reset: () => {
      setTouched(false);
      setDone(fresh(topics));
    },
  };
  return (
    <TryContext value={state}>
      <div className={className}>{children}</div>
    </TryContext>
  );
}

const GOALS = [
  { title: "Tick a topic", text: "Tap any topic in the demo. It’s ticked off and your progress fills in." },
  { title: "Get past halfway", text: "The ring shows how far you’ve come, and Up next shows what to learn now." },
  { title: "Finish the phase", text: "Tick every topic and Phase 1 turns green. On to the next one!" },
];

/** The three things to try. The one to do now is orange, like "Up next" in the demo; done ones turn green. */
export function TryGoals() {
  const t = useTry();
  const still = useStill();
  const { met } = progress(t);
  const now = met.indexOf(false);
  return (
    <div className="grid gap-3">
      <div className="flex items-baseline justify-between gap-3 font-mono text-[.72rem] text-muted">
        <span className="font-semibold tracking-[.12em] uppercase">Things to try</span>
        <span className="tabular-nums" aria-live="polite">
          {met.filter(Boolean).length} of {GOALS.length} done
        </span>
      </div>
      <ol className="m-0 grid list-none gap-2.5 p-0">
        {GOALS.map(({ title, text }, i) => {
          const on = i === now;
          return (
            <li
              key={title}
              className={
                "flex items-start gap-3.5 rounded-[16px] border p-3.5 transition-colors duration-500 sm:p-4 " +
                (on
                  ? "border-highlight/55 bg-[rgba(255,90,0,.06)]"
                  : met[i]
                    ? "border-done/35 bg-done-soft/35"
                    : "border-line bg-bg/40")
              }
            >
              <motion.span
                key={met[i] ? "met" : "todo"}
                // pops when a goal is met (or un-met); not on load or after "Try again"
                initial={still || !t.touched ? false : { scale: 0.55 }}
                animate={{ scale: 1 }}
                transition={POP}
                className={
                  "grid size-8 flex-none place-items-center rounded-full font-mono text-[.82rem] font-semibold transition-colors duration-300 " +
                  (met[i] ? "bg-done text-bg" : on ? "bg-highlight text-bg" : "border border-line text-muted")
                }
              >
                {met[i] ? <Check size={14} strokeWidth={3.4} animate aria-hidden="true" /> : i + 1}
              </motion.span>
              <span className="grid gap-0.5 pt-0.5">
                <b className="font-display text-[1rem] leading-snug">
                  {met[i] && <span className="sr-only">Done: </span>}
                  {title}
                </b>
                <span className="text-[.88rem] leading-snug text-muted">{text}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** The mini tracker: the phases, a progress ring, and the first phase's topics to tick. */
export function TryItDemo({
  roadmap,
  slug,
  card,
  phases,
}: {
  roadmap: string;
  slug: string;
  card: string;
  phases: string[];
}) {
  const t = useTry();
  const still = useStill();
  const { topics, done, touched, toggle, reset } = t;
  const { count, complete, next } = progress(t);
  const pct = Math.round((count / topics.length) * 100);
  const rc = 2 * Math.PI * 26;

  return (
    <div className="grid gap-5 rounded-[24px] border border-line bg-surface p-5 shadow-[var(--shadow)] sm:p-6">
      {/* header: roadmap name and a "demo" label */}
      <div className="flex items-center justify-between gap-3">
        <div className="grid">
          <span className="eyebrow">Roadmap</span>
          <span className="font-display text-[1.15rem] font-bold">{roadmap}</span>
        </div>
        <span className="rounded-full bg-sunk px-3 py-1 text-[.75rem] font-semibold text-muted">Demo · not saved</span>
      </div>

      {/* the phases, in equal columns so every name fits; phase 1 turns green when its topics are all ticked */}
      <ol
        className="m-0 grid list-none p-0"
        style={{ gridTemplateColumns: `repeat(${phases.length}, minmax(0, 1fr))` }}
        aria-label="Phases"
      >
        {phases.map((p, i) => {
          const st = i === 0 ? (complete ? "done" : "current") : i === 1 && complete ? "current" : "next";
          return (
            <li key={p} className="relative grid justify-items-center gap-1.5 text-center">
              {i < phases.length - 1 && (
                <span
                  aria-hidden="true"
                  className={
                    "absolute top-[15px] right-[calc(-50%+22px)] left-[calc(50%+22px)] h-0.5 rounded-full transition-colors duration-300 " +
                    (i === 0 && complete
                      ? "bg-done"
                      : "bg-[repeating-linear-gradient(90deg,var(--line)_0_4px,transparent_4px_8px)]")
                  }
                />
              )}
              <motion.span
                initial={false}
                animate={{ scale: st === "next" ? 1 : 1.06 }}
                transition={POP}
                className={
                  "grid size-8 place-items-center rounded-full border-2 font-mono text-[.78rem] font-semibold transition-colors duration-300 " +
                  (st === "done"
                    ? "border-done bg-done text-bg"
                    : st === "current"
                      ? "border-route bg-route text-bg outline-2 outline-offset-2 outline-route/40"
                      : "border-dashed border-line text-muted")
                }
              >
                {st === "done" ? <Check size={13} strokeWidth={3.4} animate aria-hidden="true" /> : i + 1}
              </motion.span>
              <span
                className={"max-w-full truncate px-0.5 text-[.72rem] font-medium " + (st === "next" ? "text-muted" : "text-ink")}
              >
                {p}
                {st !== "next" && <span className="sr-only"> ({st === "done" ? "finished" : "current"})</span>}
              </span>
            </li>
          );
        })}
      </ol>

      {/* progress: the numbers count to their new value */}
      <div className="flex items-center gap-4 rounded-[16px] bg-bg p-4">
        <div className="pring !size-16" aria-hidden="true">
          <svg viewBox="0 0 64 64">
            <circle className="trk" cx="32" cy="32" r="26" fill="none" strokeWidth="7" />
            <circle
              className="val"
              cx="32"
              cy="32"
              r="26"
              fill="none"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={rc.toFixed(2)}
              strokeDashoffset={(rc * (1 - count / topics.length)).toFixed(2)}
            />
          </svg>
          <b>
            <Count value={pct} suffix="%" still={still} />
          </b>
        </div>
        <div className="grid gap-0.5" aria-hidden="true">
          <span className="font-display text-[1.08rem] font-semibold">
            <Count value={count} still={still} /> of {topics.length} topics done
          </span>
          <span className="text-[.88rem] text-muted">
            {complete ? (
              "Phase 1 finished. On to the next one!"
            ) : (
              <>
                Up next: <b className="font-semibold text-[#FF8A00]">{topics[next]}</b>
              </>
            )}
          </span>
        </div>
        {/* what a screen reader hears, without the in-between numbers of the count */}
        <p className="sr-only" aria-live="polite">
          {count} of {topics.length} topics done. {complete ? "Phase 1 finished." : `Up next: ${topics[next]}.`}
        </p>
      </div>

      {/* the topics, styled like the real tracker */}
      <div className={"card !m-0 !shadow-none transition-colors duration-300 " + (complete ? "complete" : "is-next")}>
        <div className="card-h">
          <h3>{card}</h3>
          <span className="cc mono">
            {count}/{topics.length}
          </span>
        </div>
        <div className="cbar">
          <i style={{ width: pct + "%" }} />
        </div>
        <div className="rows">
          {topics.map((topic, i) => (
            <label key={topic} className={"row" + (i === next ? " is-next" : "")}>
              <input type="checkbox" checked={done[i]} onChange={() => toggle(i)} />
              <span className="cb">
                <Check size={12} strokeWidth={3.4} animate={done[i]} aria-hidden="true" />
              </span>
              <span className="rl">{topic}</span>
            </label>
          ))}
        </div>
      </div>

      {complete ? (
        <motion.div
          initial={still ? false : { opacity: 0, y: 8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", stiffness: 320, damping: 22 }}
          className="grid gap-3 rounded-[16px] border border-done/35 bg-done-soft p-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center"
        >
          <span className="grid size-10 place-items-center rounded-full bg-done text-bg">
            <Check size={18} strokeWidth={3} animate aria-hidden="true" />
          </span>
          <div className="grid gap-2.5">
            <p className="m-0 font-semibold">That’s how it feels to finish a phase. Ready for the real one?</p>
            <div className="flex flex-wrap items-center gap-3">
              <AnimateIcon animateOnHover asChild>
                <Link href={`/roadmaps/${slug}`} className="btn primary !min-h-10">
                  Start the full roadmap <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </AnimateIcon>
              <button type="button" onClick={reset} className="link">
                Try again
              </button>
            </div>
          </div>
        </motion.div>
      ) : (
        <p className="m-0 flex items-center justify-center gap-1.5 text-center text-[.88rem] text-muted">
          {touched ? (
            <span>
              <b className="font-semibold text-ink">
                <Count value={topics.length - count} still={still} />
              </b>{" "}
              more to finish Phase 1
            </span>
          ) : (
            <>
              <motion.span
                aria-hidden="true"
                className="inline-block"
                animate={still ? undefined : { y: [0, -3, 0] }}
                transition={{ duration: 1.1, repeat: Infinity, ease: "easeInOut" }}
              >
                👆
              </motion.span>
              Tap a topic to tick it off
            </>
          )}
        </p>
      )}
    </div>
  );
}
