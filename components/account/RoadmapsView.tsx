"use client";

import Link from "next/link";
import { useState } from "react";
import { timeAgo, useAccount, type RoadmapStat } from "@/components/account/AccountData";
import { btnPrimary, Empty, Loading, OfflineNote, PageHead, PhaseSegs } from "@/components/account/ui";
import { Arrow } from "@/components/icons";
import { RoadmapCoverArt } from "@/components/roadmap/RoadmapCoverCard";

/** Every roadmap you've started, as cards: in progress or completed, most recent first. */
export function RoadmapsView() {
  const a = useAccount();
  const [tab, setTab] = useState<"progress" | "done">("progress");
  if (a.status === "loading") return <Loading />;
  const list = tab === "progress" ? a.inProgress : a.completed;

  return (
    <>
      <PageHead title="Your roadmaps" lead="Every roadmap you’ve started, most recent first."
        action={a.roadmaps.length > 0 && (
          <Link href="/roadmaps" className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line px-4 text-[.92rem] font-semibold text-ink transition hover:border-muted">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
            New roadmap
          </Link>
        )} />
      <OfflineNote show={a.offline} />

      {a.roadmaps.length === 0 ? (
        <Empty title="You haven’t started a roadmap yet" action={<Link href="/roadmaps" className={btnPrimary}>Browse roadmaps <Arrow size={15} /></Link>}>
          Open any roadmap and tick off a topic. It will show up here with your progress.
        </Empty>
      ) : (
        <>
          <div role="tablist" aria-label="Roadmaps" className="mb-5 inline-flex gap-1 rounded-xl bg-surface p-1 ring-1 ring-line max-sm:flex max-sm:w-full">
            {([["progress", "In progress", a.inProgress.length], ["done", "Completed", a.completed.length]] as const).map(([v, l, n]) => (
              <button key={v} type="button" role="tab" aria-selected={tab === v} onClick={() => setTab(v)}
                className={"flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-[.9rem] font-semibold transition-colors max-sm:flex-1 " +
                  (tab === v ? "bg-route text-route-ink" : "text-muted hover:text-ink")}>
                {l}
                <span className={"grid min-w-5 place-items-center rounded-full px-1.5 font-mono text-[.72rem] " + (tab === v ? "bg-route-ink/15" : "bg-sunk")}>{n}</span>
              </button>
            ))}
          </div>

          <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2">
            {list.map((s) => <RoadmapCard key={s.slug} s={s} />)}
            {/* always a way to add another */}
            <li>
              <Link href="/roadmaps"
                className="group grid h-full min-h-48 place-content-center justify-items-center gap-3 rounded-[20px] border border-dashed border-line p-6 text-center transition-colors hover:border-route/60 hover:bg-route-soft/40">
                <span aria-hidden="true" className="grid size-12 place-items-center rounded-full bg-route-soft text-route transition-transform group-hover:scale-105">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
                </span>
                <b className="font-display text-[1.05rem]">{tab === "done" && !list.length ? "Keep going" : "Start a new roadmap"}</b>
                <span className="max-w-[30ch] text-[.88rem] text-muted">
                  {tab === "done" && !list.length ? "Finish a roadmap and it shows up here with its certificate." : "Pick a career path or a skill to learn next."}
                </span>
              </Link>
            </li>
          </ul>
        </>
      )}
    </>
  );
}

/** One roadmap: its cover, where you are, phase by phase, and the way back in. */
function RoadmapCard({ s }: { s: RoadmapStat }) {
  const finished = s.complete;
  const track = `/roadmaps/${s.slug}/track`;
  return (
    <li style={{ "--tint": s.cover?.tint ?? "124 149 255" } as React.CSSProperties}
      className={"group grid grid-rows-[auto_1fr] overflow-hidden rounded-[20px] border bg-surface transition-colors " +
        (finished ? "border-done/40" : "border-line hover:border-muted/60")}>
      <Link href={track} tabIndex={-1} aria-hidden="true" className="relative block aspect-[16/7] overflow-hidden bg-[#111a30]">
        {s.cover && <RoadmapCoverArt cover={s.cover} sizes="(min-width: 640px) 420px, 100vw" />}
        <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#0B1226]/70 to-transparent" />
        <span className="absolute top-3 left-3 rounded-full bg-[#0B1226]/75 px-2.5 py-1 text-[.72rem] font-semibold text-white ring-1 ring-white/10 backdrop-blur-md">{s.category}</span>
        <span className={"absolute right-3 bottom-3 rounded-full px-2.5 py-1 font-mono text-[.78rem] font-semibold ring-1 backdrop-blur-md " +
          (finished ? "bg-done text-[#0B1226] ring-done" : "bg-[#0B1226]/75 text-white ring-white/10")}>
          {finished ? "Completed" : `${s.pct}%`}
        </span>
      </Link>

      <div className="grid content-between gap-4 p-4 sm:p-5">
        <div className="grid gap-1">
          <Link href={track} className="truncate font-display text-[1.2rem] font-bold tracking-[-.015em] hover:text-route">{s.title}</Link>
          <p className="m-0 truncate text-[.88rem] text-muted">
            {finished
              ? <span className="text-done">{s.completedAt ? `Finished ${new Date(s.completedAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}` : "Every phase finished"}</span>
              : s.current && <>Phase {s.current.num} of {s.phaseCount} · <span className="text-ink">{s.current.title}</span></>}
          </p>
        </div>

        <div className="grid gap-2">
          <PhaseSegs s={s} />
          <span className="flex flex-wrap justify-between gap-x-3 text-[.8rem] text-muted">
            {finished
              ? <span>All {s.phaseCount} phases complete</span>
              : <span><b className="font-semibold text-ink tabular-nums">{s.done}</b> of {s.total} topics</span>}
            {s.updatedAt > 0 && <span>Updated {timeAgo(s.updatedAt)}</span>}
          </span>
        </div>

        <div className="flex gap-2">
          <Link href={track}
            className={"inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl px-4 text-[.92rem] font-semibold whitespace-nowrap transition " +
              (finished ? "border border-line text-ink hover:border-muted" : "bg-route text-route-ink hover:brightness-110")}>
            {finished ? "Review" : "Continue"} <Arrow size={15} />
          </Link>
          {finished ? (
            <Link href="/account/certificates" className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-done-soft px-4 text-[.92rem] font-semibold whitespace-nowrap text-done transition hover:bg-done hover:text-[#0B1226]">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="9" r="5.5" /><path d="m8.5 13.5-1.5 7 5-2.5 5 2.5-1.5-7" /></svg>
              Certificate
            </Link>
          ) : (
            <Link href={`/account/card?roadmap=${s.slug}`} title="Share this roadmap’s Road Card"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-line px-3.5 text-[.9rem] font-semibold whitespace-nowrap text-muted transition hover:border-muted hover:text-ink">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 15V3m-4 4 4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /></svg>
              Share
            </Link>
          )}
        </div>
      </div>
    </li>
  );
}
