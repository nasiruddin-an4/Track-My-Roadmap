import Link from "next/link";
import { Suspense } from "react";
import { AdminGate } from "@/components/admin/AdminGate";
import { IconCheck, IconFlag, IconMap, IconPlay, Meter, PageHead, Stat, pct } from "@/components/admin/ui";
import { VideoRoadmaps, type VideoRoadmap } from "@/components/admin/VideoRoadmaps";
import { roadmapSummaries } from "@/lib/adminData";
import { roadmapCover } from "@/lib/roadmapCovers";
import { checkAdmin } from "@/lib/supabase/admin";

export const metadata = { title: "Videos" };

/** Video coverage: totals, then every roadmap with how many of its topics have a recommended video. */
export default function AdminVideosPage() {
  return (
    <Suspense fallback={<div className="py-24 text-center text-muted" aria-busy="true">Loading…</div>}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const check = await checkAdmin();
  if (!check.ok) return <AdminGate check={check} />;
  const rows = await roadmapSummaries();
  const links = rows.reduce((a, r) => a + r.resources, 0);
  const covered = rows.reduce((a, r) => a + r.topics, 0);
  const total = rows.reduce((a, r) => a + r.total, 0);
  const complete = rows.filter((r) => r.total > 0 && r.topics === r.total).length;

  const missing = total - covered;
  const closest = rows.filter((r) => r.total > r.topics).sort((a, b) => (a.total - a.topics) - (b.total - b.topics))[0];
  const cards: VideoRoadmap[] = rows.map((r) => ({ ...r, cover: roadmapCover(r.slug, r.category) }));

  return (
    <div className="grid gap-8">
      <PageHead title="Videos">
        Add the best YouTube video, playlist or channel for each topic. Learners see them right under the topic in their tracker.
      </PageHead>

      <dl className="m-0 grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-3">
        <Stat lead label="Topics covered" value={covered} of={total} icon={<IconCheck />}
          note={<><Meter pct={pct(covered, total)} tone="route" className="mb-2" /><b className="font-semibold text-done">{pct(covered, total)}%</b> of all topics have a video</>} />
        <Stat label="Still need a video" value={missing} icon={<IconPlay />} tone="highlight"
          note={`across ${rows.length - complete} roadmaps`} />
        <Stat label="Recommended links" value={links} icon={<IconMap />}
          note={covered ? `${(links / covered).toFixed(1)} per covered topic` : undefined} />
        <Stat label="Roadmaps fully covered" value={complete} of={rows.length} icon={<IconFlag />} tone="done"
          note={closest ? <>Closest: <Link href={`/admin/videos/${closest.slug}`} className="font-semibold text-ink hover:underline">{closest.title}</Link>, {closest.total - closest.topics} to go</> : "Every roadmap is covered"} />
      </dl>

      <VideoRoadmaps rows={cards} />
    </div>
  );
}
