"use client";

import { motion, useInView, useReducedMotion } from "motion/react";
import { createContext, use, useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { LinkIcon } from "@/components/animate-ui/icons/link";
import { PencilRuler } from "@/components/animate-ui/icons/pencil-ruler";
import { Route } from "@/components/animate-ui/icons/route";
import { Users } from "@/components/animate-ui/icons/users";
import { WandSparkles } from "@/components/animate-ui/icons/wand-sparkles";
import { Count } from "@/components/home/HabitScene";
import { useIsClient } from "@/lib/useLocal";

/*
 * The home page's "for teachers and creators" section (coming soon), animated like the habit section. A picture of
 * the creator's side (CreatorScene) plays a short scene on a loop while it's on screen, and the four feature cards
 * beside it (CreatorFeatures) light up in turn with the step that's playing:
 *   1. Draft it with AI: a course is described, and the AI drafts it.
 *   2. Make it yours: the phases appear one by one, then one gets renamed.
 *   3. Share it, free or paid: the price switches to paid, and the roadmap is shared.
 *   4. Follow your students: the class count and each student's progress fill in.
 * Then it starts again. With reduced motion it shows the finished picture, still.
 * <CreatorLoop> runs the scene and wraps both parts. The course and students are made up.
 */

const PROMPT = "A 6-week JavaScript course for beginners";
const COURSE = "JavaScript for beginners";
const PHASES = [
  { name: "JavaScript basics", topics: 8 },
  { name: "The DOM", topics: 6 },
  { name: "Async JavaScript", topics: 5 },
  { name: "Final project", topics: 3 },
];
/** the phase that gets renamed in step 2, and its new name */
const EDIT = { phase: 1, name: "Working with the DOM" };
const STUDENTS = [
  { name: "Ayesha", pct: 82 },
  { name: "Rafi", pct: 56 },
  { name: "Tanvir", pct: 31 },
];
const CLASS_SIZE = 38;

/* The timing, in ms from the start of a round */
const TYPE_START = 300;
const TYPE_STEP = 38;
const TYPE_END = TYPE_START + PROMPT.length * TYPE_STEP;
const DRAFTING = TYPE_END + 200;
const PHASE_AT = PHASES.map((_, i) => 2600 + i * 350);
const DRAFTED = PHASE_AT[PHASE_AT.length - 1] + 300;
const EDIT_AT = 4300;
const PAID_AT = 5500;
const SHARED_AT = 6100;
const STUDENTS_AT = 7200;
const STEP_AT = [0, 2500, 5100, 7000];
const LOOP = 10400;
const stepLength = (i: number) => (STEP_AT[i + 1] ?? LOOP) - STEP_AT[i];

const POP = { type: "spring", stiffness: 520, damping: 14 } as const;

const STEPS = [
  { Icon: WandSparkles, title: "Draft it with AI", text: "Describe your course and get a first draft in minutes." },
  { Icon: PencilRuler, title: "Make it yours", text: "Edit the phases and topics to match how you teach." },
  { Icon: LinkIcon, title: "Share it, free or paid", text: "One link for your whole class. Charge for it if you like." },
  { Icon: Users, title: "Follow your students", text: "See how far each of them has got." },
];

type Loop = {
  sceneRef: RefObject<HTMLDivElement | null>;
  still: boolean;
  /** which step is playing (-1: none, with reduced motion) */
  step: number;
  /** counts up each round, so the counters start again from 0 rather than counting back down */
  round: number;
  typed: number;
  ai: "idle" | "drafting" | "done";
  phases: number;
  edited: boolean;
  paid: boolean;
  shared: boolean;
  students: boolean;
};

const LoopContext = createContext<Loop | null>(null);

function useLoop() {
  const loop = use(LoopContext);
  if (!loop) throw new Error("CreatorScene and CreatorFeatures go inside <CreatorLoop>");
  return loop;
}

export function CreatorLoop({ className, children }: { className?: string; children: ReactNode }) {
  const sceneRef = useRef<HTMLDivElement>(null);
  // the picture plays as soon as a little of it shows; off screen it pauses, and starts afresh on return
  const inView = useInView(sceneRef, { amount: 0.15 });
  // the motion setting is only known in the browser: render as the server did until hydrated
  const reduce = useReducedMotion();
  const still = useIsClient() && reduce === true;

  const [step, setStep] = useState(0);
  const [round, setRound] = useState(0);
  const [typed, setTyped] = useState(0);
  const [ai, setAi] = useState<Loop["ai"]>("idle");
  const [phases, setPhases] = useState(0);
  const [edited, setEdited] = useState(false);
  const [paid, setPaid] = useState(false);
  const [shared, setShared] = useState(false);
  const [students, setStudents] = useState(false);

  useEffect(() => {
    if (still || !inView) return;
    let timers: ReturnType<typeof setTimeout>[] = [];
    const play = () => {
      timers = [
        setTimeout(() => {
          setRound((r) => r + 1);
          setTyped(0);
          setAi("idle");
          setPhases(0);
          setEdited(false);
          setPaid(false);
          setShared(false);
          setStudents(false);
        }, 0),
        ...STEP_AT.map((ms, i) => setTimeout(() => setStep(i), ms)),
        ...Array.from(PROMPT, (_, i) => setTimeout(() => setTyped(i + 1), TYPE_START + i * TYPE_STEP)),
        setTimeout(() => setAi("drafting"), DRAFTING),
        ...PHASE_AT.map((ms, i) => setTimeout(() => setPhases(i + 1), ms)),
        setTimeout(() => setAi("done"), DRAFTED),
        setTimeout(() => setEdited(true), EDIT_AT),
        setTimeout(() => setPaid(true), PAID_AT),
        setTimeout(() => setShared(true), SHARED_AT),
        setTimeout(() => setStudents(true), STUDENTS_AT),
        setTimeout(play, LOOP),
      ];
    };
    play();
    return () => timers.forEach(clearTimeout);
  }, [inView, still]);

  const loop: Loop = still
    ? {
        sceneRef,
        still,
        step: -1,
        round,
        typed: PROMPT.length,
        ai: "done",
        phases: PHASES.length,
        edited: true,
        paid: true,
        shared: true,
        students: true,
      }
    : { sceneRef, still, step, round, typed, ai, phases, edited, paid, shared, students };

  return (
    <LoopContext value={loop}>
      <div className={className}>{children}</div>
    </LoopContext>
  );
}

/** The four features, as cards that light up in turn with the step playing in the picture. */
export function CreatorFeatures() {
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
              (on ? "border-warm/55 bg-[rgba(242,164,98,.07)]" : "border-line bg-bg/40")
            }
          >
            <motion.span
              initial={false}
              animate={{ scale: on ? 1.08 : 1 }}
              transition={POP}
              className={
                "grid size-9 place-items-center rounded-[10px] transition-colors duration-500 " +
                (on ? "bg-warm text-bg" : "bg-[rgba(242,164,98,.14)] text-warm")
              }
            >
              <Icon size={18} strokeWidth={2} aria-hidden="true" animate={on} />
            </motion.span>
            <b className="font-display text-[.98rem] leading-snug">{title}</b>
            <span className="text-[.86rem] leading-snug text-muted max-sm:hidden">{text}</span>
            {/* how long this step plays */}
            <span
              aria-hidden="true"
              className="absolute bottom-0 left-0 h-[3px] rounded-r-full bg-warm ease-linear"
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

/** The picture of the creator's side: the AI prompt, the drafted phases, sharing, and the class's progress. */
export function CreatorScene() {
  const { sceneRef, still, step, round, typed, ai, phases, edited, paid, shared, students } = useLoop();
  const typing = typed > 0 && typed < PROMPT.length;
  /* the part of the picture the playing step is about gets a warm border, like its feature card */
  const box = (on: boolean) =>
    "rounded-xl border transition-colors duration-500 " +
    (on ? "border-warm/55 bg-[rgba(242,164,98,.06)]" : "border-line bg-surface/50");

  return (
    <div
      ref={sceneRef}
      aria-hidden="true"
      className="grid grid-cols-[minmax(0,1fr)] gap-3.5 rounded-[22px] border border-line bg-bg/70 p-4 select-none sm:p-5"
    >
      {/* the roadmap: its name, and whether it's shared yet */}
      <div className="flex items-center gap-3">
        <span className="grid size-10 flex-none place-items-center rounded-[12px] bg-[rgba(242,164,98,.14)] text-warm">
          <Route size={20} strokeWidth={2} animate={ai === "done" && step === 1} />
        </span>
        <span className="grid min-w-0 flex-1">
          <span className="font-mono text-[.66rem] tracking-[.12em] text-muted uppercase">Your roadmap</span>
          <b className="font-display text-[1.05rem] leading-tight">{COURSE}</b>
        </span>
        <motion.span
          key={shared ? "shared" : "draft"}
          initial={still || !shared ? false : { scale: 0.7 }}
          animate={{ scale: 1 }}
          transition={POP}
          className={
            "flex-none rounded-full px-2.5 py-1 text-[.72rem] font-semibold " +
            (shared ? "bg-done-soft text-done" : "bg-sunk text-muted")
          }
        >
          {shared ? "Shared" : "Draft"}
        </motion.span>
      </div>

      {/* the AI prompt, typed in */}
      <div className={"flex min-h-11 items-center gap-2.5 px-3 " + box(step === 0)}>
        <WandSparkles size={16} strokeWidth={2} className="flex-none text-warm" animate={ai === "drafting"} />
        <span className="min-w-0 flex-1 truncate text-[.85rem]">
          {typed === 0 ? (
            <span className="text-muted">Describe your course…</span>
          ) : (
            PROMPT.slice(0, typed)
          )}
          {typing && <span className="ml-px inline-block h-[1.05em] w-px translate-y-[.18em] animate-pulse bg-ink" />}
        </span>
        <span
          className={
            "flex-none rounded-lg px-2.5 py-1 text-[.74rem] font-semibold transition-colors duration-300 " +
            (ai === "done" ? "bg-done-soft text-done" : ai === "drafting" ? "bg-warm text-bg" : "bg-sunk text-muted")
          }
        >
          {ai === "done" ? "Drafted" : ai === "drafting" ? "Drafting…" : "Draft"}
        </span>
      </div>

      {/* the phases the AI drafts, each in its slot; then one gets renamed */}
      <ol className="m-0 grid list-none gap-1.5 p-0">
        {PHASES.map((p, i) => {
          const renamed = i === EDIT.phase && edited;
          const editing = renamed && step === 1;
          return (
            <li key={p.name} className="relative h-10">
              <span className="absolute inset-0 rounded-lg border border-dashed border-line/70" />
              {i < phases && (
                <motion.span
                  initial={still ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  className={
                    "absolute inset-0 flex items-center gap-3 rounded-lg border bg-surface px-3 transition-colors duration-300 " +
                    (editing ? "border-warm/60" : "border-line")
                  }
                >
                  <span className="grid size-6 flex-none place-items-center rounded-full bg-[rgba(242,164,98,.14)] font-mono text-[.72rem] font-semibold text-warm">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[.86rem] font-medium">
                    {renamed ? (
                      <motion.span
                        key="renamed"
                        initial={still ? false : { opacity: 0, x: -4 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="inline-block"
                      >
                        {EDIT.name}
                      </motion.span>
                    ) : (
                      p.name
                    )}
                  </span>
                  {editing && <PencilRuler size={14} strokeWidth={2} className="flex-none text-warm" animate />}
                  <span className="flex-none font-mono text-[.7rem] text-muted">{p.topics} topics</span>
                </motion.span>
              )}
            </li>
          );
        })}
      </ol>

      {/* sharing, and the class's progress */}
      <div className="grid gap-3 sm:grid-cols-[minmax(0,.85fr)_minmax(0,1.15fr)]">
        <div className={"grid content-start gap-2.5 p-3 " + box(step === 2)}>
          <span className="font-mono text-[.66rem] tracking-[.12em] text-muted uppercase">Share</span>
          <span className="relative grid grid-cols-2 rounded-lg bg-sunk p-0.5 text-[.78rem] font-semibold">
            <motion.span
              initial={false}
              animate={{ x: paid ? "100%" : "0%" }}
              transition={{ type: "spring", stiffness: 420, damping: 32 }}
              className="absolute inset-y-0.5 left-0.5 w-[calc(50%-2px)] rounded-md bg-surface"
            />
            <span className={"relative py-1 text-center transition-colors " + (paid ? "text-muted" : "text-ink")}>
              Free
            </span>
            <span className={"relative py-1 text-center transition-colors " + (paid ? "text-warm" : "text-muted")}>
              Paid
            </span>
          </span>
          <span
            className={
              "flex items-center gap-1.5 text-[.76rem] transition-colors duration-300 " +
              (shared ? "text-done" : "text-muted")
            }
          >
            <LinkIcon size={13} strokeWidth={2.2} className="flex-none" animate={shared && step === 2} />
            <span className="truncate">{shared ? "Link sent to your class" : "Get a link to share"}</span>
          </span>
        </div>

        <div className={"grid content-start gap-2 p-3 " + box(step === 3)}>
          <span className="flex items-baseline justify-between gap-2">
            <span className="font-mono text-[.66rem] tracking-[.12em] text-muted uppercase">Students</span>
            <b className="font-display text-[.95rem]">
              <Count key={round} value={students ? CLASS_SIZE : 0} still={still} />
            </b>
          </span>
          {STUDENTS.map((s) => (
            <span key={s.name} className="grid grid-cols-[auto_3.6rem_minmax(0,1fr)_2.2rem] items-center gap-2">
              <span className="grid size-6 place-items-center rounded-full bg-route-soft font-display text-[.66rem] font-bold text-route">
                {s.name[0]}
              </span>
              <span className="truncate text-[.76rem] font-medium">{s.name}</span>
              <span className="h-1.5 overflow-hidden rounded-full bg-sunk">
                <span
                  className="block h-full rounded-full bg-done ease-out"
                  style={{
                    width: students ? `${s.pct}%` : "0%",
                    transitionProperty: "width",
                    // about as long as the percentage takes to count up
                    transitionDuration: students && !still ? "800ms" : "0ms",
                  }}
                />
              </span>
              <span className="text-right font-mono text-[.68rem] text-muted">
                <Count key={round} value={students ? s.pct : 0} suffix="%" still={still} />
              </span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
