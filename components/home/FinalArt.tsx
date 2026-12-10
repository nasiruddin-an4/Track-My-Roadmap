"use client";

import Image from "next/image";
import { motion, useInView, useReducedMotion } from "motion/react";
import { useRef } from "react";
import { Check } from "@/components/animate-ui/icons/check";
import { Flame } from "@/components/animate-ui/icons/flame";
import { useIsClient } from "@/lib/useLocal";

/*
 * The picture beside the home page's final call: the app icon on a dashed ring, with the kind of ticks a learner
 * collects around it. When it scrolls into view the chips pop in one after another, then float gently. With reduced
 * motion they're simply there, still. Decorative: hidden from screen readers.
 */

type Chip = { kind: "topic" | "streak" | "phase" | "next"; text: string; at: string; bob: number };

const CHIPS: Chip[] = [
  { kind: "topic", text: "Variables", at: "top-[7%] left-0", bob: 3.4 },
  { kind: "streak", text: "12-day streak", at: "top-[24%] right-0", bob: 4 },
  { kind: "phase", text: "Phase 1 finished", at: "bottom-[24%] left-0", bob: 3.7 },
  { kind: "next", text: "Loops", at: "bottom-[6%] right-[4%]", bob: 4.3 },
];

export function FinalArt() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.4 });
  // the motion setting is only known in the browser: render as the server did until hydrated
  const reduce = useReducedMotion();
  const still = useIsClient() && reduce === true;
  const shown = inView || still;

  return (
    <div ref={ref} aria-hidden="true" className="relative mx-auto aspect-[5/4] w-full max-w-[420px] select-none">
      {/* the ring the ticks sit on */}
      <span className="absolute inset-x-[14%] inset-y-[4%] rounded-full border border-dashed border-line" />
      <motion.span
        initial={false}
        animate={shown ? { scale: 1, rotate: 0 } : { scale: 0.92, rotate: -4 }}
        transition={still ? { duration: 0 } : { type: "spring", stiffness: 220, damping: 16 }}
        className="absolute inset-0 m-auto block size-[40%]"
      >
        <Image src="/brand/icon-560.png" alt="" width={560} height={560} sizes="170px" className="size-full" />
      </motion.span>

      {CHIPS.map((c, i) => (
        <motion.span
          key={c.kind}
          initial={false}
          animate={shown ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.6 }}
          transition={still ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 18, delay: 0.25 + i * 0.32 }}
          className={"absolute " + c.at}
        >
          {/* a gentle float, each chip at its own pace */}
          <motion.span
            animate={still ? { y: 0 } : { y: [0, -5, 0] }}
            transition={still ? { duration: 0 } : { duration: c.bob, repeat: Infinity, ease: "easeInOut" }}
            className="flex items-center gap-2 rounded-full border border-line bg-surface py-1.5 pr-3.5 pl-1.5 text-[.84rem] font-semibold whitespace-nowrap shadow-[var(--shadow-sm)]"
          >
            <ChipIcon kind={c.kind} on={shown && !still} />
            {c.kind === "next" ? (
              <>
                <span className="font-mono text-[.66rem] tracking-wide text-[#FF8A00] uppercase">Up next</span>
                {c.text}
              </>
            ) : (
              c.text
            )}
          </motion.span>
        </motion.span>
      ))}
    </div>
  );
}

function ChipIcon({ kind, on }: { kind: Chip["kind"]; on: boolean }) {
  if (kind === "streak")
    return (
      <span className="grid size-6 place-items-center rounded-full bg-[rgba(255,90,0,.14)] text-highlight">
        <Flame size={14} strokeWidth={2.2} animate={on} />
      </span>
    );
  if (kind === "next")
    return <span className="size-6 rounded-full border-[1.5px] border-dashed border-[#FF8A00]/70" />;
  // a ticked topic (square, like the tracker's boxes) or a finished phase (round)
  return (
    <span
      className={
        "grid size-6 place-items-center bg-done text-bg " + (kind === "topic" ? "rounded-[7px]" : "rounded-full")
      }
    >
      <Check size={13} strokeWidth={3.4} animate={on} />
    </span>
  );
}
