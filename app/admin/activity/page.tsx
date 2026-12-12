import { Suspense } from "react";
import { Avatar } from "@/components/account/AccountShell";
import { AdminGate } from "@/components/admin/AdminGate";
import { InsightsUnavailable, PageHead, Panel, Stat, IconPulse, IconUsers, IconAward, initialsOf } from "@/components/admin/ui";
import { INSIGHTS_TZ, adminInsights, type InsightUser } from "@/lib/adminInsights";
import { checkAdmin } from "@/lib/supabase/admin";

export const metadata = { title: "Activity" };

/** Everything learners have done lately, newest first: sign-ups, progress on a roadmap, certificates earned. */
export default function AdminActivityPage() {
  return (
    <Suspense fallback={<div className="py-24 text-center text-muted" aria-busy="true">Loading…</div>}>
      <Activity />
    </Suspense>
  );
}

type Kind = "joined" | "progress" | "certificate";
type Event = { at: number; kind: Kind; user: InsightUser; text: React.ReactNode; detail?: string };

const day = (ms: number) => new Intl.DateTimeFormat("en-CA", { timeZone: INSIGHTS_TZ }).format(ms);
const time = (ms: number) => new Date(ms).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: INSIGHTS_TZ });
const KIND: Record<Kind, { label: string; cls: string }> = {
  joined: { label: "Joined", cls: "bg-route-soft text-route" },
  progress: { label: "Progress", cls: "bg-sunk text-ink" },
  certificate: { label: "Certificate", cls: "bg-highlight/15 text-highlight" },
};

async function Activity() {
  const check = await checkAdmin();
  if (!check.ok) return <AdminGate check={check} />;
  const res = await adminInsights();
  if (!res.ok) return <InsightsUnavailable reason={res.reason} message={res.message} />;
  const { users, totals: t, generatedAt: now } = res.data;

  const events: Event[] = [];
  for (const u of users) {
    if (u.joined) events.push({ at: u.joined, kind: "joined", user: u, text: <>joined Track My Roadmap</> });
    for (const r of u.roadmaps) {
      if (r.updatedAt) events.push({ at: r.updatedAt, kind: "progress", user: u, text: <>worked on <b className="font-semibold">{r.title}</b></>, detail: `${r.done} of ${r.total} topics · ${r.pct}%` });
      if (r.completedAt) events.push({ at: r.completedAt, kind: "certificate", user: u, text: <>earned the <b className="font-semibold">{r.title}</b> certificate</> });
    }
  }
  events.sort((a, b) => b.at - a.at);
  const shown = events.slice(0, 80);

  // group by day (Bangladesh time), with Today / Yesterday for the latest two
  const today = day(now), yesterday = day(now - 864e5);
  const groups: { key: string; label: string; items: Event[] }[] = [];
  for (const e of shown) {
    const k = day(e.at);
    let g = groups[groups.length - 1];
    if (!g || g.key !== k) {
      const label = k === today ? "Today" : k === yesterday ? "Yesterday"
        : new Date(e.at).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: INSIGHTS_TZ });
      groups.push((g = { key: k, label, items: [] }));
    }
    g.items.push(e);
  }

  return (
    <div className="grid gap-6">
      <PageHead title="Activity">What learners have done lately, newest first. Times follow Bangladesh time.</PageHead>

      <dl className="m-0 grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-3">
        <Stat lead label="Active today" value={t.active1} icon={<IconPulse />} note={`${t.active7} this week · ${t.active30} this month`} />
        <Stat label="Joined this week" value={t.new7} icon={<IconUsers />} note={`${t.new1} today · ${t.new30} this month`} />
        <Stat label="Certificates earned" value={t.certificates} icon={<IconAward />} tone="highlight" />
      </dl>

      <Panel id="feed-h" title="Latest activity" icon={<IconPulse />} meta={events.length > shown.length ? `Latest ${shown.length} of ${events.length}` : `${events.length} events`}>
        {groups.length ? (
          <div className="grid">
            {groups.map((g) => (
              <section key={g.key} aria-label={g.label}>
                <h3 className="m-0 border-b border-line bg-sunk/40 px-4 py-2 text-[.82rem] font-semibold text-muted sm:px-5">{g.label}</h3>
                <ul className="m-0 list-none p-0">
                  {g.items.map((e, i) => (
                    <li key={g.key + i} className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-b-0 sm:px-5">
                      <Avatar profile={{ avatar: e.user.avatar ?? undefined, initials: initialsOf(e.user.name) }} size={34} />
                      <span className="grid min-w-0 flex-1 leading-snug">
                        <span className="truncate text-[.92rem]"><b className="font-semibold">{e.user.name}</b> {e.text}</span>
                        {e.detail && <span className="truncate text-[.8rem] text-muted">{e.detail}</span>}
                      </span>
                      <span className={"hidden rounded-md px-2 py-0.5 text-[.74rem] font-semibold sm:inline " + KIND[e.kind].cls}>{KIND[e.kind].label}</span>
                      <span className="w-16 text-right text-[.8rem] whitespace-nowrap text-muted tabular-nums">{time(e.at)}</span>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        ) : <p className="m-0 p-5 text-muted">Nothing has happened yet.</p>}
      </Panel>
    </div>
  );
}
