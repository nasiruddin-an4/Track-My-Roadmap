"use client";

import { useMemo, useState } from "react";
import { Avatar } from "@/components/account/AccountShell";
import { Meter, colLabel, initialsOf } from "@/components/admin/ui";
import { Close, Search } from "@/components/icons";
import type { InsightUser } from "@/lib/adminInsights";

type Sort = "active" | "newest" | "progress";
type Show = "all" | "active" | "never";

const DAY = 864e5;

/** Times are shown relative to when the server built this page (`now`), so server and browser render the same text. */
function ago(ms: number | null, now: number) {
  if (!ms) return "never";
  const d = Math.floor((now - ms) / DAY);
  if (d <= 0) {
    const h = Math.floor((now - ms) / 36e5);
    return h <= 0 ? "just now" : `${h}h ago`;
  }
  if (d < 30) return `${d}d ago`;
  if (d < 365) return `${Math.floor(d / 30)}mo ago`;
  return `${Math.floor(d / 365)}y ago`;
}

export function UsersTable({ users, now }: { users: InsightUser[]; now: number }) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("active");
  const [show, setShow] = useState<Show>("all");
  const [open, setOpen] = useState<string | null>(null);
  const [limit, setLimit] = useState(50);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    const out = users.filter((u) =>
      (!s || u.name.toLowerCase().includes(s) || u.email.toLowerCase().includes(s)) &&
      (show === "all" || (show === "active" ? !!u.lastActive && now - u.lastActive <= 7 * DAY : !u.lastActive)));
    const by: Record<Sort, (a: InsightUser, b: InsightUser) => number> = {
      active: (a, b) => (b.lastActive ?? 0) - (a.lastActive ?? 0) || b.joined - a.joined,
      newest: (a, b) => b.joined - a.joined,
      progress: (a, b) => b.topicsDone - a.topicsDone || b.certificates - a.certificates,
    };
    return out.sort(by[sort]);
  }, [users, q, sort, show, now]);

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex h-11 min-w-0 flex-1 basis-[240px] items-center gap-2 rounded-[11px] border border-line bg-surface pr-2.5 pl-3 text-muted focus-within:border-route lg:max-w-[380px]">
          <Search />
          <span className="vh">Search by name or email</span>
          <input type="search" value={q} onChange={(e) => { setQ(e.target.value); setLimit(50); }} placeholder="Search by name or email" autoComplete="off"
            className="h-10 min-w-0 flex-1 bg-transparent text-[.95rem] text-ink outline-none [&::-webkit-search-cancel-button]:hidden" />
          {q && <button type="button" aria-label="Clear search" className="grid place-items-center rounded-md p-1" onClick={() => setQ("")}><Close /></button>}
        </label>
        <div role="radiogroup" aria-label="Show" className="flex rounded-[11px] border border-line bg-surface p-1">
          {([["all", "Everyone"], ["active", "Active this week"], ["never", "Not started"]] as [Show, string][]).map(([v, l]) => (
            <label key={v} className="cursor-pointer rounded-lg px-3 py-1.5 text-[.88rem] font-semibold whitespace-nowrap text-muted has-checked:bg-sunk has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-route">
              <input type="radio" name="users-show" value={v} checked={show === v} onChange={() => { setShow(v); setLimit(50); }} className="vh" />{l}
            </label>
          ))}
        </div>
        <Choice label="Sort" value={sort} onChange={setSort} options={[["active", "Last active"], ["newest", "Newest"], ["progress", "Most progress"]]} />
        <span className="ml-auto text-[.84rem] text-muted tabular-nums">{list.length} of {users.length}</span>
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-[.9rem]">
            <thead>
              <tr className="bg-sunk/40 text-left">
                {["User", "Status", "Current roadmap", "Topics", "Certificates", "Joined", ""].map((h, i) => (
                  <th key={i} scope="col" className={colLabel + " border-b border-line px-4 py-2.5"}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.slice(0, limit).map((u) => {
                const isOpen = open === u.id;
                return (
                  <UserRow key={u.id} u={u} now={now} open={isOpen} onToggle={() => setOpen(isOpen ? null : u.id)} />
                );
              })}
            </tbody>
          </table>
        </div>
        {!list.length && <p className="m-0 p-6 text-center text-muted">{users.length ? "No one matches." : "No users yet."}</p>}
      </div>
      {list.length > limit && (
        <button type="button" className="btn justify-self-center" onClick={() => setLimit((n) => n + 50)}>Show 50 more</button>
      )}
    </div>
  );
}

function status(u: InsightUser, now: number) {
  if (!u.lastActive) return { text: "Not started", cls: "bg-sunk text-muted" };
  return now - u.lastActive <= 7 * DAY ? { text: "Active", cls: "bg-done-soft text-done" } : { text: "Inactive", cls: "bg-sunk text-ink/80" };
}

function UserRow({ u, now, open, onToggle }: { u: InsightUser; now: number; open: boolean; onToggle: () => void }) {
  const detail = "u-" + u.id;
  const st = status(u, now);
  const main = u.roadmaps[0]; // most recently worked on
  return (
    <>
      <tr className={"border-b border-line " + (open ? "bg-sunk/40" : "hover:bg-sunk/30")}>
        <th scope="row" className="px-4 py-3 text-left font-normal">
          <span className="flex items-center gap-3">
            <Avatar profile={{ avatar: u.avatar ?? undefined, initials: initialsOf(u.name) }} size={38} />
            <span className="grid min-w-0 leading-tight">
              <b className="truncate font-semibold">{u.name}</b>
              <span className="truncate text-[.8rem] text-muted">{u.email}</span>
            </span>
          </span>
        </th>
        <td className="px-4 py-3">
          <span className="grid justify-items-start gap-1">
            <span className={"rounded-md px-2.5 py-0.5 text-[.76rem] font-semibold whitespace-nowrap " + st.cls}>{st.text}</span>
            {u.lastActive && <span className="text-[.76rem] whitespace-nowrap text-muted">{ago(u.lastActive, now)}</span>}
          </span>
        </td>
        <td className="px-4 py-3">
          {main ? (
            <span className="grid min-w-[160px] gap-1.5">
              <span className="flex items-baseline justify-between gap-2 text-[.84rem]">
                <span className="truncate font-semibold">{main.title}</span>
                <span className="text-muted tabular-nums">{main.pct}%</span>
              </span>
              <Meter pct={main.pct} tone="route" />
              {u.roadmaps.length > 1 && <span className="text-[.76rem] text-muted">+{u.roadmaps.length - 1} more</span>}
            </span>
          ) : <span className="text-[.84rem] text-muted">None yet</span>}
        </td>
        <td className="px-4 py-3 font-semibold tabular-nums">{u.topicsDone}</td>
        <td className="px-4 py-3 tabular-nums">
          {u.certificates ? <span className="inline-flex items-center gap-1.5 rounded-md bg-highlight/15 px-2 py-0.5 text-[.8rem] font-semibold text-highlight">★ {u.certificates}</span> : <span className="text-muted">0</span>}
        </td>
        <td className="px-4 py-3 whitespace-nowrap text-muted" title={new Date(u.joined).toISOString().slice(0, 10)}>{ago(u.joined, now)}</td>
        <td className="px-4 py-3 text-right">
          {u.roadmaps.length > 0 && (
            <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={detail}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-line px-3 text-[.8rem] font-semibold hover:border-muted">
              {open ? "Hide" : "Details"}
            </button>
          )}
        </td>
      </tr>
      {open && (
        <tr id={detail} className="border-b border-line bg-sunk/20">
          <td colSpan={7} className="px-4 py-3">
            <ul className="m-0 grid list-none gap-2 p-0 sm:grid-cols-2">
              {u.roadmaps.map((r) => (
                <li key={r.slug} className="grid gap-1.5 rounded-xl border border-line bg-surface p-3">
                  <span className="flex items-baseline justify-between gap-2">
                    <b className="truncate text-[.9rem]">{r.title}</b>
                    <span className="text-[.8rem] text-muted tabular-nums">{r.done}/{r.total} · {r.pct}%</span>
                  </span>
                  <span className="block h-1.5 overflow-hidden rounded-full bg-sunk">
                    <i className={"block h-full rounded-full " + (r.complete ? "bg-done" : "bg-warm")} style={{ width: r.pct + "%" }} />
                  </span>
                  <span className="text-[.78rem] text-muted">{r.complete ? "Completed · certificate earned" : r.current ? `Now on ${r.current}` : ""} · last {ago(r.updatedAt, now)}</span>
                </li>
              ))}
            </ul>
            {u.habits && <p className="m-0 mt-2 text-[.8rem] text-muted">Also uses the habit tracker.</p>}
          </td>
        </tr>
      )}
    </>
  );
}

function Choice<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <label className="flex h-11 items-center gap-2 rounded-[11px] border border-line bg-surface px-3 text-[.85rem] text-muted">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value as T)} className="bg-transparent font-semibold text-ink outline-none">
        {options.map(([v, l]) => <option key={v} value={v} className="bg-surface">{l}</option>)}
      </select>
    </label>
  );
}
