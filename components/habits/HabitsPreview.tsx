"use client";

import { motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Check } from "@/components/animate-ui/icons/check";
import { Count } from "@/components/home/HabitScene";
import { useIsClient } from "@/lib/useLocal";

/*
 * A small, non-interactive picture of the habit tracker, built from its own styles. While on screen it plays a day:
 * today's habits get ticked one by one, and the count, the bar, the month's ring and today's bar in the chart follow.
 * Then it starts again. Off screen it pauses; with reduced motion it shows the ticked day, still.
 */

const ROWS = [
  "😴 Wake up early",
  "💧 Drink 2 glasses of water",
  "🏋️ Light exercise",
  "📚 Programming study",
  "📖 Read 10–15 pages",
  "🎯 Plan tomorrow",
];
/** how many of the rows get ticked in the scene */
const TICKED = 4;
/** the days before today in the chart (share of habits done), then today's bar, which grows as habits are ticked */
const PAST = [0.5, 0.67, 0.83, 1, 0.67, 0.83, 1, 0.5, 0.83, 1, 1];
/** the month's ring: where it starts, and how much each tick adds */
const RING_FROM = 0.6;
const RING_STEP = 0.02;

/* The timing, in ms from the start of a round */
const TICK_AT = Array.from({ length: TICKED }, (_, i) => 700 + i * 650);
const LOOP = TICK_AT[TICKED - 1] + 4200;

const POP = { type: "spring", stiffness: 520, damping: 14 } as const;

export function HabitsPreview() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.3 });
  // the motion setting is only known in the browser: render as the server did until hydrated
  const reduce = useReducedMotion();
  const still = useIsClient() && reduce === true;
  const [ticks, setTicks] = useState(0);
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (still || !inView) return;
    let timers: ReturnType<typeof setTimeout>[] = [];
    const play = () => {
      timers = [
        setTimeout(() => {
          setRound((r) => r + 1);
          setTicks(0);
        }, 0),
        ...TICK_AT.map((ms, i) => setTimeout(() => setTicks(i + 1), ms)),
        setTimeout(play, LOOP),
      ];
    };
    play();
    return () => timers.forEach(clearTimeout);
  }, [inView, still]);

  const done = still ? TICKED : ticks;
  const ring = RING_FROM + done * RING_STEP;
  const rc = 2 * Math.PI * 27;
  const bars = [...PAST, done / ROWS.length];

  return (
    <div ref={ref} inert aria-hidden="true" className="select-none">
      <div className="grid gap-3 rounded-[22px] border border-line bg-bg p-4 shadow-[var(--shadow)]">
        <div className="box today !p-4">
          <div className="box-h">
            <h2 className="!text-[1.1rem]">Today</h2>
            <span className="meta">
              {/* keyed by round, so it starts again from 0 rather than counting back down */}
              <Count key={round} value={done} still={still} /> of {ROWS.length} done
            </span>
          </div>
          <div className="tbar">
            <i style={{ width: `${(done / ROWS.length) * 100}%`, transition: still ? "none" : undefined }} />
          </div>
          <div className="rows !grid-cols-1 sm:!grid-cols-2">
            {ROWS.map((name, i) => {
              const on = i < done;
              return (
                <label key={name} className={"row !min-h-10" + (i === done && i < TICKED ? " ring-1 ring-done/40" : "")}>
                  <input type="checkbox" checked={on} readOnly tabIndex={-1} />
                  <motion.span
                    className="cb"
                    initial={false}
                    animate={{ scale: on ? [1, 1.25, 1] : 1 }}
                    transition={still ? { duration: 0 } : { duration: 0.35 }}
                  >
                    <Check size={12} strokeWidth={3.4} animate={on && !still} aria-hidden="true" />
                  </motion.span>
                  <span className="rl !text-[.92rem]">{name}</span>
                </label>
              );
            })}
          </div>
        </div>
        <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
          <div className="flex items-center gap-3 rounded-[18px] border border-line bg-surface p-3.5">
            <div className="pring !size-14">
              <svg viewBox="0 0 64 64">
                <circle className="trk" cx="32" cy="32" r="27" fill="none" strokeWidth="7" />
                <circle
                  className="val"
                  cx="32"
                  cy="32"
                  r="27"
                  fill="none"
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={rc.toFixed(2)}
                  strokeDashoffset={(rc * (1 - ring)).toFixed(2)}
                />
              </svg>
              <b className="!text-[.75rem]">
                <Count key={round} value={Math.round(ring * 100)} suffix="%" still={still} />
              </b>
            </div>
            <div className="grid">
              <span className="eyebrow">This month</span>
              <span className="font-display font-semibold">Goal 540</span>
            </div>
          </div>
          <div className="grid content-end gap-2 rounded-[18px] border border-line bg-surface p-3.5">
            <span className="eyebrow">Daily progress</span>
            <div className="flex h-12 items-end gap-1">
              {bars.map((b, i) => {
                const today = i === bars.length - 1;
                return (
                  <motion.i
                    key={i}
                    initial={false}
                    animate={{ height: `${Math.max(b, today ? 0.06 : 0) * 100}%` }}
                    transition={still ? { duration: 0 } : POP}
                    className={
                      "block flex-1 rounded-[3px] " +
                      (b === 1 ? "bg-done" : today ? "bg-route outline-1 outline-offset-1 outline-ink/40" : "bg-route")
                    }
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
