import { Suspense } from "react";
import { Avatar } from "@/components/account/AccountShell";
import { AdminGate } from "@/components/admin/AdminGate";
import { IconAward, IconMap, IconUsers, InsightsUnavailable, PageHead, Panel, Stat, colLabel, initialsOf } from "@/components/admin/ui";
import { INSIGHTS_TZ, adminInsights } from "@/lib/adminInsights";
import { checkAdmin } from "@/lib/supabase/admin";

export const metadata = { title: "Certificates" };

/** Every certificate learners have earned (a roadmap completed), newest first. */
export default function AdminCertificatesPage() {
  return (
    <Suspense fallback={<div className="py-24 text-center text-muted" aria-busy="true">Loading…</div>}>
      <Certificates />
    </Suspense>
  );
}

const date = (ms: number) => new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: INSIGHTS_TZ });

async function Certificates() {
  const check = await checkAdmin();
  if (!check.ok) return <AdminGate check={check} />;
  const res = await adminInsights();
  if (!res.ok) return <InsightsUnavailable reason={res.reason} message={res.message} />;

  const rows = res.data.users.flatMap((u) => u.roadmaps.filter((r) => r.complete).map((r) => ({ u, r, at: r.completedAt ?? r.updatedAt })))
    .sort((a, b) => b.at - a.at);
  const learners = new Set(rows.map((x) => x.u.id)).size;
  const byRoadmap = new Map<string, number>();
  for (const x of rows) byRoadmap.set(x.r.title, (byRoadmap.get(x.r.title) ?? 0) + 1);
  const top = [...byRoadmap.entries()].sort((a, b) => b[1] - a[1])[0];

  return (
    <div className="grid gap-6">
      <PageHead title="Certificates">A learner earns one when they finish every required topic of a roadmap.</PageHead>

      <dl className="m-0 grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-3">
        <Stat lead label="Certificates earned" value={rows.length} icon={<IconAward />} />
        <Stat label="Learners with one" value={learners} icon={<IconUsers />} />
        <Stat label="Roadmaps finished" value={byRoadmap.size} icon={<IconMap />} tone="highlight"
          note={top ? `Most often: ${top[0]} (${top[1]})` : undefined} />
      </dl>

      <Panel id="ct-h" title="Earned certificates" icon={<IconAward />} meta={`${rows.length} in all`}>
        {rows.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-[.9rem]">
              <thead>
                <tr className="bg-sunk/40">
                  {["Learner", "Roadmap", "Topics", "Earned"].map((h) => <th key={h} scope="col" className={colLabel + " px-4 py-2.5 sm:px-5"}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ u, r, at }) => (
                  <tr key={u.id + r.slug} className="border-t border-line">
                    <th scope="row" className="px-4 py-3 text-left font-normal sm:px-5">
                      <span className="flex min-w-0 items-center gap-3">
                        <Avatar profile={{ avatar: u.avatar ?? undefined, initials: initialsOf(u.name) }} size={34} />
                        <span className="grid min-w-0 leading-tight">
                          <b className="truncate font-semibold">{u.name}</b>
                          <span className="truncate text-[.78rem] text-muted">{u.email}</span>
                        </span>
                      </span>
                    </th>
                    <td className="px-4 py-3 font-semibold sm:px-5">{r.title}</td>
                    <td className="px-4 py-3 text-muted tabular-nums sm:px-5">{r.done}/{r.total}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-muted sm:px-5">{date(at)}{!r.completedAt && <span title="Date of the last update; the completion date wasn't recorded"> *</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="m-0 p-5 text-muted">No one has finished a roadmap yet.</p>}
      </Panel>
    </div>
  );
}
