"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { AnimateIcon } from "@animate-ui/react/icons";
import { ArrowRight } from "@/components/animate-ui/icons/arrow-right";
import { Search } from "@/components/animate-ui/icons/search";
import { type CoverCardRoadmap, RoadmapCoverCard } from "@/components/roadmap/RoadmapCoverCard";
import { useIsClient } from "@/lib/useLocal";

export type RoadmapPreview = CoverCardRoadmap;

const CATEGORIES = [
  { label: "All", value: "all" },
  { label: "Career paths", value: "Career path" },
  { label: "Skills", value: "Skill" },
];
const PREVIEW_COUNT = 9;
/* the search box's typed hint: ms per letter typed and deleted, and how long a finished name stays */
const TYPE_MS = 75;
const DELETE_MS = 35;
const HOLD_MS = 1700;

export function RoadmapFinder({ roadmaps }: { roadmaps: RoadmapPreview[] }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const matches = useMemo(() => {
    const term = query.trim().toLowerCase();
    return roadmaps.filter((roadmap) =>
      (category === "all" || roadmap.category === category) &&
      (!term || `${roadmap.title} ${roadmap.tagline}`.toLowerCase().includes(term)),
    );
  }, [category, query, roadmaps]);
  const shown = matches.slice(0, PREVIEW_COUNT);
  // names the search box types out: career paths and skills, taking turns
  const hints = useMemo(() => {
    const careers = roadmaps.filter((r) => r.category === "Career path").slice(0, 4);
    const skills = roadmaps.filter((r) => r.category === "Skill").slice(0, 4);
    return careers.flatMap((c, i) => [c, skills[i]]).filter((r): r is RoadmapPreview => !!r).map((r) => r.title);
  }, [roadmaps]);
  const reduce = useReducedMotion();
  const typing = !(useIsClient() && reduce === true) && hints.length > 1;

  return (
    <div className="grid gap-6">
      {/* one row on wide screens: the search box, the category filter, and the way to every roadmap.
          Narrower, the search box takes its own row and the other two share the next */}
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-3 lg:flex-nowrap">
        <AnimateIcon animateOnHover asChild>
          <label className="flex h-12 w-full min-w-0 items-center gap-3 rounded-xl border border-line bg-surface px-4 text-muted transition-colors focus-within:border-route lg:w-auto lg:flex-1">
            <Search size={17} aria-hidden="true" />
            <span className="vh">Search roadmaps</span>
            <span className="relative flex h-full min-w-0 flex-1 items-center">
              {/* the placeholder shows once the box is focused; until then, the typed hint takes its place */}
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={`Search ${roadmaps.length} roadmaps`}
                className={"peer h-full w-full bg-transparent text-[.98rem] text-ink outline-none " +
                  (typing ? "placeholder:text-transparent focus:placeholder:text-muted" : "placeholder:text-muted")}
              />
              {typing && <TypedHint words={hints} />}
            </span>
          </label>
        </AnimateIcon>
        <div className="flex flex-none gap-2" role="group" aria-label="Filter roadmaps by category">
          {CATEGORIES.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setCategory(item.value)}
              aria-pressed={category === item.value}
              className={"h-10 rounded-md px-4 text-[.88rem] font-semibold whitespace-nowrap transition-colors " +
                (category === item.value
                  ? "bg-route text-bg"
                  : "bg-surface text-muted hover:text-ink")}
            >
              {item.label}
            </button>
          ))}
        </div>
        <AnimateIcon animateOnHover asChild>
          <Link href="/roadmaps" className="ml-auto inline-flex flex-none items-center gap-1.5 text-[.9rem] font-semibold whitespace-nowrap text-route hover:underline">
            All {roadmaps.length} roadmaps <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </AnimateIcon>
      </div>

      {shown.length ? (
        <ul className="m-0 grid list-none gap-7 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((roadmap) => (
            <li key={roadmap.slug}><RoadmapCoverCard rm={roadmap} /></li>
          ))}
        </ul>
      ) : (
        <p className="m-0 rounded-xl border border-line bg-surface px-4 py-6 text-center text-muted">
          No roadmaps match “{query}”.
        </p>
      )}
      {matches.length > PREVIEW_COUNT && (
        <p className="m-0 text-center text-sm text-muted">
          Showing {PREVIEW_COUNT} of {matches.length}.{" "}
          <Link href="/roadmaps" className="font-semibold text-route hover:underline">Browse all roadmaps</Link>
        </p>
      )}
    </div>
  );
}

/**
 * "Search " and then a roadmap's name, typed out letter by letter, held, deleted, and on to the next, with a
 * blinking caret. Drawn over the empty search box; it gives way as soon as the box is focused or has text, and
 * pauses while off screen.
 */
function TypedHint({ words }: { words: string[] }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref);
  const [text, setText] = useState(words[0]);
  // where the typing is, kept across pauses so it carries on from the same letter
  const at = useRef({ word: 0, len: words[0].length, deleting: true });

  useEffect(() => {
    if (!inView) return;
    let timer = 0;
    const step = () => {
      const s = at.current;
      if (s.deleting && s.len === 0) {
        s.deleting = false;
        s.word = (s.word + 1) % words.length;
        timer = window.setTimeout(step, TYPE_MS * 4);
        return;
      }
      const word = words[s.word];
      if (!s.deleting && s.len === word.length) {
        s.deleting = true;
        timer = window.setTimeout(step, HOLD_MS);
        return;
      }
      s.len += s.deleting ? -1 : 1;
      setText(word.slice(0, s.len));
      timer = window.setTimeout(step, s.deleting ? DELETE_MS : TYPE_MS);
    };
    timer = window.setTimeout(step, HOLD_MS);
    return () => window.clearTimeout(timer);
  }, [inView, words]);

  return (
    <span ref={ref} aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex items-center overflow-hidden text-[.98rem] whitespace-nowrap text-muted peer-focus:hidden peer-[:not(:placeholder-shown)]:hidden">
      Search&nbsp;<span className="text-ink/75">{text}</span>
      <motion.span className="ml-0.5 h-[1.15em] w-0.5 flex-none rounded-full bg-route"
        animate={{ opacity: [1, 1, 0, 0] }} transition={{ duration: 1, times: [0, 0.5, 0.5, 1], repeat: Infinity }} />
    </span>
  );
}
