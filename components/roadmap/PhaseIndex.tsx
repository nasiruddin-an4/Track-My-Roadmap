"use client";

import { useEffect, useState } from "react";

export type IndexPhase = { num: number; title: string; topics: number };

/**
 * "On this route": the phases of a roadmap's overview as a jump list, the one being read highlighted as you scroll.
 * Each phase on the page has the id `p-<num>` (not `phase-<num>`, which PhaseLinkRedirect sends to the tracker).
 */
export function PhaseIndex({ phases }: { phases: IndexPhase[] }) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      // the last phase whose top has passed 40% down the screen
      const line = window.innerHeight * 0.4;
      let current = 0;
      for (const ph of phases) {
        const el = document.getElementById(`p-${ph.num}`);
        if (el && el.getBoundingClientRect().top <= line) current = ph.num;
      }
      setActive(current);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [phases]);

  return (
    <ol className="m-0 grid list-none gap-0.5 p-0">
      {phases.map((ph) => {
        const on = ph.num === active;
        const past = active > 0 && ph.num < active;
        return (
          <li key={ph.num}>
            <a href={`#p-${ph.num}`} aria-current={on ? "step" : undefined}
              className={"group grid grid-cols-[22px_minmax(0,1fr)_auto] items-center gap-2.5 rounded-[10px] px-2 py-1.5 text-[.86rem] transition-colors " +
                (on ? "bg-[rgb(var(--tint)/.12)] text-ink" : "text-muted hover:bg-sunk/70 hover:text-ink")}>
              <span className={"grid size-[22px] place-items-center rounded-full font-mono text-[.68rem] font-medium transition-colors " +
                (on ? "bg-[rgb(var(--tint))] text-[#0F172A]" : past ? "bg-[rgb(var(--tint)/.2)] text-[rgb(var(--tint))]" : "bg-sunk text-muted group-hover:text-ink")}>
                {ph.num}
              </span>
              <span className={"truncate " + (on ? "font-semibold" : "")}>{ph.title}</span>
              <span className="font-mono text-[.7rem] text-muted/80 tabular-nums">{ph.topics}</span>
            </a>
          </li>
        );
      })}
    </ol>
  );
}
