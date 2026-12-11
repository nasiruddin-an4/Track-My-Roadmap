"use client";

import { useState } from "react";
import { useAccount } from "@/components/account/AccountData";
import { Avatar } from "@/components/account/AccountShell";
import { NETWORKS, type Network } from "@/components/account/shareNetworks";
import { PageHead } from "@/components/account/ui";
import { SITE_URL } from "@/lib/site";
import { copyDialog } from "@/components/dialog";

const INVITE = "I’m tracking my tech learning on Track My Roadmap: free step-by-step roadmaps and a habit tracker. Join me!";

/*
 * Friends needs its own tables (friend requests, what friends may see), so for now this shows what's coming, your
 * circle with room for friends, and ways to invite people to the site.
 */
export function FriendsView() {
  const a = useAccount();
  const [note, setNote] = useState<string | null>(null);
  const mine = a.inProgress[0] ?? a.roadmaps[0];

  /** The share sheet where there is one, else copy the invite. */
  async function invite() {
    setNote(null);
    if (navigator.share) {
      try { await navigator.share({ title: "Track My Roadmap", text: INVITE, url: SITE_URL }); return; }
      catch (e) { if ((e as Error)?.name === "AbortError") return; /* closed the share sheet; anything else: copy instead */ }
    }
    await copy(`${INVITE} ${SITE_URL}`, "Invite copied. Paste it into a message to a friend.");
  }

  async function copy(text: string, done: string) {
    try { await navigator.clipboard.writeText(text); setNote(done); }
    catch { void copyDialog("Copy this", text); }
  }

  function shareTo(n: Network) {
    setNote(null);
    const popup = window.open(n.url(INVITE, SITE_URL), "_blank", "width=680,height=720");
    if (popup) popup.opener = null;
    else setNote("Your browser blocked the window. Allow pop-ups, or copy the link instead.");
  }

  return (
    <>
      <PageHead title="Friends" lead="Learn together and keep each other going." />

      {/* what's coming, next to your circle with seats for friends */}
      <section aria-labelledby="friendsH" className="grid overflow-hidden rounded-[22px] border border-line bg-surface lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="grid content-center gap-4 p-5 sm:p-7">
          <span className="w-fit rounded-full bg-warm/12 px-3 py-1 text-[.76rem] font-semibold text-warm">Coming soon</span>
          <div className="grid gap-2">
            <h2 id="friendsH" className="m-0 font-display text-[clamp(1.45rem,2.6vw,1.85rem)] leading-tight font-bold tracking-[-.025em]">Learning is easier with friends</h2>
            <p className="m-0 max-w-[46ch] text-[.95rem] leading-relaxed text-muted">
              Soon you’ll be able to add friends, see which roadmaps they’re on and cheer each other on. Invite them now so they’re ready.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            <button type="button" onClick={invite}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-route px-5 text-[.95rem] font-semibold text-route-ink transition hover:brightness-110 max-sm:flex-1">
              <PlusUser /> Invite a friend
            </button>
            <button type="button" onClick={() => copy(SITE_URL, "Link copied.")}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-line px-4 text-[.92rem] font-semibold transition hover:border-muted">
              <CopyIcon /> Copy link
            </button>
          </div>
          {note && <p role="status" className="m-0 text-[.86rem] text-done">{note}</p>}
        </div>

        <div className="grid content-center gap-3 border-line bg-sunk/60 p-5 max-lg:border-t sm:p-7 lg:border-l">
          <span className="text-[.8rem] font-semibold tracking-[.06em] text-muted uppercase">Your circle</span>
          <ul className="m-0 grid list-none gap-2.5 p-0">
            <li className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-3">
              <Avatar profile={a.profile} size={42} />
              <span className="grid min-w-0 flex-1 gap-1">
                <span className="flex items-baseline justify-between gap-2">
                  <b className="truncate text-[.95rem]">{a.status === "loading" || !a.profile.firstName || a.profile.firstName === "You" ? "You" : `${a.profile.firstName} (you)`}</b>
                  {mine && <span className="font-mono text-[.78rem] text-muted">{mine.pct}%</span>}
                </span>
                <span className="truncate text-[.82rem] text-muted">{mine ? mine.title : "No roadmap yet"}</span>
                {mine && (
                  <span className="block h-1.5 overflow-hidden rounded-full bg-sunk">
                    <span className={"block h-full rounded-full " + (mine.complete ? "bg-done" : "bg-route")} style={{ width: Math.max(mine.pct, 3) + "%" }} />
                  </span>
                )}
              </span>
            </li>
            {[0, 1].map((i) => (
              <li key={i}>
                <button type="button" onClick={invite}
                  className="group flex w-full items-center gap-3 rounded-2xl border border-dashed border-line p-3 text-left transition-colors hover:border-route/60 hover:bg-route-soft/30">
                  <span className="grid size-[42px] flex-none place-items-center rounded-full border border-dashed border-muted/50 text-muted transition-colors group-hover:border-route group-hover:text-route">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
                  </span>
                  <span className="grid">
                    <b className="text-[.92rem] text-muted group-hover:text-ink">Invite a friend</b>
                    <span className="text-[.8rem] text-muted">Their progress will show up here</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* invite through an app */}
      <section aria-labelledby="inviteH" className="mt-4 grid gap-4 rounded-[22px] border border-line bg-surface p-5 sm:p-6">
        <div className="grid gap-1">
          <h2 id="inviteH" className="m-0 font-display text-[1.15rem] font-bold tracking-[-.015em]">Send an invite</h2>
          <p className="m-0 text-[.86rem] text-muted">Opens the app with a short message and a link to Track My Roadmap.</p>
        </div>
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          {NETWORKS.map((n) => (
            <li key={n.id}>
              <button type="button" onClick={() => shareTo(n)}
                className="inline-flex h-11 items-center gap-2.5 rounded-full border border-line bg-bg py-1 pr-4 pl-1.5 text-[.9rem] font-semibold transition hover:border-muted">
                <span className="grid size-8 place-items-center rounded-full text-white" style={{ background: n.color }}>{n.icon}</span>
                {n.label}
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* what friends will be able to do */}
      <section aria-labelledby="comingH" className="mt-10 grid gap-4">
        <h2 id="comingH" className="m-0 font-display text-[1.3rem] font-bold tracking-[-.02em]">What’s coming</h2>
        <ul className="m-0 grid list-none gap-3 p-0 md:grid-cols-3">
          <Feature tone="route" title="Add friends" icon={<><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0M18 8v6M15 11h6" /></>}>
            Send a request and learn side by side with people you know.
          </Feature>
          <Feature tone="done" title="See their roadmaps" icon={<path d="M9 4 3 6.5v13.5L9 17.5l6 2.5 6-2.5V4l-6 2.5L9 4Zm0 0v13.5m6-11V20" />}>
            Which roadmaps your friends are on and how far along they are.
          </Feature>
          <Feature tone="warm" title="Choose what they see" icon={<><rect x="4.5" y="10.5" width="15" height="10" rx="2" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></>}>
            You decide which roadmaps and habits your friends can see.
          </Feature>
        </ul>
      </section>
    </>
  );
}

const TONES = { route: "bg-route-soft text-route", done: "bg-done-soft text-done", warm: "bg-warm/12 text-warm" } as const;

function Feature({ title, icon, tone, children }: { title: string; icon: React.ReactNode; tone: keyof typeof TONES; children: React.ReactNode }) {
  return (
    <li className="flex gap-3.5 rounded-2xl border border-line bg-surface p-4 md:grid md:content-start md:gap-3 md:p-5">
      <span aria-hidden="true" className={"grid size-11 flex-none place-items-center rounded-xl " + TONES[tone]}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{icon}</svg>
      </span>
      <span className="grid content-start gap-1 md:gap-2">
        <b className="font-display text-[1.05rem]">{title}</b>
        <span className="text-[.9rem] leading-relaxed text-muted">{children}</span>
      </span>
    </li>
  );
}

function PlusUser() {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0M18 8v6M15 11h6" /></svg>;
}

function CopyIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" /></svg>;
}
