"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAccount, type RoadmapStat } from "@/components/account/AccountData";
import { Avatar } from "@/components/account/AccountShell";
import { btnGhost, Loading } from "@/components/account/ui";
import { RoadmapCoverThumb } from "@/components/roadmap/RoadmapCoverCard";
import { useAuth } from "@/components/auth";

export function ProfileView() {
  const a = useAccount();
  // the CV Builder card names the primary CV; quietly falls back to the plain card if the list can't load
  const [cvs, setCvs] = useState<{ title: string; isPrimary: boolean }[] | null>(null);
  useEffect(() => {
    let live = true;
    fetch("/api/cv", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (live && j) setCvs(j.cvs); }).catch(() => {});
    return () => { live = false; };
  }, []);
  const primaryCv = cvs?.find((c) => c.isPrimary);
  const { signOut } = useAuth();
  const [busy, setBusy] = useState(false);
  const [showAll, setShowAll] = useState(false);
  if (a.status === "loading") return <Loading />;
  const p = a.profile;
  const joined = p.joined ? new Date(p.joined).toLocaleDateString(undefined, { month: "long", year: "numeric" }) : null;
  // finished skills first, then the furthest along
  const skills = [...a.roadmaps].sort((x, y) => Number(y.complete) - Number(x.complete) || y.pct - x.pct);

  return (
    <>
      {/* who you are, with your numbers along the bottom */}
      <section aria-labelledby="nameH"
        className="overflow-hidden rounded-[22px] border border-line bg-surface bg-[radial-gradient(120%_140%_at_100%_0%,rgb(124_149_255/.12),transparent_55%)]">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-4 p-5 sm:p-6">
          <Avatar profile={p} size={76} className="ring-2 ring-route/30 ring-offset-4 ring-offset-surface" />
          <div className="grid min-w-0 flex-1 basis-40 gap-1">
            <h1 id="nameH" className="m-0 truncate font-display text-[clamp(1.5rem,3vw,1.9rem)] leading-tight font-bold tracking-[-.025em]">{p.name}</h1>
            {p.email && <p className="m-0 truncate text-muted">{p.email}</p>}
            {(joined || p.provider) && (
              <ul className="m-0 mt-1.5 flex list-none flex-wrap gap-2 p-0 text-[.82rem]">
                {joined && <Chip>Member since {joined}</Chip>}
                {p.provider && <Chip>Signed in with {p.provider}</Chip>}
              </ul>
            )}
          </div>
        </div>
        <dl className="m-0 grid grid-cols-3 divide-x divide-line border-t border-line">
          <Stat n={skills.length} l={skills.length === 1 ? "Skill started" : "Skills started"} />
          <Stat n={a.completed.length} l="Completed" tone="done" />
          <Stat n={a.topicsDone} l="Topics learned" />
        </dl>
      </section>

      {/* the things you make from your progress */}
      <ul className="m-0 mt-4 grid list-none gap-3 p-0 sm:grid-cols-3">
        <QuickLink href="/cv" tone="highlight" title="CV Builder"
          sub={primaryCv ? <>Primary: <span className="text-ink">{primaryCv.title}</span></>
            : cvs?.length ? `${cvs.length} ${cvs.length === 1 ? "CV" : "CVs"} saved`
            : "Make an ATS-friendly CV"}
          icon={<><path d="M6 2.5h8.5L19 7v13.5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-17a1 1 0 0 1 1-1Z" /><path d="M14 2.5V7h5M8.5 12h7M8.5 15.5h7M8.5 8.5h3" /></>} />
        <QuickLink href="/account/card" tone="route" title="Road Card" sub="Share your progress"
          icon={<><rect x="2.5" y="5" width="19" height="14" rx="2.5" /><circle cx="8.5" cy="11" r="2" /><path d="M5.5 16a3 3 0 0 1 6 0M14 10h4.5M14 13.5h3" /></>} />
        <QuickLink href="/account/certificates" tone="done" title="Certificates"
          sub={a.completed.length ? `${a.completed.length} earned` : "Earn one by finishing a roadmap"}
          icon={<><circle cx="12" cy="9" r="5.5" /><path d="m8.5 13.5-1.5 7 5-2.5 5 2.5-1.5-7" /></>} />
      </ul>

      <section className="mt-10 grid gap-4" aria-labelledby="skillsH">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="grid gap-1">
            <h2 id="skillsH" className="m-0 font-display text-[1.3rem] font-bold tracking-[-.02em]">Your skills</h2>
            <p className="m-0 text-[.92rem] text-muted">What you’ve learned, roadmap by roadmap.</p>
          </div>
          {skills.length > 0 && <Link href="/account/roadmaps" className="text-[.92rem] font-semibold text-route hover:underline">Manage roadmaps</Link>}
        </div>
        {skills.length ? (
          <>
            {a.completed.length > 0 && (
              <ul className="m-0 flex list-none flex-wrap gap-2 p-0" aria-label="Completed skills">
                {a.completed.map((s) => (
                  <li key={s.slug} className="inline-flex items-center gap-1.5 rounded-full border border-done/35 bg-done-soft px-3 py-1 text-[.86rem] font-semibold text-done">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                    {s.title}
                  </li>
                ))}
              </ul>
            )}
            <ul className="m-0 grid list-none gap-3 p-0 lg:grid-cols-2">
              {(showAll ? skills : skills.slice(0, 6)).map((s) => <SkillCard key={s.slug} s={s} />)}
            </ul>
            {skills.length > 6 && (
              <button type="button" onClick={() => setShowAll(!showAll)} className={btnGhost + " w-fit"}>
                {showAll ? "Show fewer" : `Show all ${skills.length} skills`}
              </button>
            )}
          </>
        ) : (
          <p className="m-0 rounded-2xl border border-dashed border-line p-5 text-muted">
            Nothing yet. <Link href="/roadmaps" className="font-semibold text-route hover:underline">Pick a roadmap</Link> and your progress shows up here.
          </p>
        )}
      </section>

      <section className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line p-5" aria-labelledby="acctH">
        <div className="grid max-w-[58ch] gap-1">
          <h2 id="acctH" className="m-0 font-display text-[1.05rem] font-bold">Account</h2>
          <p className="m-0 text-[.88rem] leading-relaxed text-muted">
            Your roadmaps and habits sync to this account on every device you sign in on.
            Your name and photo come from {p.provider ?? "your sign-in provider"}; change them there.
          </p>
        </div>
        <button type="button" disabled={busy} onClick={() => { setBusy(true); signOut(); }}
          className="inline-flex h-10 items-center rounded-xl border border-danger/40 px-4 text-[.92rem] font-semibold text-danger transition-colors hover:bg-danger/10 disabled:opacity-60 max-sm:w-full max-sm:justify-center">
          {busy ? "Signing out…" : "Sign out"}
        </button>
      </section>
    </>
  );
}

function Stat({ n, l, tone }: { n: number; l: string; tone?: "done" }) {
  return (
    <div className="grid content-center gap-1 px-4 py-4 sm:px-6">
      <dt className="order-2 text-[.78rem] leading-snug text-muted sm:text-[.84rem]">{l}</dt>
      <dd className={"order-1 m-0 font-display text-[1.4rem] leading-none font-bold tabular-nums sm:text-[1.65rem] " + (tone === "done" ? "text-done" : "")}>{n}</dd>
    </div>
  );
}

const TONES = {
  highlight: "bg-highlight/12 text-highlight",
  route: "bg-route-soft text-route",
  done: "bg-done-soft text-done",
} as const;

function QuickLink({ href, title, sub, icon, tone }: { href: string; title: string; sub: React.ReactNode; icon: React.ReactNode; tone: keyof typeof TONES }) {
  return (
    <li>
      <Link href={href} className="group flex h-full items-center gap-3.5 rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-muted">
        <span aria-hidden="true" className={"grid size-11 flex-none place-items-center rounded-xl " + TONES[tone]}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{icon}</svg>
        </span>
        <span className="grid min-w-0 flex-1 gap-0.5">
          <b className="font-display text-[1.02rem]">{title}</b>
          <span className="text-[.84rem] leading-snug text-muted">{sub}</span>
        </span>
        <span aria-hidden="true" className="text-muted transition group-hover:translate-x-0.5 group-hover:text-ink">→</span>
      </Link>
    </li>
  );
}

/** One skill: its cover, where you are, and how much is done, phase by phase. */
function SkillCard({ s }: { s: RoadmapStat }) {
  const states = s.phaseStates.split("");
  const track = `/roadmaps/${s.slug}/track`;
  return (
    <li style={{ "--tint": s.cover?.tint ?? "124 149 255" } as React.CSSProperties}
      className={"grid gap-3.5 rounded-2xl border p-4 " + (s.complete ? "border-done/35 bg-[linear-gradient(135deg,var(--done-soft),var(--surface)_70%)]" : "border-line bg-surface")}>
      <div className="flex items-center gap-3.5">
        <Link href={track} tabIndex={-1} aria-hidden="true" className="relative size-14 flex-none overflow-hidden rounded-xl bg-[#111a30] ring-1 ring-white/10">
          {s.cover && <RoadmapCoverThumb cover={s.cover} size={56} />}
        </Link>
        <div className="grid min-w-0 flex-1 gap-0.5">
          <span className="text-[.7rem] font-semibold tracking-[.05em] text-muted uppercase">{s.category}</span>
          <Link href={track} className="truncate font-display text-[1.08rem] font-bold tracking-[-.01em] hover:text-route">{s.title}</Link>
          <span className="truncate text-[.84rem] text-muted">
            {s.complete ? (s.completedAt ? `Finished ${new Date(s.completedAt).toLocaleDateString(undefined, { month: "short", year: "numeric" })}` : "Every phase finished")
              : s.current ? <>Phase {s.current.num} · <span className="text-ink">{s.current.title}</span></> : null}
          </span>
        </div>
        <b className={"flex-none font-display text-[1.3rem] leading-none tabular-nums " + (s.complete ? "text-done" : "")}>
          {s.complete
            ? <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-label="Completed"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
            : `${s.pct}%`}
        </b>
      </div>
      <div className="grid gap-1.5">
        {/* one block per phase: green done, blue started, grey not started */}
        <div className="flex gap-[3px]" role="img" aria-label={`${s.phasesDone} of ${s.phaseCount} phases complete`}>
          {states.map((c, i) => (
            <span key={i} title={`Phase ${i + 1}: ${c === "d" ? "complete" : c === "s" ? "in progress" : "not started"}`}
              className={"h-2 flex-1 rounded-full " + (c === "d" ? "bg-done" : c === "s" ? "bg-route" : "bg-sunk")} />
          ))}
        </div>
        <span className="flex flex-wrap justify-between gap-x-3 text-[.82rem] text-muted">
          <span><b className="font-semibold text-ink">{s.done}</b> of {s.total} topics</span>
          <span>{s.phasesDone}/{s.phaseCount} phases</span>
        </span>
      </div>
    </li>
  );
}

function Chip({ children, tone }: { children: React.ReactNode; tone?: "done" }) {
  return <li className={"rounded-full border px-2.5 py-0.5 " + (tone === "done" ? "border-done/30 bg-done-soft text-done" : "border-line bg-bg/40 text-muted")}>{children}</li>;
}
