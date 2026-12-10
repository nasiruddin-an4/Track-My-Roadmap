import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookOpen } from "@/components/animate-ui/icons/book-open";
import { ChartColumnIncreasing } from "@/components/animate-ui/icons/chart-column-increasing";
import { Layers } from "@/components/animate-ui/icons/layers";
import { Check, Loop } from "@/components/icons";
import { PhaseIndex } from "@/components/roadmap/PhaseIndex";
import { PhaseLinkRedirect } from "@/components/roadmap/PhaseLinkRedirect";
import { RoadmapCoverArt, RoadmapCoverCard, type CoverCardRoadmap } from "@/components/roadmap/RoadmapCoverCard";
import { StartButton } from "@/components/roadmap/StartButton";
import { SiteFooter } from "@/components/SiteFooter";
import { FEATURED_ROADMAP_SLUGS, ROADMAPS } from "@/content/roadmaps";
import { getRoadmap } from "@/content/roadmaps";
import { relatedRoadmaps } from "@/content/roadmaps/groups";
import { pageMeta } from "@/lib/site";
import { computeProgress, levelLabel, phaseHighlights, progressUnits, topicCount, type Phase } from "@/lib/roadmap";
import { roadmapCover, type RoadmapCover } from "@/lib/roadmapCovers";

export function generateStaticParams() {
  return ROADMAPS.map((r) => ({ slug: r.def.slug }));
}

export async function generateMetadata({ params }: PageProps<"/roadmaps/[slug]">): Promise<Metadata> {
  const rm = getRoadmap((await params).slug);
  if (!rm) return { title: "Page not found", robots: { index: false } };
  const { def } = rm;
  const isSoftwareEngineer = def.slug === "software-engineer";
  const title = isSoftwareEngineer
    ? `Software Engineering Roadmap${def.years ? ` ${def.years}` : ""}`
    : `${def.title} Roadmap${def.years ? " " + def.years : ""}`;
  const about = def.tagline.charAt(0).toLowerCase() + def.tagline.slice(1).replace(/\.$/, "");
  let description = isSoftwareEngineer
    ? `Free software engineering roadmap: ${rm.numbered.length} phases and ${topicCount(rm)} topics, from programming fundamentals to project work, system design and career preparation. Preview the route and track progress.`
    : `Free ${def.title} roadmap${def.years ? ` for ${def.years}` : ""}: ${rm.numbered.length} phases and ${topicCount(rm)} topics, ${about}.`;
  if (description.length < 130) description += " Track your progress with Google.";
  return pageMeta(title, description, `/roadmaps/${def.slug}`);
}

/** Public overview of a roadmap: what it covers, phase by phase, and a button to start tracking. */
export default function RoadmapOverviewPage({ params }: PageProps<"/roadmaps/[slug]">) {
  // the slug comes from the URL, so read it inside Suspense; the skeleton shows instantly on navigation
  return (
    <Suspense fallback={<OverviewSkeleton />}>
      <RoadmapOverview params={params} />
    </Suspense>
  );
}

function OverviewSkeleton() {
  return (
    <div className="wrap animate-pulse pt-8" aria-busy="true" aria-label="Loading roadmap">
      <div className="h-4 w-40 rounded bg-sunk" />
      <div className="grid gap-10 pt-8 pb-14 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="grid content-start gap-5">
          <div className="h-6 w-28 rounded-full bg-sunk" />
          <div className="h-24 max-w-[560px] rounded-2xl bg-sunk" />
          <div className="h-5 max-w-[480px] rounded bg-sunk" />
          <div className="h-12 w-44 rounded-xl bg-sunk" />
        </div>
        <div className="aspect-video rounded-[22px] bg-surface" />
      </div>
    </div>
  );
}

async function RoadmapOverview({ params }: { params: PageProps<"/roadmaps/[slug]">["params"] }) {
  const rm = getRoadmap((await params).slug);
  if (!rm) notFound();
  const { def } = rm;
  const tallies = computeProgress(rm, new Set(), false).tallies;
  const units = progressUnits(rm);
  const topics = topicCount(rm);
  const cover = roadmapCover(def.slug, def.category);
  const first = rm.numbered[0];
  const related = relatedRoadmaps(def.slug);
  const relatedCards: CoverCardRoadmap[] = (related?.slugs ?? []).flatMap((slug) => {
    const r = getRoadmap(slug);
    return r ? [{
      slug, title: r.def.title, tagline: r.def.tagline, category: r.def.category, level: r.def.level,
      phases: r.numbered.length, topics: topicCount(r), featured: FEATURED_ROADMAP_SLUGS.includes(slug),
      cover: roadmapCover(slug, r.def.category),
    }] : [];
  });

  return (
    <>
      <PhaseLinkRedirect slug={def.slug} />

      {/* everything on the page takes the roadmap's own colour, as its card does */}
      <div style={{ "--tint": cover.tint } as React.CSSProperties}>
        {/* hero */}
        <section className="relative isolate overflow-hidden">
          <div aria-hidden="true" className="absolute -top-40 right-[-10%] -z-10 size-[620px] rounded-full bg-[radial-gradient(closest-side,rgb(var(--tint)/.14),transparent)] blur-2xl" />
          <div className="wrap pt-8 pb-14 sm:pb-16">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[.9rem] text-muted">
              <Link href="/roadmaps" className="hover:text-ink">Roadmaps</Link>
              <span aria-hidden="true">›</span>
              <span className="text-ink">{def.title}</span>
            </nav>
            <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-10 pt-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-14">
              <div className="grid gap-6">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-full bg-[rgb(var(--tint)/.14)] px-3 py-1 text-[.8rem] font-semibold text-[rgb(var(--tint))] ring-1 ring-[rgb(var(--tint)/.3)]">{def.category}</span>
                  {def.years && <span className="rounded-full border border-line px-3 py-1 font-mono text-[.78rem] text-muted">{def.years}</span>}
                </div>
                <h1 className="m-0 max-w-[16ch] font-display text-[clamp(2.5rem,5.6vw,4.2rem)] leading-[1] font-bold tracking-[-.04em] text-balance">
                  {def.slug === "software-engineer" ? "Software Engineering" : def.title} <span className="text-highlight">roadmap</span>
                </h1>
                <p className="m-0 max-w-[54ch] text-[clamp(1.08rem,1.6vw,1.25rem)] leading-relaxed text-muted">{def.tagline}</p>
                <ul className="m-0 flex list-none flex-wrap gap-2 p-0 text-[.88rem] font-medium" aria-label="At a glance">
                  <Fact icon={<Layers size={15} aria-hidden="true" />}>{rm.numbered.length} phases</Fact>
                  <Fact icon={<BookOpen size={15} aria-hidden="true" />}>{topics} topics</Fact>
                  <Fact icon={<ChartColumnIncreasing size={15} aria-hidden="true" />}>{levelLabel(def.level)}</Fact>
                  <Fact icon={<Check size={14} />}>Free</Fact>
                </ul>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pt-2">
                  <StartButton slug={def.slug} localKey={def.localKey} units={units} note={false} />
                  <a href="#route" className="inline-flex items-center gap-1.5 font-semibold text-muted hover:text-ink">See the route <span aria-hidden="true">↓</span></a>
                </div>
              </div>

              {/* the roadmap's picture, with where the route starts */}
              <figure className="m-0">
                <div className="relative aspect-video overflow-hidden rounded-[22px] border-[1.5px] border-[rgb(var(--tint)/.5)] bg-[#111a30]">
                  <RoadmapCoverArt cover={cover} sizes="(min-width: 1024px) 600px, 100vw" priority />
                  <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-[#0B1226]/85 to-transparent" />
                  {first && (
                    <figcaption className="absolute inset-x-3 bottom-3 flex items-center gap-3 rounded-[14px] bg-[#0B1226]/75 px-3.5 py-2.5 ring-1 ring-white/10 backdrop-blur-md sm:inset-x-4 sm:bottom-4">
                      <span className="grid size-8 flex-none place-items-center rounded-full bg-[rgb(var(--tint))] font-mono text-[.8rem] font-semibold text-[#0F172A]">1</span>
                      <span className="grid min-w-0">
                        <span className="font-mono text-[.64rem] font-medium tracking-[.14em] text-[rgb(var(--tint))] uppercase">First up</span>
                        <span className="truncate text-[.92rem] font-semibold text-white">{first.title}</span>
                      </span>
                      <span className="ml-auto font-mono text-[.74rem] whitespace-nowrap text-white/70 max-sm:hidden">{tallies[first.id].t} topics</span>
                    </figcaption>
                  )}
                </div>
              </figure>
            </div>
          </div>
        </section>

        {def.slug === "software-engineer" && <SoftwareEngineeringGuide />}

        {/* route + sticky start card */}
        <div className="wrap grid gap-12 pt-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-14">
          <div className="min-w-0">
            <section id="route" aria-labelledby="routeH" className="scroll-mt-24">
              <div className="grid gap-3">
                <span className="eyebrow">The route</span>
                <h2 id="routeH" className="m-0 font-display text-[clamp(1.8rem,4vw,2.5rem)] leading-[1.05] font-bold tracking-[-.03em]">
                  {rm.numbered.length} phases, from first steps to job-ready
                </h2>
                <p className="m-0 text-muted">A preview of each phase. Sign in and start the roadmap to see every topic.</p>
              </div>
              <ol className="relative m-0 mt-8 grid list-none gap-4 p-0">
                {rm.numbered.map((ph) => <PhaseRow key={ph.id} ph={ph} topics={tallies[ph.id].t} />)}
                <li className="relative grid grid-cols-[36px_minmax(0,1fr)] items-start gap-4 sm:grid-cols-[44px_minmax(0,1fr)] sm:gap-5">
                  <span className="relative mt-4 grid size-9 place-items-center rounded-full bg-done text-[#0F172A] sm:size-11" aria-hidden="true">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 21V4M5 4h11l-2 4 2 4H5" /></svg>
                  </span>
                  <div className="mt-4 flex min-h-9 flex-wrap items-center gap-x-2 gap-y-1 text-[.95rem] sm:min-h-11">
                    <span><b className="font-semibold">Finish line.</b> <span className="text-muted">The whole {def.title} roadmap, done.</span></span>
                    <StartButton slug={def.slug} localKey={def.localKey} units={units} link />
                  </div>
                </li>
              </ol>
            </section>

            {rm.ongoing.length > 0 && (
              <section aria-labelledby="ongH" className="pt-12">
                <div className="grid gap-3">
                  <span className="eyebrow">Alongside every phase</span>
                  <h2 id="ongH" className="m-0 font-display text-[1.6rem] font-bold tracking-[-.02em]">Habits to keep going the whole way</h2>
                </div>
                <ul className="m-0 mt-6 grid list-none gap-3 p-0 md:grid-cols-2">
                  {rm.ongoing.map((ph) => (
                    <li key={ph.id} className="grid content-start gap-3 rounded-[16px] border border-line bg-surface/70 p-5">
                      <div className="flex items-center gap-3">
                        <span className="grid size-9 flex-none place-items-center rounded-full border-2 border-cont text-cont"><Loop /></span>
                        <h3 className="m-0 font-display text-[1.15rem] font-bold">{ph.title}</h3>
                        <span className="ml-auto font-mono text-[.75rem] whitespace-nowrap text-muted">{tallies[ph.id].t} habits</span>
                      </div>
                      <p className="m-0 text-[.93rem] text-muted">{ph.description}</p>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          <aside aria-label="Start this roadmap" className="hidden lg:block">
            <div className="sticky top-[calc(var(--top)+24px)] grid gap-3">
              <div className="grid gap-4 rounded-[20px] border border-line bg-surface p-5">
                <div className="flex items-center gap-3">
                  <Thumb cover={cover} />
                  <div className="grid min-w-0 gap-0.5">
                    <span className="eyebrow">Start this roadmap</span>
                    <span className="truncate font-display text-[1.15rem] leading-tight font-bold">{def.title}</span>
                  </div>
                </div>
                <dl className="m-0 grid grid-cols-2 gap-2">
                  <Stat n={rm.numbered.length} l="phases" />
                  <Stat n={topics} l="topics" />
                </dl>
                <StartButton slug={def.slug} localKey={def.localKey} units={units} note={false} />
                <p className="m-0 text-[.8rem] leading-snug text-muted">Free. Tick off topics as you learn; progress is saved to your Google account.</p>
              </div>
              <nav aria-label="Phases on this roadmap" className="grid gap-1 rounded-[20px] border border-line bg-surface/60 p-2.5">
                <span className="eyebrow px-2 pt-1 pb-1">On this route</span>
                <div className="max-h-[calc(100svh-var(--top)-400px)] min-h-32 overflow-y-auto overscroll-contain">
                  <PhaseIndex phases={rm.numbered.map((ph) => ({ num: ph.num!, title: ph.title, topics: tallies[ph.id].t }))} />
                </div>
              </nav>
            </div>
          </aside>
        </div>

        {/* start (phones and tablets; the sticky card covers desktop) */}
        <div className="wrap lg:hidden">
          <section className="mt-14 grid gap-5 rounded-[22px] border border-[rgb(var(--tint)/.35)] bg-surface p-6 sm:p-7">
            <div className="flex items-center gap-3">
              <Thumb cover={cover} />
              <h2 className="m-0 font-display text-[1.6rem] leading-tight font-bold tracking-[-.03em]">Ready to start?</h2>
            </div>
            <ul className="m-0 grid list-none gap-2 p-0 text-muted">
              {BENEFITS.map((x) => <li key={x} className="flex items-start gap-2"><span className="mt-1 text-done"><Check size={14} /></span>{x}</li>)}
            </ul>
            <StartButton slug={def.slug} localKey={def.localKey} units={units} note={false} />
          </section>
        </div>
      </div>

      {/* more from the same group, as the same cards as the roadmaps page */}
      {related && relatedCards.length > 0 && (
        <section aria-labelledby="moreH" className="wrap pt-20">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="grid gap-2">
              <span className="eyebrow">Keep exploring</span>
              <h2 id="moreH" className="m-0 font-display text-[clamp(1.5rem,3vw,1.9rem)] leading-tight font-bold tracking-[-.02em]">More in {related.group}</h2>
            </div>
            <Link href="/roadmaps" className="inline-flex items-center gap-1.5 font-semibold text-muted hover:text-ink">All roadmaps <span aria-hidden="true">→</span></Link>
          </div>
          <ul className="m-0 mt-7 grid list-none gap-7 p-0 sm:grid-cols-2 lg:grid-cols-3">
            {relatedCards.map((r) => <li key={r.slug}><RoadmapCoverCard rm={r} /></li>)}
          </ul>
        </section>
      )}

      <div className="pt-16" />
      <SiteFooter note={def.credit?.text} />
    </>
  );
}

function SoftwareEngineeringGuide() {
  return (
    <section aria-labelledby="software-guide-heading" className="wrap border-b border-line py-14 sm:py-16">
      <div className="grid max-w-[74ch] gap-5">
        <span className="eyebrow">How to use this learning path</span>
        <h2 id="software-guide-heading" className="m-0 font-display text-[clamp(1.8rem,4vw,2.5rem)] leading-[1.05] font-bold tracking-[-.03em]">
          A practical software engineering roadmap, at your own pace
        </h2>
        <p className="m-0 leading-relaxed text-muted">
          A software engineering roadmap is most useful as a guide to what to learn next, not a race to finish a checklist.
          This path moves from core programming knowledge to building software, understanding how systems work, and
          presenting your skills for a role.
        </p>
        <ol className="m-0 grid list-none gap-3 p-0 sm:grid-cols-3">
          <li className="grid content-start gap-2 rounded-[18px] border border-line bg-surface p-5">
            <h3 className="m-0 font-display text-[1.1rem] font-bold">Find your starting point</h3>
            <p className="m-0 text-[.95rem] text-muted">
              New to coding? Begin with the fundamentals. Already have experience? Review the phases and focus on gaps.
            </p>
          </li>
          <li className="grid content-start gap-2 rounded-[18px] border border-line bg-surface p-5">
            <h3 className="m-0 font-display text-[1.1rem] font-bold">Learn by building</h3>
            <p className="m-0 text-[.95rem] text-muted">
              Apply concepts in small projects. Practice, testing and deployment help turn lessons into skills you can demonstrate.
            </p>
          </li>
          <li className="grid content-start gap-2 rounded-[18px] border border-line bg-surface p-5">
            <h3 className="m-0 font-display text-[1.1rem] font-bold">Keep a record of progress</h3>
            <p className="m-0 text-[.95rem] text-muted">
              Mark topics as you learn, pick up where you left off, and use your project work to shape a portfolio.
            </p>
          </li>
        </ol>
        <p className="m-0 leading-relaxed text-muted">
          You can preview this free software engineering learning path without an account. Sign in with Google when
          you want to save progress and see what to study next.
        </p>
      </div>
    </section>
  );
}

const BENEFITS = ["Tick off topics as you learn them", "Always see what to learn next", "Saved to your Google account"];

/** A fact in the hero, styled like the chips on the roadmap cards. */
function Fact({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 ring-1 ring-[rgb(var(--tint)/.28)]">
      <span className="text-[rgb(var(--tint))]">{icon}</span>
      {children}
    </li>
  );
}

/** A small square of the roadmap's picture (or its colour, when it has no illustration yet). */
function Thumb({ cover }: { cover: RoadmapCover }) {
  return (
    <span className="relative grid size-12 flex-none place-items-center overflow-hidden rounded-[12px] bg-[rgb(var(--tint)/.16)] text-[rgb(var(--tint))] ring-1 ring-[rgb(var(--tint)/.35)]">
      {cover.image
        ? <Image src={cover.image} alt="" fill sizes="48px" className="object-cover" />
        : <Layers size={22} aria-hidden="true" />}
    </span>
  );
}

function Stat({ n, l }: { n: number | string; l: string }) {
  return (
    <div className="grid gap-0.5 rounded-[12px] bg-bg px-3.5 py-3">
      <dt className="order-2 text-[.8rem] text-muted">{l}</dt>
      <dd className="order-1 m-0 font-display text-[1.5rem] leading-none font-bold tracking-[-.03em] tabular-nums">{n}</dd>
    </div>
  );
}

/**
 * One phase on the road: its marker on the dashed line and a card with a preview (the first few sections, as an
 * unticked checklist like the tracker's; the full list is in the tracker after sign-in). `p-<num>` is what the
 * "On this route" list jumps to.
 */
function PhaseRow({ ph, topics }: { ph: Phase; topics: number }) {
  const h = phaseHighlights(ph, PREVIEW);
  const first = ph.num === 1;
  return (
    <li id={`p-${ph.num}`}
      className="relative grid grid-cols-[36px_minmax(0,1fr)] gap-4 sm:grid-cols-[44px_minmax(0,1fr)] sm:gap-5">
      <span aria-hidden="true" className="absolute top-4 -bottom-8 left-[17px] border-l-2 border-dashed border-[rgb(var(--tint)/.35)] sm:left-[21px]" />
      <span className={"relative mt-4 grid size-9 place-items-center rounded-full font-mono text-[.85rem] font-semibold sm:size-11 " +
        (first ? "bg-[rgb(var(--tint))] text-[#0F172A]" : "border-2 border-[rgb(var(--tint)/.45)] bg-bg text-[rgb(var(--tint))]")}>
        {ph.num}
      </span>
      <article className={"grid min-w-0 content-start overflow-hidden rounded-[18px] border bg-surface/70 transition-colors " +
        (first ? "border-[rgb(var(--tint)/.5)]" : "border-line hover:border-[rgb(var(--tint)/.45)]")}>
        <header className="flex items-center justify-between gap-3 border-b border-line/70 bg-[rgb(var(--tint)/.08)] px-4 py-2.5 sm:px-5">
          <span className="font-mono text-[.68rem] font-medium tracking-[.14em] text-[rgb(var(--tint))] uppercase">
            Phase {String(ph.num).padStart(2, "0")}{first && <span className="text-ink/80"> · Start here</span>}
          </span>
          <span className="inline-flex items-center gap-1.5 font-mono text-[.72rem] whitespace-nowrap text-muted">
            <BookOpen size={13} aria-hidden="true" /> {topics} topics
          </span>
        </header>
        <div className="grid gap-3.5 p-4 sm:p-5">
          <div className="grid gap-1.5">
            <h3 className="m-0 font-display text-[1.2rem] leading-snug font-bold tracking-[-.015em]">{ph.title}</h3>
            <p className="m-0 text-[.92rem] leading-relaxed text-muted">{ph.description}</p>
          </div>
          <ul className="m-0 grid list-none gap-2 p-0 sm:flex sm:flex-wrap sm:gap-x-6" aria-label="Some of what this phase covers">
            {h.items.map((x) => (
              <li key={x} className="flex items-start gap-2.5 text-[.88rem] leading-snug text-ink/90">
                <span aria-hidden="true" className="mt-[3px] size-3.5 flex-none rounded-full border-[1.5px] border-[rgb(var(--tint)/.55)]" />
                {x}
              </li>
            ))}
          </ul>
          <p className="m-0 flex items-center gap-1.5 border-t border-dashed border-line pt-3 text-[.78rem] text-muted">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
            {h.more > 0 ? `+${h.more} more · ` : ""}all {topics} topics in the tracker
          </p>
        </div>
      </article>
    </li>
  );
}

/** How many sections of a phase show before sign-in. */
const PREVIEW = 3;
