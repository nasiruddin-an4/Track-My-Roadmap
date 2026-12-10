"use client";

import Link from "next/link";
import { useDeferredValue, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AnimateIcon } from "@animate-ui/react/icons";
import { Sparkles } from "@/components/animate-ui/icons/sparkles";
import { Arrow, Close, Search } from "@/components/icons";
import { keyHash } from "@/lib/roadmap";
import { TypeGlyph } from "@/components/roadmap/FeaturedRoadmapCard";
import { RoadmapCoverCard, type CoverCardRoadmap } from "@/components/roadmap/RoadmapCoverCard";
import { AiTutorButton } from "@/components/ai/AiTutorButton";
import { CAREER_GROUPS, SKILL_GROUPS, type RoadmapGroup } from "@/content/roadmaps/groups";
import { AiSuggestPanel, useAiSuggest } from "./AiSuggest";

export type BrowseRoadmap = CoverCardRoadmap & {
  years?: string;
  /** Phase titles, so a search for "React" or "Docker" finds the roadmaps that teach it. */
  keywords: string;
  localKey: string;
  /** Hashed progress units (see progressUnits) for the on-device progress bar. */
  units: string[][];
};
export type ComingSoon = { title: string; tagline: string; category: string };

type Filter = "all" | "Career path" | "Skill";
type Sort = "featured" | "az" | "short" | "long";

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "Career path", label: "Career paths" },
  { value: "Skill", label: "Skills" },
];
const SORTS: { value: Sort; label: string }[] = [
  { value: "featured", label: "Recommended" },
  { value: "az", label: "A – Z" },
  { value: "short", label: "Shortest first" },
  { value: "long", label: "Most in-depth" },
];

export function RoadmapBrowser({ roadmaps, comingSoon, heading }: { roadmaps: BrowseRoadmap[]; comingSoon: ComingSoon[]; /** The page title, shown on the same line as search and filters. */ heading?: React.ReactNode }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [sort, setSort] = useState<Sort>("featured");
  const term = useDeferredValue(query.trim().toLowerCase());
  const inputRef = useRef<HTMLInputElement>(null);
  const progress = useAllProgress(roadmaps);

  // "/" jumps to search, like on most docs sites.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const counts = useMemo(() => ({
    all: roadmaps.length,
    "Career path": roadmaps.filter((r) => r.category === "Career path").length,
    Skill: roadmaps.filter((r) => r.category === "Skill").length,
  }), [roadmaps]);

  const results = useMemo(() => {
    const words = term.split(/\s+/).filter(Boolean);
    const list = roadmaps.filter((r) => {
      if (filter !== "all" && r.category !== filter) return false;
      if (!words.length) return true;
      const hay = `${r.title} ${r.tagline} ${r.keywords}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
    // A title match is what people usually mean, so it goes first.
    const titleHit = (r: BrowseRoadmap) => (words.length && words.every((w) => r.title.toLowerCase().includes(w)) ? 0 : 1);
    const by: Record<Sort, (a: BrowseRoadmap, b: BrowseRoadmap) => number> = {
      featured: () => 0,
      az: (a, b) => a.title.localeCompare(b.title),
      short: (a, b) => a.topics - b.topics,
      long: (a, b) => b.topics - a.topics,
    };
    return [...list].sort((a, b) => titleHit(a) - titleHit(b) || by[sort](a, b));
  }, [roadmaps, term, filter, sort]);

  const browsing = !term && filter === "all" && sort === "featured";
  const inProgress = useMemo(
    () => roadmaps.filter((r) => progress[r.slug] != null).sort((a, b) => (progress[b.slug] ?? 0) - (progress[a.slug] ?? 0)),
    [roadmaps, progress],
  );
  // "Ask AI": the AI Tutor answers right here with the roadmaps that fit the search (see AiSuggest.tsx)
  const { ai, ask, close } = useAiSuggest(roadmaps);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const [aiHint, setAiHint] = useState(false);
  const askAi = () => {
    const q = query.trim();
    if (!q) {
      // nothing typed yet: take them to the search box and say what to do
      toolbarRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      inputRef.current?.focus({ preventScroll: true });
      setAiHint(true);
      return;
    }
    setAiHint(false);
    void ask(q, `I searched the roadmaps for "${q}". Which roadmaps fit what I'm looking for?`);
  };
  const reset = () => { setQuery(""); setFilter("all"); setSort("featured"); inputRef.current?.focus(); };

  return (
    <div className="grid gap-10 pb-16">
      {/* toolbar */}
      <div ref={toolbarRef} className="relative -mx-4 border-b border-line/60 bg-bg/90 px-4 py-3 sm:mx-0 sm:rounded-2xl sm:border sm:px-2.5">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-2.5 md:grid-cols-[minmax(0,1fr)_auto] md:items-center lg:grid-cols-[auto_minmax(0,1fr)_auto]">
          {heading && (
            <h1 className="m-0 font-display text-[clamp(1.5rem,2.4vw,1.85rem)] leading-tight font-bold tracking-[-.03em] whitespace-nowrap md:col-span-2 lg:col-span-1 lg:pr-2 lg:pl-1.5">
              {heading}
            </h1>
          )}
          <label className="flex h-10 items-center gap-2.5 rounded-xl border border-line bg-surface px-3.5 text-muted transition-colors focus-within:border-route">
            <Search />
            <span className="vh">Search roadmaps</span>
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => { setQuery(e.target.value); setAiHint(false); }}
              onKeyDown={(e) => {
                if (e.key === "Escape" && query) { e.preventDefault(); setQuery(""); }
                // nothing matches: Enter asks the AI instead
                if (e.key === "Enter" && query.trim() && !results.length) { e.preventDefault(); askAi(); }
              }}
              placeholder={aiHint ? "Type what you want to learn, then press Ask AI" : "Search roles, skills or topics — e.g. React, Docker"}
              className="h-full min-w-0 flex-1 bg-transparent text-[.98rem] text-ink outline-none placeholder:text-muted/80 [&::-webkit-search-cancel-button]:hidden"
            />
            {query ? (
              <button type="button" onClick={() => { setQuery(""); inputRef.current?.focus(); }} aria-label="Clear search"
                className="grid size-7 place-items-center rounded-lg text-muted hover:bg-sunk hover:text-ink">
                <Close size={14} />
              </button>
            ) : null}
            <AnimateIcon animateOnHover asChild>
              <button type="button" onClick={askAi} title="Can’t find it? Ask the AI"
                className={"-mr-2 inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-highlight/12 px-2.5 text-[.84rem] font-semibold text-[#FF8A4C] ring-1 ring-highlight/30 transition hover:bg-highlight/20 hover:text-[#FFA36E] " + (aiHint ? "motion-safe:animate-pulse" : "")}>
                <Sparkles size={15} aria-hidden="true" />
                Ask AI
              </button>
            </AnimateIcon>
          </label>

          <div className="flex items-center justify-between gap-2">
            <div role="group" aria-label="Filter by type" className="flex min-w-0 gap-1 overflow-x-auto rounded-xl bg-surface p-1 ring-1 ring-line">
              {FILTERS.map((f) => (
                <button key={f.value} type="button" onClick={() => setFilter(f.value)} aria-pressed={filter === f.value}
                  className={"flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[.86rem] font-semibold whitespace-nowrap transition-colors " +
                    (filter === f.value ? "bg-route text-route-ink" : "text-muted hover:bg-sunk hover:text-ink")}>
                  {f.label}
                  <span className={"hidden font-mono text-[.72rem] sm:inline " + (filter === f.value ? "text-route-ink/70" : "text-muted/80")}>{counts[f.value]}</span>
                </button>
              ))}
            </div>
            <label className="relative shrink-0">
              <span className="vh">Sort roadmaps</span>
              <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}
                className="h-10 cursor-pointer appearance-none rounded-xl border border-line bg-surface pr-8 pl-3 text-[.86rem] font-semibold text-ink outline-none focus:border-route">
                {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
              <svg className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-muted" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
            </label>
          </div>
        </div>
        {/* the app's one floating AI button (opens the AI Tutor chat) */}
        <AiTutorButton />
      </div>

      <p className="vh" aria-live="polite">{results.length} roadmaps shown</p>

      {ai && <AiSuggestPanel ai={ai} roadmaps={roadmaps} progress={progress} onClose={close} onRetry={() => void ask(ai.label, ai.question)} />}

      {browsing ? (
        <>
          {inProgress.length > 0 && (
            <Section title="Continue where you left off" note="Progress saved on this device">
              <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
                {inProgress.slice(0, 6).map((r) => <li key={r.slug}><ResumeCard rm={r} pct={progress[r.slug] ?? 0} /></li>)}
              </ul>
            </Section>
          )}

          <Section title="Not sure where to start?" note="Our most complete roadmaps — a good first pick" icon={<StarGlyph />} tone="highlight">
            <ul className="m-0 grid list-none gap-7 p-0 sm:grid-cols-2 lg:grid-cols-3 [&>li]:min-w-0">
              {roadmaps.filter((r) => r.featured).map((r) => (
                <li key={r.slug}><RoadmapCoverCard rm={r} pct={progress[r.slug]} /></li>
              ))}
            </ul>
          </Section>

          <Section id="career-paths" title="Career paths" count={counts["Career path"]} note="Whole roles, from first steps to job-ready" icon={<TypeGlyph skill={false} size={17} />} tone="route">
            <GroupedGrid groups={CAREER_GROUPS} items={roadmaps.filter((r) => r.category === "Career path")} progress={progress}
              extra={comingSoon.filter((c) => c.category === "Career path")} />
          </Section>

          <Section id="skills" title="Skills" count={counts.Skill} note="Focused roadmaps for a single language, tool or topic" icon={<TypeGlyph skill size={17} />} tone="warm">
            <GroupedGrid groups={SKILL_GROUPS} items={roadmaps.filter((r) => r.category === "Skill")} progress={progress}
              extra={comingSoon.filter((c) => c.category === "Skill")} />
          </Section>
        </>
      ) : results.length ? (
        <Section
          title={term ? <>Results for “{query.trim()}”</> : FILTERS.find((f) => f.value === filter)!.label}
          count={results.length}
          icon={<Search size={16} />}
          tone="route"
          action={<button type="button" onClick={reset} className="text-[.9rem] font-semibold text-route hover:underline">Clear filters</button>}>
          <CardGrid items={results} progress={progress} />
        </Section>
      ) : ai ? null : (
        <div className="grid justify-items-center gap-3 rounded-2xl border border-dashed border-line px-6 py-14 text-center">
          <span className="grid size-12 place-items-center rounded-full bg-surface text-muted"><Search size={20} /></span>
          <h2 className="m-0 font-display text-[1.25rem] font-bold">No roadmaps match “{query.trim()}”</h2>
          <p className="m-0 max-w-[48ch] text-muted">Try a broader word like a language (Python), a tool (Docker) or a role (Backend), or ask the AI Tutor to find the right roadmap for you.</p>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            <AnimateIcon animateOnHover asChild>
              <button type="button" onClick={askAi} className="inline-flex items-center gap-2 rounded-xl bg-route px-4 py-2 font-semibold text-route-ink hover:brightness-110">
                <Sparkles size={17} aria-hidden="true" /> Ask the AI
              </button>
            </AnimateIcon>
            <button type="button" onClick={reset} className="rounded-xl border border-line px-4 py-2 font-semibold text-muted hover:border-muted hover:text-ink">
              Show all roadmaps
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- progress ---------- */

const emptySnap = "";
function subscribeStorage(cb: () => void) {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
}

/** Percent done per roadmap slug, read from this device (null = nothing ticked yet). */
function useAllProgress(roadmaps: BrowseRoadmap[]): Record<string, number | null> {
  // One string snapshot of every roadmap's stored progress, so React can compare it cheaply.
  const snap = useSyncExternalStore(
    subscribeStorage,
    () => { try { return roadmaps.map((r) => localStorage.getItem(r.localKey) ?? "").join("\u0000"); } catch { return emptySnap; } },
    () => emptySnap,
  );
  return useMemo(() => {
    const raw = snap ? snap.split("\u0000") : [];
    const out: Record<string, number | null> = {};
    roadmaps.forEach((r, i) => {
      out[r.slug] = null;
      try {
        const d = raw[i] ? (JSON.parse(raw[i]) as { done?: string[] }) : null;
        if (!d?.done?.length || !r.units.length) return;
        const done = new Set(d.done.map(keyHash));
        out[r.slug] = Math.floor((r.units.filter((u) => u.some((k) => done.has(k))).length / r.units.length) * 100);
      } catch { /* ignore a corrupt entry */ }
    });
    return out;
  }, [snap, roadmaps]);
}

/* ---------- layout pieces ---------- */

const TONES = {
  route: "bg-route-soft text-route ring-route/25",
  warm: "bg-warm/10 text-warm ring-warm/25",
  highlight: "bg-highlight/10 text-[#FF8A4C] ring-highlight/25",
} as const;

function Section({ id, title, note, count, icon, tone = "route", action, children }: {
  id?: string; title: React.ReactNode; note?: string; count?: number; icon?: React.ReactNode; tone?: keyof typeof TONES; action?: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <section id={id} className="grid scroll-mt-40 gap-5">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex min-w-0 items-center gap-3">
          {icon && <span className={"grid size-10 shrink-0 place-items-center rounded-xl ring-1 " + TONES[tone]}>{icon}</span>}
          <div className="grid min-w-0 gap-0.5">
            <h2 className="m-0 flex items-center gap-2.5 font-display text-[1.4rem] leading-tight font-bold tracking-[-.02em]">
              {title}
              {count != null && <span className="rounded-full bg-sunk px-2 py-0.5 font-mono text-[.75rem] font-medium tracking-normal text-muted">{count}</span>}
            </h2>
            {note && <p className="m-0 text-[.9rem] text-muted">{note}</p>}
          </div>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function GroupedGrid({ groups, items, progress, extra = [] }: { groups: RoadmapGroup[]; items: BrowseRoadmap[]; progress: Record<string, number | null>; extra?: ComingSoon[] }) {
  const bySlug = new Map(items.map((r) => [r.slug, r]));
  const placed = new Set(groups.flatMap((g) => g.slugs));
  // Anything new that isn't in a group yet still shows, in its own "More" group at the end.
  const rest = items.filter((r) => !placed.has(r.slug));
  const sections = [
    ...groups.map((g) => ({ title: g.title, items: g.slugs.map((s) => bySlug.get(s)).filter((r): r is BrowseRoadmap => !!r) })),
    { title: "More", items: rest },
  ].filter((g) => g.items.length);
  return (
    <div className="grid gap-12">
      {sections.map((g, i) => (
        <div key={g.title} className="grid gap-4">
          <h3 className="m-0 flex items-center gap-3 font-display text-[1.08rem] font-bold tracking-[-.01em] text-ink/90">
            {g.title}
            <span className="font-mono text-[.75rem] font-medium tracking-normal text-muted">{g.items.length}{i === 0 && extra.length ? ` + ${extra.length} soon` : ""}</span>
            <span aria-hidden="true" className="h-px flex-1 bg-line/70" />
          </h3>
          <CardGrid items={g.items} progress={progress} extra={i === 0 ? extra : []} />
        </div>
      ))}
    </div>
  );
}

function CardGrid({ items, progress, extra = [] }: { items: BrowseRoadmap[]; progress: Record<string, number | null>; extra?: ComingSoon[] }) {
  return (
    <ul className="m-0 grid list-none gap-7 p-0 sm:grid-cols-2 lg:grid-cols-3 [&>li]:min-w-0">
      {items.map((r) => <li key={r.slug}><RoadmapCoverCard rm={r} pct={progress[r.slug]} /></li>)}
      {extra.map((c) => (
        <li key={c.title} className="grid h-full min-h-[176px] content-center justify-items-center gap-2 rounded-md text-center border border-dashed border-line bg-[repeating-linear-gradient(135deg,transparent_0_10px,rgba(148,163,184,.035)_10px_20px)] p-4">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-warm/10 px-2 py-0.5 text-[.68rem] font-semibold tracking-[.04em] text-warm uppercase">
            <span className="size-1.5 animate-pulse rounded-full bg-warm" />Coming soon
          </span>
          <h3 className="m-0 font-display text-[1.08rem] leading-tight font-bold tracking-[-.01em] text-ink/75">{c.title}</h3>
          <p className="m-0 line-clamp-2 text-[.85rem] leading-relaxed text-muted">{c.tagline}</p>
        </li>
      ))}
    </ul>
  );
}

const cardBase = "group relative grid h-full rounded-2xl border bg-surface transition duration-200 hover:-translate-y-0.5 hover:border-route hover:shadow-[0_12px_30px_rgba(0,0,0,.25)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-route";

function ResumeCard({ rm, pct }: { rm: BrowseRoadmap; pct: number }) {
  return (
    <Link href={`/roadmaps/${rm.slug}/track`} className={cardBase + " content-start gap-3 border-done/30 p-4"}>
      <div className="flex items-center gap-3">
        <Ring pct={pct} />
        <div className="grid min-w-0 gap-0.5">
          <h3 className="m-0 truncate font-display text-[1.05rem] leading-tight font-bold">{rm.title}</h3>
          <span className="text-[.82rem] text-muted">{pct === 100 ? "Completed — nice work" : `${rm.phases} phases · ${rm.topics} topics`}</span>
        </div>
        <span className="ml-auto grid size-8 shrink-0 place-items-center rounded-full border border-line text-muted transition group-hover:border-done group-hover:bg-done group-hover:text-bg">
          <Arrow size={15} />
        </span>
      </div>
    </Link>
  );
}

/* ---------- small bits ---------- */

function Ring({ pct }: { pct: number }) {
  const r = 17, c = 2 * Math.PI * r;
  return (
    <span className="relative grid size-11 shrink-0 place-items-center">
      <svg width="44" height="44" viewBox="0 0 44 44" className="-rotate-90" aria-hidden="true">
        <circle cx="22" cy="22" r={r} fill="none" stroke="var(--sunk)" strokeWidth="4" />
        <circle cx="22" cy="22" r={r} fill="none" stroke="var(--done)" strokeWidth="4" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(pct, 2) / 100)} />
      </svg>
      <span className="absolute font-mono text-[.68rem] font-medium">{pct}%</span>
    </span>
  );
}

function StarGlyph({ size = 17 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="m12 2.8 2.8 5.7 6.3.9-4.55 4.43 1.08 6.27L12 17.14l-5.63 2.96 1.08-6.27L2.9 9.4l6.3-.91L12 2.8Z" />
    </svg>
  );
}
