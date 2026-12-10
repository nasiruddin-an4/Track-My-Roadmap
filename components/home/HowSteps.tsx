"use client";

import { motion, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Flame } from "@/components/animate-ui/icons/flame";
import { Count } from "@/components/home/HabitScene";
import { useIsClient } from "@/lib/useLocal";

/*
 * "How it works": three steps on a route. While on screen it plays them in turn, on a loop:
 *   1. Pick your path: a highlight runs along the roadmap chips and settles on one.
 *   2. Tick what you learn: topics get ticked off one by one; "Up next" moves down.
 *   3. Show up every day: the week fills in, the streak counts up.
 * The step playing gets a tinted border. On wide screens (lg+) the steps sit side by side under a route that fills in
 * as each is reached; narrower, they stack, each number inside its card (beside the demo from md up).
 * With reduced motion everything shows finished, still.
 */

const STEPS = [
  {
    title: "Pick your path",
    text: "Choose what you want to become. Each roadmap goes from the basics to job-ready.",
    tint: "255 90 0",
  },
  {
    title: "Tick what you learn",
    text: "Learn a topic, tick it off. Your progress fills in, phase by phase.",
    tint: "124 149 255",
  },
  {
    title: "Show up every day",
    text: "Small daily habits add up. See your streak grow and your roadmap fill up.",
    tint: "67 211 153",
  },
];
const CHIPS = ["Frontend", "AI Engineer", "Android"];
const CHOSEN = 1;
const WEEK = ["M", "T", "W", "T", "F", "S", "S"];
const WEEK_DONE = 5;

/* The timing, in ms from the start of a round */
const CURSOR = [400, 900, 1400]; // step 1: the highlight visits each chip…
const PICK = 1900; // …and picks one
const STEP_AT = [0, 2800, 5600]; // when each step starts (the route fills in as it's reached)
const TICK = [3300, 3900, 4500]; // step 2: topics ticked
const DAY = Array.from({ length: WEEK_DONE }, (_, i) => 6000 + i * 280); // step 3: days ticked
const LOOP = 9800;

const POP = { type: "spring", stiffness: 520, damping: 14 } as const;

function Tick({ on, size = 10, still }: { on: boolean; size?: number; still: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <motion.path
        d="M20 6 9 17l-5-5"
        initial={false}
        animate={{ pathLength: on ? 1 : 0, opacity: on ? 1 : 0 }}
        transition={{ duration: still ? 0 : 0.3 }}
      />
    </svg>
  );
}

/**
 * @param more how many roadmaps there are besides the chips shown
 * @param phase the name of a real roadmap's first part, and `topics` its first topics
 */
export function HowSteps({ more, phase, topics }: { more: number; phase: string; topics: string[] }) {
  const ref = useRef<HTMLOListElement>(null);
  const inView = useInView(ref, { amount: 0.15 });
  // the motion setting is only known in the browser: render as the server did until hydrated
  const reduce = useReducedMotion();
  const still = useIsClient() && reduce === true;
  const list = topics.slice(0, 4);

  const [step, setStep] = useState(0);
  const [cursor, setCursor] = useState(-1);
  const [picked, setPicked] = useState(false);
  const [ticked, setTicked] = useState(0);
  const [days, setDays] = useState(0);

  // while on screen, play the steps on a loop; off screen it pauses, and starts afresh on return
  useEffect(() => {
    if (still || !inView) return;
    let timers: ReturnType<typeof setTimeout>[] = [];
    const play = () => {
      timers = [
        setTimeout(() => {
          setCursor(-1);
          setPicked(false);
          setTicked(0);
          setDays(0);
        }, 0),
        ...STEP_AT.map((ms, i) => setTimeout(() => setStep(i), ms)),
        ...CURSOR.map((ms, i) => setTimeout(() => setCursor(i), ms)),
        setTimeout(() => {
          setCursor(-1);
          setPicked(true);
        }, PICK),
        ...TICK.map((ms, i) => setTimeout(() => setTicked(i + 1), ms)),
        ...DAY.map((ms, i) => setTimeout(() => setDays(i + 1), ms)),
        setTimeout(play, LOOP),
      ];
    };
    play();
    return () => timers.forEach(clearTimeout);
  }, [inView, still]);

  const s = still
    ? {
        step: STEPS.length - 1,
        active: -1,
        cursor: -1,
        picked: true,
        ticked: TICK.length,
        days: WEEK_DONE,
      }
    : { step, active: step, cursor, picked, ticked, days };

  const demos: ReactNode[] = [
    // 1. pick your path
    <div key="path" className="grid w-full justify-items-center gap-3">
      <div className="flex flex-wrap justify-center gap-2">
        {CHIPS.map((c, i) => {
          const chosen = s.picked && i === CHOSEN;
          const looking = s.cursor === i;
          return (
            <motion.span
              key={c}
              initial={false}
              animate={{ scale: chosen || looking ? 1.06 : 1 }}
              transition={POP}
              className={
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[.82rem] font-semibold outline-1 transition-colors duration-200 " +
                (chosen
                  ? "bg-route text-bg outline-transparent"
                  : looking
                    ? "bg-route-soft text-ink outline-route/60"
                    : "bg-sunk text-muted outline-transparent")
              }
            >
              {chosen && <Tick on size={11} still={still} />}
              {c}
            </motion.span>
          );
        })}
        <span className="rounded-full bg-sunk px-3 py-1.5 text-[.82rem] font-semibold text-muted">+{more} more</span>
      </div>
      <span className="h-5 text-[.82rem] text-muted">
        {s.picked ? (
          <motion.span
            key="picked"
            initial={still ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-block"
          >
            Your route: <b className="font-semibold text-ink">{CHIPS[CHOSEN]}</b>
          </motion.span>
        ) : (
          "What do you want to become?"
        )}
      </span>
    </div>,

    // 2. tick what you learn
    <div key="tick" className="grid w-full max-w-[250px] gap-2.5 text-left text-[.86rem]">
      <div className="grid gap-2">
        <div className="flex items-baseline justify-between gap-2 text-[.75rem] text-muted">
          <span className="min-w-0 truncate">{phase}</span>
          <span className="tabular-nums">
            <Count value={s.ticked} still={still} />/{list.length}
          </span>
        </div>
        <span className="block h-1 overflow-hidden rounded-full bg-sunk">
          <span
            className="block h-full rounded-full bg-route transition-[width] duration-500 ease-out"
            style={{ width: `${(s.ticked / list.length) * 100}%` }}
          />
        </span>
      </div>
      <div className="grid gap-1">
        {list.map((t, i) => {
          const on = i < s.ticked;
          const next = i === s.ticked;
          return (
            <motion.span
              key={t}
              initial={false}
              animate={{ scale: on ? 1 : 0.98 }}
              transition={POP}
              className={
                "flex min-h-[26px] items-center gap-2.5 rounded-lg px-2 transition-colors duration-300 " +
                (next ? "bg-[rgba(255,90,0,.10)] font-medium" : "")
              }
            >
              <motion.span
                initial={false}
                animate={{ scale: on ? 1 : 0.85 }}
                transition={POP}
                className={
                  "grid size-[18px] flex-none place-items-center rounded-[5px] border-[1.5px] transition-colors duration-300 " +
                  (on ? "border-done bg-done text-bg" : "border-muted/70")
                }
              >
                <Tick on={on} still={still} />
              </motion.span>
              <span className={"min-w-0 truncate " + (on ? "text-muted line-through" : "")}>{t}</span>
              {next && (
                <span className="ml-auto flex-none font-mono text-[.6rem] tracking-wide text-[#FF8A00] uppercase">
                  Up next
                </span>
              )}
            </motion.span>
          );
        })}
      </div>
    </div>,

    // 3. show up every day
    <div key="week" className="grid w-full max-w-[250px] gap-3">
      {/* seven equal columns: the day boxes shrink to fit a narrow card */}
      <div className="grid grid-cols-7 gap-1.5">
        {WEEK.map((d, i) => {
          const on = i < s.days;
          return (
            <span key={i} className="grid min-w-0 justify-items-center gap-1">
              <motion.span
                initial={false}
                animate={{ scale: on ? 1 : 0.86 }}
                transition={POP}
                className={
                  "grid aspect-square w-full max-w-8 place-items-center rounded-lg border-[1.5px] transition-colors duration-300 " +
                  (on ? "border-done bg-done text-bg" : "border-dashed border-line")
                }
              >
                <Tick on={on} still={still} />
              </motion.span>
              <span className="font-mono text-[.62rem] text-muted">{d}</span>
            </span>
          );
        })}
      </div>
      <span className="inline-flex items-center justify-center gap-1.5 text-[.88rem] font-semibold text-done">
        <motion.span
          key={s.days === WEEK_DONE ? "lit" : "wait"}
          initial={still ? false : { scale: 0.6, rotate: -12 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: "spring", stiffness: 380, damping: 14 }}
          className="grid text-highlight"
        >
          <Flame size={16} aria-hidden="true" />
        </motion.span>
        <span>
          <Count value={s.days} still={still} />
          -day streak
        </span>
      </span>
    </div>,
  ];

  return (
    <ol ref={ref} className="relative m-0 mt-14 grid list-none gap-4 p-0 lg:grid-cols-3 lg:gap-5">
      {/* the route joining the step numbers (wide screens): dashed, filling in as each step is reached */}
      <span aria-hidden="true" className="absolute top-[27px] right-[16.7%] left-[16.7%] hidden h-0.5 lg:block">
        <span className="absolute inset-0 bg-[repeating-linear-gradient(90deg,var(--line)_0_6px,transparent_6px_12px)]" />
        <span
          className="absolute inset-0 rounded-full bg-[linear-gradient(90deg,#FF5A00,#7C95FF_50%,#43D399)] transition-[clip-path] duration-700 ease-out"
          style={{
            clipPath: `inset(0 ${100 - (s.step / (STEPS.length - 1)) * 100}% 0 0)`,
          }}
        />
      </span>
      {STEPS.map(({ title, text, tint }, i) => {
        const reached = s.step >= i;
        const active = s.active === i;
        const node = (
          <motion.span
            initial={false}
            animate={{ scale: active ? 1.08 : 1 }}
            transition={POP}
            className={
              "relative z-10 grid place-items-center rounded-full border-2 font-display font-bold ring-8 ring-bg transition-colors duration-500 " +
              (reached
                ? "border-transparent bg-[rgb(var(--tint))] text-bg"
                : "border-[rgb(var(--tint)/.5)] bg-bg text-[rgb(var(--tint))]")
            }
          >
            {i + 1}
          </motion.span>
        );
        return (
          <li
            key={title}
            style={{ "--tint": tint } as React.CSSProperties}
            className="grid justify-items-center gap-5 lg:grid-rows-[auto_1fr]"
          >
            {/* the big number on the route (wide screens) */}
            <span className="hidden lg:grid [&>span]:size-14 [&>span]:text-[1.35rem]">{node}</span>
            <article
              className={
                "grid w-full content-start gap-5 rounded-[22px] border p-4 transition-colors duration-500 sm:p-5 md:grid-cols-2 md:items-center lg:grid-cols-1 lg:items-stretch " +
                (active ? "border-[rgb(var(--tint)/.55)] bg-[rgb(var(--tint)/.05)]" : "border-line bg-surface/50")
              }
            >
              <div
                aria-hidden="true"
                className="grid h-[188px] place-items-center rounded-[16px] border border-line bg-bg/60 p-4 select-none"
              >
                {demos[i]}
              </div>
              <div className="grid gap-1.5 px-1 pb-1">
                <div className="flex items-center gap-2.5">
                  {/* the number, in the card (phones and tablets) */}
                  <span className="lg:hidden [&>span]:size-8 [&>span]:text-[.95rem] [&>span]:ring-0">{node}</span>
                  <span className="font-mono text-[.72rem] font-semibold tracking-[.12em] text-[rgb(var(--tint))] uppercase">
                    Step {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="m-0 font-display text-[1.3rem] font-bold tracking-[-.02em]">{title}</h3>
                <p className="m-0 text-[.95rem] text-muted text-pretty">{text}</p>
              </div>
            </article>
          </li>
        );
      })}
    </ol>
  );
}
