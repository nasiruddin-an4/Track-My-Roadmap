import Link from "next/link";
import { Suspense } from "react";
import { AdminGate } from "@/components/admin/AdminGate";
import { IconAward, IconCheck, IconMap, IconUsers, InsightsUnavailable, Meter, PageHead, Panel, Stat, colLabel, pct } from "@/components/admin/ui";
import { roadmapSummaries } from "@/lib/adminData";
import { adminInsights } from "@/lib/adminInsights";
import { checkAdmin } from "@/lib/supabase/admin";

export const metadata = { title: "Roadmaps" };

/** Every roadmap: how many learners are on it, how far they get, where they are, and its video coverage. */
export default function AdminRoadmapsPage() {
  return (
    <Suspense fallback={<div className="py-24 text-center text-muted" aria-busy="true">Loading…</div>}>
      <Roadmaps />
    </Suspense>
  );
}

async function Roadmaps() {
  const check = await checkAdmin();
  if (!check.ok) return <AdminGate check={check} />;
  const [res, all] = await Promise.all([adminInsights(), roadmapSummaries()]);
  if (!res.ok) return <InsightsUnavailable reason={res.reason} message={res.message} />;

  const use = new Map(res.data.roadmaps.map((r) => [r.slug, r]));
  const rows = all.map((s) => ({ ...s, use: use.get(s.slug) }))
    .sort((a, b) => (b.use?.started ?? 0) - (a.use?.started ?? 0) || a.title.localeCompare(b.title));
  const max = Math.max(1, ...rows.map((r) => r.use?.started ?? 0));
  const inUse = rows.filter((r) => r.use).length;
  const learners = res.data.users.filter((u) => u.roadmaps.length).length;
  const completed = rows.reduce((a, r) => a + (r.use?.completed ?? 0), 0);
  const cols = "lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,1fr)_96px]";

  return (
    <div className="grid gap-6">
      <PageHead title="Roadmaps">Which roadmaps learners use, how far they get and where they are now. The phase most learners are on is the one to strengthen first.</PageHead>

      <dl className="m-0 grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-3">
        <Stat lead label="Roadmaps in use" value={inUse} of={rows.length} icon={<IconMap />} />
        <Stat label="Learners on a roadmap" value={learners} icon={<IconUsers />} note={`of ${res.data.totals.users} accounts`} />
        <Stat label="Topics ticked" value={res.data.totals.topicsDone} icon={<IconCheck />} />
        <Stat label="Completed" value={completed} icon={<IconAward />} tone="highlight" note="roadmaps finished by learners" />
      </dl>

      <Panel id="rm-h" title="All roadmaps" icon={<IconMap />} meta={`${rows.length} roadmaps`}>
        <div className={"hidden gap-4 border-b border-line bg-sunk/40 px-5 py-2.5 lg:grid " + cols}>
          {["Roadmap", "Learners", "Avg progress", "Video coverage", ""].map((h, i) => <span key={i} className={colLabel}>{h}</span>)}
        </div>
        <ul className="m-0 list-none p-0">
          {rows.map((r) => {
            const cover = pct(r.topics, r.total);
            return (
              <li key={r.slug} className={"grid items-center gap-x-4 gap-y-2.5 border-b border-line px-4 py-3.5 last:border-b-0 sm:px-5 " + cols}>
                <span className="grid min-w-0">
                  <b className="truncate text-[.95rem] font-semibold">{r.title}</b>
                  <span className="truncate text-[.8rem] text-muted">
                    {r.category}{r.use?.stuck ? ` · most on phase ${r.use.stuck.num}: ${r.use.stuck.title}` : ""}
                  </span>
                </span>
                <span className="flex items-center gap-2.5">
                  <span className="text-[.8rem] text-muted lg:hidden">Learners</span>
                  <span className="block h-2 flex-1 overflow-hidden rounded-full bg-sunk" aria-hidden="true">
                    <i className="block h-full rounded-full bg-route" style={{ width: ((r.use?.started ?? 0) / max) * 100 + "%" }} />
                  </span>
                  <span className="w-8 text-right text-[.88rem] font-semibold tabular-nums">{r.use?.started ?? 0}</span>
                </span>
                <span className="flex items-center gap-2.5">
                  <span className="text-[.8rem] text-muted lg:hidden">Progress</span>
                  {r.use ? <><Meter pct={r.use.avgPct} className="flex-1" /><span className="w-10 text-right text-[.84rem] text-muted tabular-nums">{r.use.avgPct}%</span></>
                    : <span className="text-[.84rem] text-muted">No learners yet</span>}
                </span>
                <span className="flex items-center gap-2.5">
                  <span className="text-[.8rem] text-muted lg:hidden">Videos</span>
                  <Meter pct={cover} tone="muted" className="flex-1" />
                  <span className="w-10 text-right text-[.84rem] text-muted tabular-nums">{cover}%</span>
                </span>
                <span className="flex gap-1.5 lg:justify-end">
                  <Link href={`/admin/videos/${r.slug}`} className="rounded-lg border border-line px-2.5 py-1 text-[.8rem] font-semibold hover:border-muted">Videos</Link>
                  <Link href={`/roadmaps/${r.slug}`} target="_blank" aria-label={`Open ${r.title} on the site`} className="rounded-lg border border-line px-2.5 py-1 text-[.8rem] font-semibold text-muted hover:border-muted hover:text-ink">↗</Link>
                </span>
              </li>
            );
          })}
        </ul>
      </Panel>
    </div>
  );
}
