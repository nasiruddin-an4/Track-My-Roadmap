"use client";

/*
 * Every roadmap as a card (its cover, how many topics have a video, how many still need one), with search,
 * a filter and a sort, so the next roadmap to work on is easy to find. Each card opens that roadmap's editor.
 */
import Link from "next/link";
import { useMemo, useState } from "react";
import { Meter, pct } from "@/components/admin/ui";
import { Check, Close, Search } from "@/components/icons";
import { RoadmapCoverArt } from "@/components/roadmap/RoadmapCoverCard";
import type { RoadmapCover } from "@/lib/roadmapCovers";

export type VideoRoadmap = { slug: string; title: string; category: string; total: number; topics: number; resources: number; cover: RoadmapCover };

type Show = "all" | "todo" | "done";
type Sort = "todo" | "least" | "az";
const left = (r: VideoRoadmap) => r.total - r.topics;

export function VideoRoadmaps({ rows }: { rows: VideoRoadmap[] }) {
  const [q, setQ] = useState("");
  const [show, setShow] = useState<Show>("all");
  const [sort, setSort] = useState<Sort>("todo");

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    const out = rows.filter((r) =>
      (!s || r.title.toLowerCase().includes(s) || r.category.toLowerCase().includes(s)) &&
      (show === "all" || (show === "done") === (left(r) === 0)));
    const by: Record<Sort, (a: VideoRoadmap, b: VideoRoadmap) => number> = {
      todo: (a, b) => left(b) - left(a) || a.title.localeCompare(b.title),
      least: (a, b) => pct(a.topics, a.total) - pct(b.topics, b.total) || a.title.localeCompare(b.title),
      az: (a, b) => a.title.localeCompare(b.title),
    };
    return out.sort(by[sort]);
  }, [rows, q, show, sort]);

  return (
    <section aria-labelledby="vr-h" className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="vr-h" className="m-0 mr-auto text-[1.15rem] font-bold">
          Roadmaps <span className="font-normal text-muted tabular-nums">{list.length === rows.length ? rows.length : `${list.length} of ${rows.length}`}</span>
        </h2>
        <label className="flex h-11 min-w-0 flex-1 basis-60 items-center gap-2 rounded-[11px] border border-line bg-surface pr-2.5 pl-3 text-muted focus-within:border-route sm:max-w-80">
          <Search />
          <span className="vh">Find a roadmap</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") setQ(""); }}
            placeholder="Find a roadmap" autoComplete="off"
            className="h-10 min-w-0 flex-1 bg-transparent text-[.95rem] text-ink outline-none [&::-webkit-search-cancel-button]:hidden" />
          {q && <button type="button" aria-label="Clear search" className="grid place-items-center rounded-md p-1" onClick={() => setQ("")}><Close /></button>}
        </label>
        <div role="radiogroup" aria-label="Show" className="flex rounded-[11px] border border-line bg-surface p-1">
          {([["all", "All"], ["todo", "Needs videos"], ["done", "Complete"]] as [Show, string][]).map(([v, l]) => (
            <label key={v} className="cursor-pointer rounded-lg px-3 py-1.5 text-[.88rem] font-semibold text-muted has-checked:bg-sunk has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-route">
              <input type="radio" name="vr-show" value={v} checked={show === v} onChange={() => setShow(v)} className="vh" />{l}
            </label>
          ))}
        </div>
        <label className="flex h-11 items-center gap-2 rounded-[11px] border border-line bg-surface px-3 text-[.88rem] text-muted focus-within:border-route">
          Sort
          <select id="vr-sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)}
            className="h-10 bg-transparent font-semibold text-ink outline-none">
            <option value="todo">Most to do</option>
            <option value="least">Least covered</option>
            <option value="az">A to Z</option>
          </select>
        </label>
      </div>

      {list.length ? (
        <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(100%,270px),1fr))] gap-4 p-0">
          {list.map((r) => <Card key={r.slug} r={r} />)}
        </ul>
      ) : (
        <p className="m-0 rounded-2xl border border-dashed border-line px-6 py-12 text-center text-muted">
          {q.trim() ? `No roadmap matches “${q.trim()}”.` : show === "done" ? "No roadmap has a video for every topic yet." : "Every roadmap has a video for every topic."}
        </p>
      )}
    </section>
  );
}

function Card({ r }: { r: VideoRoadmap }) {
  const p = pct(r.topics, r.total), todo = left(r);
  return (
    <li className="grid">
      <Link href={`/admin/videos/${r.slug}`}
        className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-colors hover:border-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-route">
        <div className="relative aspect-[16/7] overflow-hidden bg-sunk">
          <RoadmapCoverArt cover={r.cover} sizes="(min-width: 1536px) 22vw, (min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw" />
          <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-14 bg-linear-to-t from-surface to-transparent" />
          <span className="absolute top-3 left-3 rounded-full bg-bg/80 px-2.5 py-1 text-[.74rem] font-semibold text-ink ring-1 ring-line">{r.category}</span>
        </div>
        <div className="grid flex-1 content-start gap-3 px-4 pt-1 pb-4">
          <div className="flex items-start justify-between gap-3">
            <h3 className="m-0 font-display text-[1.12rem] leading-tight font-bold">{r.title}</h3>
            <span aria-hidden="true" className="mt-0.5 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-ink">→</span>
          </div>
          <div className="grid gap-1.5">
            <div className="flex items-baseline justify-between gap-2 text-[.84rem] text-muted">
              <span><b className="font-display text-[1.25rem] font-bold text-ink tabular-nums">{p}%</b> covered</span>
              <span className="tabular-nums">{r.topics}/{r.total} topics</span>
            </div>
            <Meter pct={p} tone="route" />
          </div>
          <div className="flex items-center justify-between gap-2 text-[.82rem]">
            {todo
              ? <span className="rounded-full bg-highlight/15 px-2.5 py-1 font-semibold text-highlight tabular-nums">{todo} to go</span>
              : <span className="inline-flex items-center gap-1.5 rounded-full bg-done-soft px-2.5 py-1 font-semibold text-done"><Check size={11} />All covered</span>}
            <span className="text-muted tabular-nums">{r.resources.toLocaleString("en-US")} {r.resources === 1 ? "link" : "links"}</span>
          </div>
        </div>
      </Link>
    </li>
  );
}
