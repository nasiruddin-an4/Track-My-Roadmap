"use client";

import { motion, useInView, useReducedMotion, useSpring, useTransform } from "motion/react";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Calendar } from "@/components/animate-ui/icons/calendar";
import { Check } from "@/components/animate-ui/icons/check";
import { Flame } from "@/components/animate-ui/icons/flame";
import { Gauge } from "@/components/animate-ui/icons/gauge";
import { useIsClient } from "@/lib/useLocal";

/*
 * The home page's habit tracker section, animated. A picture of the tracker (HabitScene) plays a
 * short scene on a loop while it's on screen, in four steps, and the four feature cards beside it
 * (HabitFeatures) light up in turn with the step that's playing:
 *   1. See your month: the month fills in day by day from the 1st, the counts following.
 *   2. Tick off today: today's habits get ticked, first to last; today's square lights up.
 *   3. Keep your streak: the streak is up by one (once half the list is done, the tracker's rule).
 *   4. Mood & motivation: today's mood and motivation get picked.
 * Then it starts again. With reduced motion it shows the finished day, still.
 * <HabitLoop> runs the scene and wraps both parts.
 */

/** How many of the 4 habits were done on each earlier day this month. */
const PAST = [
  4, 3, 0, 4, 4, 1, 2, 4, 4, 3, 0, 1, 4, 4, 2, 4, 1, 4, 3, 4, 2, 4, 4, 3, 4, 4,
  4, 3,
];
const HABITS = [
  "😴 Wake up early",
  "💧 Drink 2 glasses of water",
  "📚 Programming study",
  "📖 Read 10 pages",
];
/* the tracker's own scales; the scene picks the 4th face of each */
const FEELINGS = [
  { label: "Mood", faces: ["😞", "😕", "😐", "🙂", "😄"], picked: "bg-route-soft outline-route/70" },
  { label: "Motivation", faces: ["🪫", "🥱", "😐", "💪", "🚀"], picked: "bg-[rgba(242,164,98,.16)] outline-warm/70" },
];
const PICK = 3;
const LEVEL = ["bg-sunk", "bg-done/30", "bg-done/60", "bg-done"];
/* the date's colour on each level of square: dark on the brightest green, light on the rest */
const LEVEL_TEXT = ["text-muted", "text-ink/85", "text-ink", "text-bg"];
const DAYS_IN_MONTH = 31;
/* habits done → how green the day's square is: 0 none, 1 some, 2 at least half, 3 all */
const levelOf = (n: number) => (n >= HABITS.length ? 3 : n >= HABITS.length / 2 ? 2 : n > 0 ? 1 : 0);
/* a day counts towards the streak when at least half the habits are done (the tracker's rule) */
const onTrack = (n: number) => n >= HABITS.length / 2;
const sum = (ns: number[]) => ns.reduce((a, b) => a + b, 0);

/* The scene's timing, in ms from the start of a round. */
const FILL_START = 300; // the 1st fills in…
const FILL_STEP = 75; // …then one day every FILL_STEP
const FILL_END = FILL_START + PAST.length * FILL_STEP;
const TICKS = [300, 900, 1500, 2100].map((ms) => FILL_END + ms); // today's habits
const PICKS = [4100, 4700].map((ms) => FILL_END + ms); // mood, then motivation
const LOOP = FILL_END + 6200; // then it starts again
/* when each step starts; the last runs to the end of the round */
const STEP_AT = [0, FILL_END, FILL_END + 2300, FILL_END + 3700];
const stepLength = (i: number) => (STEP_AT[i + 1] ?? LOOP) - STEP_AT[i];

/** The four steps, as feature cards. */
const STEPS = [
  { Icon: Calendar, title: "See your month", text: "Watch each day fill in, with a monthly goal." },
  { Icon: Check, title: "Tick off today", text: "Ready-made habits or your own, in a few seconds." },
  { Icon: Flame, title: "Keep your streak", text: "Days in a row add up, so you keep going." },
  { Icon: Gauge, title: "Mood & motivation", text: "Note how you feel, and spot what helps." },
];

/* the pop a square, circle or row gives when it lights up */
const POP = { type: "spring", stiffness: 520, damping: 14 } as const;

type Loop = {
  sceneRef: RefObject<HTMLDivElement | null>;
  inView: boolean;
  still: boolean;
  /** the step playing (0–3), or -1 before the first round and with reduced motion */
  step: number;
  /** earlier days filled in so far */
  filled: number;
  /** today's habits ticked */
  done: number;
  /** feelings picked: 0 none, 1 mood, 2 mood and motivation */
  picked: number;
};
const LoopContext = createContext<Loop | null>(null);
function useLoop() {
  const loop = useContext(LoopContext);
  if (!loop) throw new Error("HabitScene and HabitFeatures go inside <HabitLoop>");
  return loop;
}

/** Runs the scene, and wraps the feature cards and the picture so they share it. */
export function HabitLoop({ className, children }: { className?: string; children: ReactNode }) {
  const sceneRef = useRef<HTMLDivElement>(null);
  // the picture plays as soon as a little of it shows
  const inView = useInView(sceneRef, { amount: 0.15 });
  // the motion setting is only known in the browser: render as the server did until hydrated
  const reduce = useReducedMotion();
  const still = useIsClient() && reduce === true;
  const [step, setStep] = useState(-1);
  const [filled, setFilled] = useState(0);
  const [done, setDone] = useState(0);
  const [picked, setPicked] = useState(0);

  // while on screen, play the scene on a loop; off screen it pauses, and starts afresh on return
  useEffect(() => {
    if (still || !inView) return;
    let timers: ReturnType<typeof setTimeout>[] = [];
    const play = () => {
      timers = [
        setTimeout(() => {
          setFilled(0);
          setDone(0);
          setPicked(0);
        }, 0),
        ...STEP_AT.map((ms, i) => setTimeout(() => setStep(i), ms)),
        ...PAST.map((_, i) => setTimeout(() => setFilled(i + 1), FILL_START + i * FILL_STEP)),
        ...TICKS.map((ms, i) => setTimeout(() => setDone(i + 1), ms)),
        ...PICKS.map((ms, i) => setTimeout(() => setPicked(i + 1), ms)),
        setTimeout(play, LOOP),
      ];
    };
    play();
    return () => timers.forEach(clearTimeout);
  }, [inView, still]);

  const loop: Loop = still
    ? { sceneRef, inView, still, step: -1, filled: PAST.length, done: HABITS.length, picked: FEELINGS.length }
    : { sceneRef, inView, still, step, filled, done, picked };
  return (
    <LoopContext value={loop}>
      <div className={className}>{children}</div>
    </LoopContext>
  );
}

/** A number that counts smoothly to each new value, instead of jumping. */
export function Count({ value, still, suffix = "" }: { value: number; still: boolean; suffix?: string }) {
  const n = useSpring(value, { stiffness: 170, damping: 24, mass: 0.6 });
  const text = useTransform(n, (v) => Math.round(v) + suffix);
  useEffect(() => {
    if (still) n.jump(value);
    else n.set(value);
  }, [n, value, still]);
  return <motion.span className="tabular-nums">{text}</motion.span>;
}

/** The four feature cards. The one for the step playing lights up, its icon plays, and a bar
 * along its foot fills for as long as the step lasts. */
export function HabitFeatures() {
  const { step } = useLoop();
  return (
    <ul className="m-0 grid list-none grid-cols-2 gap-3 p-0">
      {STEPS.map(({ Icon, title, text }, i) => {
        const on = step === i;
        return (
          <li
            key={title}
            className={
              "relative grid content-start gap-2 overflow-hidden rounded-[16px] border p-3.5 transition-colors duration-500 sm:p-4 " +
              (on ? "border-done/60 bg-done-soft/40" : "border-line bg-bg/50")
            }
          >
            <motion.span
              initial={false}
              animate={{ scale: on ? 1.08 : 1 }}
              transition={POP}
              className={
                "grid size-9 place-items-center rounded-[10px] transition-colors duration-500 " +
                (on ? "bg-done text-bg" : "bg-done-soft text-done")
              }
            >
              <Icon size={18} strokeWidth={2} aria-hidden="true" animate={on} />
            </motion.span>
            <b className="font-display text-[.98rem] leading-snug">{title}</b>
            <span className="text-[.85rem] leading-snug text-muted max-sm:hidden">{text}</span>
            <span
              aria-hidden="true"
              className="absolute bottom-0 left-0 h-[3px] rounded-r-full bg-done ease-linear"
              style={{
                width: on ? "100%" : "0%",
                transitionProperty: "width",
                transitionDuration: on ? `${stepLength(i)}ms` : "0ms",
              }}
            />
          </li>
        );
      })}
    </ul>
  );
}

/** The picture of the tracker: today's list, the streak, and the month. */
export function HabitScene() {
  const { sceneRef, inView, still, step, filled: f, done: shown, picked } = useLoop();
  const reachedToday = f === PAST.length;
  const todayOnTrack = reachedToday && onTrack(shown);
  /* is day i (0 = the 1st) filled in and on track at this point of the scene? */
  const dayOn = (i: number) =>
    i < PAST.length ? i < f && onTrack(PAST[i]) : todayOnTrack;
  /* days in a row on track, ending today, or the last filled day before it */
  let streak = todayOnTrack ? 1 : 0;
  for (let i = f - 1; i >= 0 && onTrack(PAST[i]); i--) streak++;
  /* the month so far: the filled-in days, plus today once the fill has reached it */
  const sofar = reachedToday ? [...PAST, shown] : PAST.slice(0, f);
  const monthOnTrack = sofar.filter(onTrack).length;
  const perfect = sofar.filter((n) => n === HABITS.length).length;
  const habitsPct = sofar.length ? Math.round((sum(sofar) / (sofar.length * HABITS.length)) * 100) : 0;
  /* the card the playing step is about gets a green border, like its feature card */
  const card = (on: boolean) =>
    "rounded-[18px] border bg-surface p-4 transition-colors duration-500 sm:p-5 " +
    (on ? "border-done/50" : "border-line");

  return (
    <div ref={sceneRef} inert aria-hidden="true" className="grid content-center gap-3 select-none">
      <div className={"grid gap-3 " + card(step === 1 || step === 3)}>
        <div className="flex items-baseline justify-between gap-3">
          <b className="font-display text-[1.1rem]">Today</b>
          <span className="text-[.85rem] text-muted">
            <Count value={shown} still={still} /> of {HABITS.length} done
          </span>
        </div>
        <span className="block h-1.5 overflow-hidden rounded-full bg-sunk">
          <span
            className="block h-full rounded-full bg-done transition-[width] duration-500 ease-out"
            style={{ width: `${(shown / HABITS.length) * 100}%` }}
          />
        </span>
        <ul className="m-0 grid list-none gap-1.5 p-0 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          {HABITS.map((name, i) => {
            const on = i < shown;
            // the habit about to be ticked, once the month has filled in: outlined, like today's square
            const next = reachedToday && i === shown;
            return (
              <motion.li
                key={name}
                initial={false}
                animate={{ scale: on ? 1 : 0.97 }}
                transition={POP}
                className={
                  "flex min-h-10 min-w-0 items-center gap-2.5 rounded-[10px] border px-2.5 text-[.9rem] transition-colors duration-300 " +
                  (on ? "border-transparent bg-done-soft/70" : next ? "border-dashed border-done/50 bg-transparent" : "border-transparent bg-transparent")
                }
              >
                <motion.span
                  initial={false}
                  animate={{ scale: on ? 1 : 0.8 }}
                  transition={POP}
                  className={
                    "grid size-5 flex-none place-items-center rounded-[6px] border-[1.5px] transition-colors duration-300 " +
                    (on ? "border-done bg-done text-bg" : next ? "border-done/70 bg-transparent" : "border-muted/60 bg-transparent")
                  }
                >
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
                    <motion.path
                      d="M20 6 9 17l-5-5"
                      initial={false}
                      animate={{ pathLength: on ? 1 : 0, opacity: on ? 1 : 0 }}
                      transition={{ duration: still ? 0 : 0.3 }}
                    />
                  </svg>
                </motion.span>
                <span
                  className={
                    "truncate transition-colors duration-300 " +
                    (on ? "text-muted line-through decoration-muted/60" : "")
                  }
                >
                  {name}
                </span>
              </motion.li>
            );
          })}
        </ul>
        {/* today's mood and motivation, on the tracker's own scales */}
        <div className="flex flex-wrap gap-x-5 gap-y-2 border-t border-line pt-3">
          {FEELINGS.map(({ label, faces, picked: pickedStyle }, k) => {
            const set = picked > k;
            return (
              <div key={label} className="flex items-center gap-2">
                <span className="w-[4.6rem] text-[.8rem] text-muted">{label}</span>
                <span className="flex gap-0.5">
                  {faces.map((face, j) => {
                    const chosen = set && j === PICK;
                    return (
                      <motion.span
                        key={j}
                        initial={false}
                        animate={{ scale: chosen ? 1.14 : 1, opacity: set && !chosen ? 0.35 : 1 }}
                        transition={POP}
                        className={
                          "grid size-7 place-items-center rounded-full text-[.95rem] outline-1 transition-colors duration-300 " +
                          (chosen ? pickedStyle : "outline-transparent")
                        }
                      >
                        {face}
                      </motion.span>
                    );
                  })}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,.75fr)_minmax(0,1.25fr)] gap-3">
        <div className={"grid content-between gap-4 " + card(step === 2)}>
          <span className="grid gap-1.5">
            <span className="eyebrow">Streak</span>
            <span className="flex items-center gap-1.5">
              <b className="font-display text-[2.9rem] leading-none font-bold tracking-[-.04em]">
                <Count value={streak} still={still} />
              </b>
              {/* the flame jumps when today's ticks raise the streak, and again on its own step */}
              <motion.span
                key={reachedToday ? `${streak}-${step === 2}` : "fill"}
                initial={still ? false : { scale: 0.6, rotate: -12 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 380, damping: 14 }}
                className="grid text-highlight"
              >
                <Flame size={30} strokeWidth={2} animate={inView && !still} loop loopDelay={900} />
              </motion.span>
            </span>
            <span className="text-[.85rem] leading-tight text-muted">days in a row</span>
          </span>
          {/* the last seven days; the last one is today. Each pops in when the fill reaches it, and
              on the streak's own step they bounce once, left to right */}
          <span className="grid grid-cols-7 gap-1">
            {Array.from({ length: 7 }, (_, i) => {
              const on = dayOn(PAST.length - 6 + i);
              const isToday = i === 6;
              const wave = step === 2 && on;
              return (
                <motion.span
                  key={i}
                  initial={false}
                  animate={{ scale: wave ? [1, 1.3, 1] : on ? 1 : 0.82 }}
                  transition={wave ? { duration: 0.45, delay: i * 0.07 } : POP}
                  className={
                    "grid aspect-square max-w-6 place-items-center rounded-full transition-colors duration-500 " +
                    (on ? "bg-done text-bg" : "bg-sunk") +
                    (isToday ? " outline-2 outline-offset-2 outline-done" : "")
                  }
                >
                  <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                    <motion.path
                      d="M20 6 9 17l-5-5"
                      initial={false}
                      animate={{ pathLength: on ? 1 : 0, opacity: on ? 1 : 0 }}
                      transition={{ duration: still ? 0 : 0.3 }}
                    />
                  </svg>
                </motion.span>
              );
            })}
          </span>
          {/* two of the tracker's own monthly numbers; they count along with the fill */}
          <dl className="m-0 grid gap-2 border-t border-line pt-3 text-[.82rem]">
            <div className="flex items-baseline justify-between gap-2">
              <dt className="min-w-0 truncate text-muted">Perfect days</dt>
              <dd className="m-0 font-display text-[1rem] font-semibold">
                <Count value={perfect} still={still} />
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <dt className="min-w-0 truncate text-muted">Habits done</dt>
              <dd className="m-0 font-display text-[1rem] font-semibold">
                <Count value={habitsPct} still={still} suffix="%" />
              </dd>
            </div>
          </dl>
        </div>

        <div className={"grid content-start gap-3 " + card(step === 0)}>
          <div className="grid gap-1.5">
            <span className="eyebrow">This month</span>
            <span className="flex flex-wrap items-baseline gap-x-1.5">
              <b className="font-display text-[1.9rem] leading-none font-bold tracking-[-.03em]">
                <Count value={monthOnTrack} still={still} />
              </b>
              <span className="text-[.82rem] text-muted">
                / {PAST.length + 1} days on track
              </span>
            </span>
          </div>
          <div className="grid grid-cols-7 gap-1">
            {Array.from({ length: DAYS_IN_MONTH }, (_, i) => {
              const isToday = i === PAST.length;
              const level = i < PAST.length ? levelOf(PAST[i]) : isToday ? levelOf(shown) : -1;
              // a day lights up when the fill reaches it, with a little pop
              const lit = i < f || (isToday && reachedToday);
              return (
                <motion.span
                  key={i}
                  initial={false}
                  animate={{ scale: lit || level < 0 ? 1 : 0.86 }}
                  transition={POP}
                  className={
                    "grid aspect-square place-items-center rounded-[5px] text-[9px] leading-none font-semibold tabular-nums transition-colors duration-300 sm:text-[11px] " +
                    (level < 0
                      ? "border border-dashed border-line text-muted/60"
                      : lit
                        ? LEVEL[level] + " " + LEVEL_TEXT[level]
                        : "bg-sunk/50 text-muted/70") +
                    (isToday ? " outline-2 outline-offset-1 outline-done" : "")
                  }
                >
                  {i + 1}
                </motion.span>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
