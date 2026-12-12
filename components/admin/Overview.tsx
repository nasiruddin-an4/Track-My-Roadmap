/*
 * The admin home: a banner with the month's finding, four key figures, sign-ups per day beside who is active,
 * then the newest learners and the topics that most need a video. Every figure comes from real data; there are
 * no decorative trend lines.
 */
import Link from "next/link";
import { Avatar } from "@/components/account/AccountShell";
import { HeroArt } from "@/components/admin/HeroArt";
import { SignupsChart } from "@/components/admin/SignupsChart";
import {
  IconAward, IconBars, IconCalendar, IconCheck, IconPlay, IconPulse, IconUsers, Meter, Panel, colLabel, pct, pillLink,
} from "@/components/admin/ui";
import { INSIGHTS_TZ, type Insights, type InsightUser } from "@/lib/adminInsights";

const DAY = 864e5;
const n = (v: number) => v.toLocaleString("en-US");
const plural = (v: number, one: string, many: string) => `${n(v)} ${v === 1 ? one : many}`;
const date = (ms: number) => new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: INSIGHTS_TZ });

export function OverviewView({ data }: { data: Insights }) {
  const { totals: t, signups, needsVideo, users, generatedAt } = data;
  const started = users.filter((u) => u.roadmaps.length > 0).length;
  const certified = users.filter((u) => u.certificates > 0).length;
  const newest = [...users].sort((a, b) => b.joined - a.joined).slice(0, 6);

  // accounts in total on each of the last 30 days, for the users card's line
  const before = t.users - signups.reduce((a, d) => a + d.count, 0);
  const growth = signups.map((_, i) => before + signups.slice(0, i + 1).reduce((a, d) => a + d.count, 0));

  return (
    <div className="grid gap-5">
      <Banner new30={t.new30} active7={t.active7} />

      <dl className="m-0 grid grid-cols-[repeat(auto-fit,minmax(min(100%,230px),1fr))] gap-4">
        <Card label="Users" value={t.users} icon={<IconUsers />}
          note={<><span className="font-semibold text-done">↑ {n(t.new7)}</span> this week · +{n(t.new1)} today</>}
          extra={<Spark values={growth} label={`Accounts over the last 30 days: from ${n(growth[0])} to ${n(t.users)}`} />} />
        <Card label="Active this week" value={t.active7} icon={<IconPulse />}
          note={`${n(t.active1)} today · ${n(t.active30)} this month`}
          extra={<Meter pct={pct(t.active7, t.users)} tone="route" />} />
        <Card label="Topics ticked" value={t.topicsDone} icon={<IconCheck />}
          note={started ? `${n(Math.round(t.topicsDone / started))} per learner who started` : "No one has started yet"} />
        <Card label="Certificates earned" value={t.certificates} icon={<IconAward />} accent
          note={`${n(t.habitUsers)} use the habit tracker`} />
      </dl>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Panel id="su-h" title="Sign-ups per day" icon={<IconUsers />} line={false}
          meta={<span className="inline-flex h-8 items-center gap-2 rounded-lg border border-line px-3 font-semibold text-ink"><IconCalendar />Last 30 days</span>}>
          <div className="px-4 pt-2 pb-4 sm:px-5">
            <SignupsChart data={signups} />
          </div>
        </Panel>
        <Activity users={t.users} active={t.active7} started={started} certified={certified} />
      </div>

      <div className="grid gap-5 xl:grid-cols-2 xl:items-start">
        <RecentUsers users={newest} now={generatedAt} />
        <NeedsVideos rows={needsVideo.slice(0, 6)} />
      </div>
    </div>
  );
}

/* ---------- banner ---------- */

function Banner({ new30, active7 }: { new30: number; active7: number }) {
  return (
    <section aria-labelledby="ov-h" className="relative isolate overflow-hidden rounded-2xl border border-line bg-surface">
      <HeroArt className="absolute inset-y-0 right-0 -z-10 h-full w-full sm:w-[78%]" />
      {/* keeps the words readable where the picture runs under them */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-r from-surface from-25% via-surface/85 via-50% to-transparent max-sm:via-surface/90" />
      <div className="grid max-w-[560px] gap-2 px-5 py-7 sm:px-8 sm:py-9">
        <h1 id="ov-h" className="m-0 font-display text-[clamp(2rem,4vw,2.9rem)] leading-[1.05] font-bold tracking-[-.03em]">Overview</h1>
        <p className="m-0 text-[1rem] text-ink/90">
          {plural(new30, "person", "people")} joined in the last 30 days; {plural(active7, "learner was", "learners were")} active this week.
        </p>
        <p className="m-0 text-[.88rem] text-muted">Days follow Bangladesh time. &ldquo;Active&rdquo; means ticked a topic or habit.</p>
      </div>
    </section>
  );
}

/* ---------- key figures ---------- */

function Card({ label, value, note, icon, extra, accent }: {
  label: string; value: number; note?: React.ReactNode; icon: React.ReactNode; extra?: React.ReactNode; accent?: boolean;
}) {
  return (
    <div className="grid content-start gap-3 rounded-2xl border border-line bg-surface p-4 sm:p-5">
      <dt className="flex items-center gap-2.5 text-[.92rem] font-semibold">
        <span aria-hidden="true" className={"grid size-9 place-items-center rounded-xl " + (accent ? "bg-highlight/15 text-highlight" : "bg-route-soft text-route")}>{icon}</span>
        {label}
      </dt>
      <dd className="m-0 grid gap-1.5">
        <span className="font-display text-[2.4rem] leading-none font-bold tracking-[-.02em] tabular-nums">{n(value)}</span>
        {note && <span className="text-[.84rem] text-muted">{note}</span>}
        {extra && <span className="mt-1 block">{extra}</span>}
      </dd>
    </div>
  );
}

/** A small line of real values, no axes: rises with the data, filled faintly beneath. */
function Spark({ values, label }: { values: number[]; label: string }) {
  const W = 200, H = 36, min = Math.min(...values), max = Math.max(...values), span = max - min || 1;
  const pts = values.map((v, i) => [(i / Math.max(1, values.length - 1)) * W, H - 3 - ((v - min) / span) * (H - 6)]);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={label} className="block h-9 w-full">
      <path d={`${line}L${W} ${H}L0 ${H}Z`} fill="var(--route)" opacity=".14" />
      <path d={line} fill="none" stroke="var(--route)" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/* ---------- who is active ---------- */

function Activity({ users, active, started, certified }: { users: number; active: number; started: number; certified: number }) {
  const p = pct(active, users), R = 52, C = 2 * Math.PI * R;
  return (
    <Panel id="ac-h" title="Learner activity" icon={<IconBars />} line={false}>
      <div className="grid items-center gap-x-6 gap-y-5 px-4 pt-4 pb-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:px-5">
        <div className="relative mx-auto size-[140px]">
          <svg viewBox="0 0 132 132" className="size-full -rotate-90" role="img" aria-label={`${p}% of accounts were active this week`}>
            <circle cx="66" cy="66" r={R} fill="none" stroke="var(--sunk)" strokeWidth="16" />
            {active > 0 && <circle cx="66" cy="66" r={R} fill="none" stroke="var(--route)" strokeWidth="16" strokeLinecap="round"
              strokeDasharray={`${(C * p) / 100} ${C}`} />}
          </svg>
          <div className="absolute inset-0 grid place-content-center text-center">
            <b className="font-display text-[1.9rem] leading-none font-bold tabular-nums">{p}%</b>
            <span className="mt-1 text-[.78rem] text-muted">active this week</span>
          </div>
        </div>
        <dl className="m-0 grid gap-2.5 text-[.9rem]">
          <Row dot="bg-route" label="Active this week" value={active} of={users} />
          <Row dot="bg-sunk" label="Not active this week" value={users - active} of={users} />
          <div className="my-1 border-t border-line" />
          <Row label="Started a roadmap" value={started} of={users} />
          <Row label="Earned a certificate" value={certified} of={users} />
        </dl>
      </div>
    </Panel>
  );
}

function Row({ dot, label, value, of }: { dot?: string; label: string; value: number; of: number }) {
  return (
    <div className="flex items-center gap-2.5">
      <dt className="flex min-w-0 flex-1 items-center gap-2.5 text-muted">
        {dot ? <span aria-hidden="true" className={"size-2.5 flex-none rounded-full " + dot} /> : <span aria-hidden="true" className="size-2.5 flex-none" />}
        {label}
      </dt>
      <dd className="m-0 tabular-nums"><b className="font-semibold">{n(value)}</b> <span className="text-muted">({pct(value, of)}%)</span></dd>
    </div>
  );
}

/* ---------- lists ---------- */

function status(u: InsightUser, now: number) {
  if (!u.lastActive) return { text: "Not started", cls: "bg-sunk text-muted" };
  return now - u.lastActive <= 7 * DAY ? { text: "Active", cls: "bg-done-soft text-done" } : { text: "Inactive", cls: "bg-sunk text-muted" };
}

function RecentUsers({ users, now }: { users: InsightUser[]; now: number }) {
  return (
    <Panel id="nw-h" title="Recent users" icon={<IconUsers />} meta={<Link href="/admin/users" className={pillLink}>View all <span aria-hidden="true">→</span></Link>}>
      {users.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[440px] border-collapse text-[.9rem]">
            <thead>
              <tr className="bg-sunk/40">
                {["User", "Joined", "Activity"].map((h) => <th key={h} scope="col" className={colLabel + " px-4 py-2.5 sm:px-5"}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const initials = u.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "?";
                const s = status(u, now);
                return (
                  <tr key={u.id} className="border-t border-line">
                    <th scope="row" className="px-4 py-2.5 text-left font-normal sm:px-5">
                      <span className="flex min-w-0 items-center gap-3">
                        <Avatar profile={{ avatar: u.avatar ?? undefined, initials }} size={34} />
                        <span className="grid min-w-0 leading-tight">
                          <b className="truncate font-semibold">{u.name}</b>
                          <span className="truncate text-[.78rem] text-muted">{u.roadmaps[0]?.title ?? "No roadmap yet"}</span>
                        </span>
                      </span>
                    </th>
                    <td className="px-4 py-2.5 whitespace-nowrap text-muted sm:px-5">{date(u.joined)}</td>
                    <td className="px-4 py-2.5 sm:px-5"><span className={"rounded-md px-2.5 py-1 text-[.78rem] font-semibold whitespace-nowrap " + s.cls}>{s.text}</span></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : <p className="m-0 p-5 text-muted">No accounts yet.</p>}
    </Panel>
  );
}

function NeedsVideos({ rows }: { rows: Insights["needsVideo"] }) {
  return (
    <Panel id="nv-h" title="Needs a video most" icon={<IconPlay />} sub="Topics learners are on now, with no video yet."
      meta={<Link href="/admin/videos" className={pillLink}>Videos <span aria-hidden="true">→</span></Link>}>
      {rows.length ? (
        <ol className="m-0 list-none p-0">
          {rows.map((r, i) => (
            <li key={r.slug + r.key} className="border-b border-line last:border-b-0">
              <Link href={`/admin/videos/${r.slug}`} className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-sunk/40 sm:px-5">
                <span aria-hidden="true" className="grid size-7 flex-none place-items-center rounded-full bg-sunk text-[.78rem] font-semibold text-muted tabular-nums">{i + 1}</span>
                <span className="grid min-w-0 flex-1">
                  <b className="truncate text-[.93rem] font-semibold">{r.topic}</b>
                  <span className="truncate text-[.8rem] text-muted">{r.roadmap}</span>
                </span>
                <span className="rounded-full bg-highlight/15 px-2.5 py-1 text-[.78rem] font-semibold whitespace-nowrap text-highlight tabular-nums">
                  {plural(r.waiting, "learner", "learners")}
                </span>
                <span aria-hidden="true" className="text-muted transition-transform group-hover:translate-x-0.5">→</span>
              </Link>
            </li>
          ))}
        </ol>
      ) : <p className="m-0 p-5 text-muted">Every topic learners are on has a video.</p>}
    </Panel>
  );
}
