"use client";

import Link from "next/link";
import { daysSince, timeAgo, useAccount, type HabitStat, type RoadmapStat } from "@/components/account/AccountData";
import { btnPrimary, Empty, Loading, OfflineNote, PageHead, PhaseSegs, RoadmapRow } from "@/components/account/ui";
import { Arrow } from "@/components/icons";
import { RoadmapCoverArt } from "@/components/roadmap/RoadmapCoverCard";

/** The account home: where to pick up, a few numbers, other roadmaps in progress, and this week's habits. */
export function ActivityView() {
  const a = useAccount();
  if (a.status === "loading") return <Loading />;
  const h = a.habits;

  // the roadmap to pick up: the latest one still in progress (or, if all are done, the latest finished one)
  const lead = a.inProgress[0] ?? a.roadmaps[0];
  const others = (a.inProgress.length ? a.inProgress : a.roadmaps).filter((s) => s !== lead).slice(0, 2);

  return (
    <>
      <PageHead title={`Hi, ${a.profile.firstName} 👋`}
        lead={!a.lastActive ? "Here’s where your learning progress will show up."
          : daysSince(a.lastActive) >= 2 ? <>Welcome back. You were last here {timeAgo(a.lastActive)}, so pick up where you left off.</>
          : "Here’s how your learning is going."} />
      <OfflineNote show={a.offline} />

      {lead ? <ContinueCard s={lead} /> : (
        <Empty title="No progress yet" action={<Link href="/roadmaps" className={btnPrimary}>Browse roadmaps <Arrow size={15} /></Link>}>
          Progress will appear here as you start ticking off topics on a roadmap.
        </Empty>
      )}

      <ul className="m-0 mt-4 grid list-none grid-cols-2 gap-3 p-0 lg:grid-cols-4" aria-label="Your numbers">
        <Stat tone="done" n={a.topicsDone} l="Topics completed" icon={<path d="m5 12.5 4.5 4.5L19 7.5" />} />
        <Stat tone="route" n={a.inProgress.length} l="Currently learning" icon={<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H10a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4ZM20 5.5A1.5 1.5 0 0 0 18.5 4H14a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6Z" />} />
        <Stat tone="warm" n={a.completed.length} l="Roadmaps finished" icon={<><circle cx="12" cy="9" r="5.5" /><path d="m8.5 13.5-1.5 7 5-2.5 5 2.5-1.5-7" /></>} />
        <Stat tone="highlight" n={days(h.streak)} l="Habit streak" hint={h.best ? `Best: ${days(h.best)}` : undefined}
          icon={<path d="M12 21c3.9 0 6.5-2.6 6.5-6.2 0-3.3-2.2-5.4-3.6-7.3-.4 1.7-1.3 2.9-2.4 3.5C12.6 7.6 11 4.9 8.8 3c.2 3.2-1.4 5.2-2.7 7-1 1.4-1.6 2.9-1.6 4.8C4.5 18.4 7.5 21 12 21Z" />} />
      </ul>

      {others.length > 0 && (
        <section className="mt-10 grid gap-4" aria-labelledby="alsoH">
          <div className="flex items-end justify-between gap-3">
            <h2 id="alsoH" className="m-0 font-display text-[1.3rem] font-bold tracking-[-.02em]">Also learning</h2>
            {a.roadmaps.length > others.length + 1 && <Link href="/account/roadmaps" className="text-[.9rem] font-semibold text-route hover:underline">All your roadmaps</Link>}
          </div>
          <ul className="m-0 grid list-none gap-3 p-0">{others.map((s) => <RoadmapRow key={s.slug} s={s} />)}</ul>
        </section>
      )}

      <HabitsCard h={h} />
    </>
  );
}

const days = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;

/** The roadmap to pick up: its picture, where you are, a segment per phase, and the way back in. */
function ContinueCard({ s }: { s: RoadmapStat }) {
  const finished = s.complete;
  const track = `/roadmaps/${s.slug}/track`;
  return (
    <article style={{ "--tint": s.cover?.tint ?? "124 149 255" } as React.CSSProperties}
      className="group grid overflow-hidden rounded-[22px] border border-line bg-surface md:grid-cols-[minmax(0,.95fr)_minmax(0,1.05fr)]">
      {/* the picture is a second way in, so it's skipped by keyboard and screen readers */}
      <Link href={track} tabIndex={-1} aria-hidden="true" className="relative block aspect-video overflow-hidden bg-[#111a30] md:aspect-auto md:min-h-[260px]">
        {s.cover && <RoadmapCoverArt cover={s.cover} sizes="(min-width: 768px) 420px, 100vw" priority />}
        <span className="absolute top-3 left-3 rounded-full bg-[#0B1226]/75 px-2.5 py-1 text-[.74rem] font-semibold text-white ring-1 ring-white/10 backdrop-blur-md">{s.category}</span>
      </Link>

      <div className="grid content-center gap-4 p-5 sm:p-6 lg:p-7">
        <div className="grid gap-1.5">
          <span className="eyebrow text-[rgb(var(--tint))]">{finished ? "Finished" : "Continue learning"}</span>
          <h2 className="m-0 font-display text-[clamp(1.45rem,2.6vw,1.9rem)] leading-tight font-bold tracking-[-.025em]">
            <Link href={`/roadmaps/${s.slug}`} className="hover:text-route">{s.title}</Link>
          </h2>
          <p className="m-0 text-[.95rem] text-muted">
            {finished ? <span className="text-done">Every phase complete 🎉</span>
              : s.current && <>Phase {s.current.num} of {s.phaseCount} · <span className="text-ink">{s.current.title}</span></>}
          </p>
        </div>

        <div className="grid gap-2">
          <PhaseSegs s={s} />
          <div className="flex items-baseline justify-between gap-3 text-[.86rem] text-muted">
            <span><b className="font-semibold text-ink tabular-nums">{s.done}</b> of {s.total} topics{s.updatedAt > 0 && <> · updated {timeAgo(s.updatedAt)}</>}</span>
            <b className={"font-mono font-medium " + (finished ? "text-done" : "text-ink")}>{s.pct}%</b>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-1">
          <Link href={track} className={btnPrimary + " h-11 flex-1 px-5 text-[.95rem] sm:flex-none"}>
            {finished ? "Review roadmap" : s.done ? "Continue" : "Start"} <Arrow size={15} />
          </Link>
          <Link href={`/account/card?roadmap=${s.slug}`}
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-line px-4 text-[.92rem] font-semibold whitespace-nowrap text-muted transition hover:border-muted hover:text-ink">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 15V3m-4 4 4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /></svg>
            Share card
          </Link>
        </div>
      </div>
    </article>
  );
}

const TONES = {
  done: "bg-done-soft text-done",
  route: "bg-route-soft text-route",
  warm: "bg-warm/12 text-warm",
  highlight: "bg-highlight/12 text-highlight",
} as const;

function Stat({ n, l, icon, tone, hint }: { n: React.ReactNode; l: string; icon: React.ReactNode; tone: keyof typeof TONES; hint?: string }) {
  return (
    <li className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3.5 sm:gap-3.5 sm:p-4" title={hint}>
      <span aria-hidden="true" className={"grid size-10 flex-none place-items-center rounded-xl sm:size-11 " + TONES[tone]}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">{icon}</svg>
      </span>
      <span className="grid min-w-0 gap-1">
        <b className="font-display text-[1.35rem] leading-none font-bold tracking-[-.02em] tabular-nums sm:text-[1.55rem]">{n}</b>
        <span className="text-[.8rem] leading-tight text-muted sm:text-[.84rem]">{l}</span>
      </span>
    </li>
  );
}

/** Today's habits as a ring, the last 7 days as bars, and the streaks. */
function HabitsCard({ h }: { h: HabitStat }) {
  return (
    <section className="mt-10 grid gap-4" aria-labelledby="habH">
      <div className="flex items-end justify-between gap-3">
        <h2 id="habH" className="m-0 font-display text-[1.3rem] font-bold tracking-[-.02em]">Daily habits</h2>
        {h.started && <Link href="/habits/track" className="inline-flex items-center gap-1 text-[.9rem] font-semibold text-route hover:underline">Open habit tracker <Arrow size={14} /></Link>}
      </div>

      {!h.started ? (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[22px] border border-dashed border-line p-5 sm:p-6">
          <p className="m-0 max-w-[48ch] text-muted">Build a routine next to your roadmap: tick off daily habits and watch your streak grow.</p>
          <Link href="/habits/track" className={btnPrimary}>Start tracking habits <Arrow size={15} /></Link>
        </div>
      ) : (
        <div className="grid gap-6 rounded-[22px] border border-line bg-surface p-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center sm:gap-8 sm:p-6">
          <div className="flex items-center gap-4">
            <Ring value={h.today} max={h.total} />
            <div className="grid gap-2.5">
              <Mini n={days(h.streak)} l="current streak" />
              <Mini n={days(h.best)} l="best streak" />
            </div>
          </div>

          <div className="grid gap-2 sm:border-l sm:border-line sm:pl-8">
            <span className="text-[.84rem] text-muted">Last 7 days</span>
            <ol className="m-0 grid list-none grid-cols-7 gap-1.5 p-0 sm:gap-2.5">
              {h.week.map((d) => {
                const pct = h.total ? Math.min(1, d.ticked / h.total) : 0;
                return (
                  <li key={d.key} className="grid justify-items-center gap-1.5" title={`${d.ticked} of ${h.total} habits`}>
                    <span className={"flex h-16 w-full max-w-10 items-end overflow-hidden rounded-lg bg-sunk " + (d.today ? "ring-1 ring-route/60" : "")}>
                      {d.ticked > 0 && <span className={"block w-full rounded-lg " + (pct >= 1 ? "bg-done" : "bg-route")} style={{ height: Math.max(12, pct * 100) + "%" }} />}
                    </span>
                    <span className={"font-mono text-[.72rem] " + (d.today ? "font-semibold text-ink" : "text-muted")}>{d.today ? "Today" : d.label}</span>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      )}
    </section>
  );
}

function Ring({ value, max }: { value: number; max: number }) {
  const r = 34, c = 2 * Math.PI * r;
  const pct = max ? Math.min(1, value / max) : 0;
  return (
    <div className="relative grid size-[88px] flex-none place-items-center" role="img" aria-label={`${value} of ${max} habits done today`}>
      <svg width="88" height="88" viewBox="0 0 88 88" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="44" cy="44" r={r} fill="none" strokeWidth="8" className="stroke-sunk" />
        {value > 0 && <circle cx="44" cy="44" r={r} fill="none" strokeWidth="8" strokeLinecap="round"
          className={pct >= 1 ? "stroke-done" : "stroke-route"} strokeDasharray={`${pct * c} ${c}`} />}
      </svg>
      <span className="grid justify-items-center leading-none">
        <b className="font-display text-[1.2rem] font-bold tabular-nums">{value}/{max}</b>
        <span className="mt-1 text-[.7rem] text-muted">today</span>
      </span>
    </div>
  );
}

function Mini({ n, l }: { n: string; l: string }) {
  return (
    <div className="grid gap-0.5">
      <b className="font-display text-[1.15rem] leading-none tabular-nums">{n}</b>
      <span className="text-[.8rem] text-muted">{l}</span>
    </div>
  );
}
