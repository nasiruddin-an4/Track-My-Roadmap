"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimateIcon } from "@animate-ui/react/icons";
import { ArrowRight } from "@/components/animate-ui/icons/arrow-right";
import { Search } from "@/components/animate-ui/icons/search";
import { type CoverCardRoadmap, RoadmapCoverCard } from "@/components/roadmap/RoadmapCoverCard";

export type RoadmapPreview = CoverCardRoadmap;

const CATEGORIES = [
  { label: "All", value: "all" },
  { label: "Career paths", value: "Career path" },
  { label: "Skills", value: "Skill" },
];
const PREVIEW_COUNT = 9;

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

  return (
    <div className="grid gap-6">
      <AnimateIcon animateOnHover asChild>
      <label className="flex h-12 items-center gap-3 rounded-xl border border-line bg-surface px-4 text-muted transition-colors focus-within:border-route">
        <Search size={17} aria-hidden="true" />
        <span className="vh">Search roadmaps</span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={`Search ${roadmaps.length} roadmaps`}
          className="h-full min-w-0 flex-1 bg-transparent text-[.98rem] text-ink outline-none placeholder:text-muted"
        />
      </label>
      </AnimateIcon>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" aria-label="Filter roadmaps by category">
          {CATEGORIES.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setCategory(item.value)}
              aria-pressed={category === item.value}
              className={"rounded-full px-3.5 py-1.5 text-[.86rem] font-semibold transition-colors " +
                (category === item.value
                  ? "bg-route text-bg"
                  : "bg-surface text-muted hover:text-ink")}
            >
              {item.label}
            </button>
          ))}
        </div>
        <AnimateIcon animateOnHover asChild>
          <Link href="/roadmaps" className="inline-flex items-center gap-1.5 text-[.9rem] font-semibold text-route hover:underline">
            All {roadmaps.length} roadmaps <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </AnimateIcon>
      </div>

      {shown.length ? (
        <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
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
