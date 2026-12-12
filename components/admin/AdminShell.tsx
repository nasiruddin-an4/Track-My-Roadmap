"use client";

/*
 * The admin dashboard frame: a sidebar (dashboard link, every roadmap with its coverage, account),
 * a top bar (breadcrumb, view site) and the page. Replaces the site header and footer on /admin.
 * On phones the sidebar slides in from the left.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Avatar, NavIcon } from "@/components/account/AccountShell";
import { useAuth } from "@/components/auth";
import { Meter, pct } from "@/components/admin/ui";
import { Close, Logo } from "@/components/icons";
import type { RoadmapSummary } from "@/lib/adminData";
import { profileOf } from "@/lib/profile";

const SECTIONS = [
  {
    href: "/admin", label: "Overview", match: (p: string) => p === "/admin",
    icon: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></>,
  },
  {
    href: "/admin/users", label: "Users", match: (p: string) => p.startsWith("/admin/users"),
    icon: <><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14a6.5 6.5 0 0 1 3.5 6" /></>,
  },
  {
    href: "/admin/videos", label: "Videos", match: (p: string) => p.startsWith("/admin/videos"),
    icon: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m10 9.5 5 2.5-5 2.5v-5Z" /></>,
  },
  {
    href: "/admin/activity", label: "Activity", match: (p: string) => p.startsWith("/admin/activity"),
    icon: <path d="M3 12h4l3-7 4 14 3-7h4" />,
  },
  {
    href: "/admin/roadmaps", label: "Roadmaps", match: (p: string) => p.startsWith("/admin/roadmaps"),
    icon: <path d="M9 4 3 6.5v13.5L9 17.5l6 2.5 6-2.5V4l-6 2.5L9 4Zm0 0v13.5m6-11V20" />,
  },
  {
    href: "/admin/certificates", label: "Certificates", match: (p: string) => p.startsWith("/admin/certificates"),
    icon: <><circle cx="12" cy="9" r="5.5" /><path d="m8.5 13.5-1.5 7 5-2.5 5 2.5-1.5-7" /></>,
  },
  {
    href: "/admin/feedback", label: "Feedback", match: (p: string) => p.startsWith("/admin/feedback"),
    icon: <path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.4A8.5 8.5 0 1 1 21 12Z" />,
  },
];

export function AdminShell({ roadmaps, newFeedback = 0, children }: { roadmaps: RoadmapSummary[]; newFeedback?: number; children: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const slug = /^\/admin\/videos\/([^/]+)/.exec(path)?.[1];
  const current = roadmaps.find((r) => r.slug === slug);
  const section = SECTIONS.find((x) => x.match(path)) ?? SECTIONS[0];

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [open]);

  return (
    <div className="admin-shell min-h-svh bg-bg lg:grid lg:grid-cols-[280px_minmax(0,1fr)]">
      {/* The dashboard replaces the site header, and uses the brand's green (main colour, in place of the site's
          blue) and orange (what needs doing, and highlights). Set on :root so dialogs and toasts, which render
          outside this frame, match too. Next keeps visited pages in the document (hidden) after you leave, so
          these rules are switched off when this page is hidden, or the header would stay gone and the site green. */}
      <style ref={(el) => {
        if (el) el.media = "all";
        return () => { if (el) el.media = "not all"; };
      }}>{".site-top{display:none}:root{--route:var(--done);--route-soft:var(--done-soft);--route-ink:var(--done-ink);--warm:var(--highlight)}"}</style>
      {open && <button type="button" aria-label="Close menu" className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={() => setOpen(false)} />}
      <Sidebar roadmaps={roadmaps} newFeedback={newFeedback} path={path} open={open} onNavigate={() => setOpen(false)} />

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-bg/85 px-4 backdrop-blur-lg sm:px-6 lg:px-8">
          <button type="button" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}
            className="grid size-10 place-items-center rounded-xl border border-line text-muted hover:text-ink lg:hidden">
            <NavIcon><path d="M4 7h16M4 12h16M4 17h16" /></NavIcon>
          </button>
          <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-[.95rem]">
            <Link href={section.href} className={current ? "text-muted hover:text-ink" : "font-display text-[1.25rem] font-bold tracking-[-.01em]"}>{section.label}</Link>
            {current && (
              <>
                <span aria-hidden="true" className="text-muted">/</span>
                <span className="truncate font-semibold">{current.title}</span>
              </>
            )}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {current && (
              <Link href={`/roadmaps/${current.slug}/track`} target="_blank"
                className="hidden h-9 items-center gap-2 rounded-lg border border-line px-3 text-[.85rem] font-semibold text-muted hover:border-muted hover:text-ink sm:inline-flex">
                Preview as learner <span aria-hidden="true">↗</span>
              </Link>
            )}
            {/* the bell is new feedback: it opens the feedback page, with a dot while some is unread */}
            <Link href="/admin/feedback" aria-label={newFeedback ? `Feedback, ${newFeedback} new` : "Feedback"} title="Feedback"
              className="relative grid size-9 place-items-center rounded-lg text-muted hover:bg-surface hover:text-ink">
              <NavIcon><path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9Z" /><path d="M10 20a2.2 2.2 0 0 0 4 0" /></NavIcon>
              {newFeedback > 0 && <span aria-hidden="true" className="absolute top-1.5 right-1.5 size-2.5 rounded-full border-2 border-bg bg-highlight" />}
            </Link>
            <Link href="/" className="inline-flex h-9 items-center gap-2 rounded-lg bg-surface px-3 text-[.85rem] font-semibold text-ink ring-1 ring-line hover:ring-muted">
              View site <span aria-hidden="true">↗</span>
            </Link>
            <ProfileMenu />
          </div>
        </header>
        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}

/* The sidebar's groups. Under Videos, the roadmap being edited is shown as a sub-item. */
const GROUPS: { label: string; hrefs: string[] }[] = [
  { label: "Dashboard", hrefs: ["/admin", "/admin/activity", "/admin/feedback"] },
  { label: "Learners", hrefs: ["/admin/users", "/admin/roadmaps", "/admin/certificates"] },
  { label: "Content", hrefs: ["/admin/videos"] },
];

function Sidebar({ roadmaps, newFeedback, path, open, onNavigate }: { roadmaps: RoadmapSummary[]; newFeedback: number; path: string; open: boolean; onNavigate: () => void }) {
  const current = roadmaps.find((r) => path === `/admin/videos/${r.slug}`);
  const covered = roadmaps.reduce((a, r) => a + r.topics, 0), total = roadmaps.reduce((a, r) => a + r.total, 0);
  const go = () => onNavigate();

  return (
    <aside aria-label="Admin"
      className={"fixed inset-y-0 left-0 z-40 flex w-[280px] max-w-[85vw] flex-col border-r border-line bg-band transition-transform duration-200 lg:sticky lg:top-0 lg:z-auto lg:h-svh lg:max-w-none lg:translate-x-0 " +
        (open ? "translate-x-0 shadow-(--shadow)" : "-translate-x-full max-lg:invisible") /* closed on phones: out of the tab order too */}>
      <div className="flex h-16 flex-none items-center gap-2.5 border-b border-line px-5">
        <Link href="/admin" onClick={go} className="flex items-center gap-2.5">
          <Logo size={34} className="rounded-[9px]" />
          <span className="grid leading-tight">
            <b className="font-display text-[1rem]">Track My Roadmap</b>
            <span className="text-[.78rem] font-semibold text-highlight">Admin dashboard</span>
          </span>
        </Link>
        <button type="button" aria-label="Close menu" onClick={go} className="ml-auto grid size-9 place-items-center rounded-lg text-muted hover:text-ink lg:hidden"><Close /></button>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-3 py-5">
        {GROUPS.map((g) => (
          <nav key={g.label} aria-label={g.label} className="grid gap-1">
            <p className="m-0 px-3 pb-1 text-[.78rem] font-semibold text-muted">{g.label}</p>
            {g.hrefs.map((h) => {
              const x = SECTIONS.find((s) => s.href === h)!;
              return (
                <div key={h} className="grid gap-1">
                  <SideLink href={x.href} on={x.match(path) && !(h === "/admin/videos" && current)} onClick={go} icon={x.icon}
                    badge={h === "/admin/feedback" && newFeedback ? newFeedback : undefined}>{x.label}</SideLink>
                  {h === "/admin/videos" && (
                    <>
                      {current && (
                        <Link href={path} onClick={go} aria-current="page"
                          className="ml-[22px] flex items-center gap-2 rounded-lg border-l-2 border-route bg-route-soft py-2 pr-3 pl-3 text-[.88rem] font-semibold text-ink">
                          <span className="min-w-0 flex-1 truncate">{current.title}</span>
                          <span className="text-[.74rem] font-normal text-muted tabular-nums">{current.topics}/{current.total}</span>
                        </Link>
                      )}
                    </>
                  )}
                </div>
              );
            })}
          </nav>
        ))}

      </div>

      {/* how much of the site has videos: the content job still to do */}
      <div className="flex-none p-3">
        <Link href="/admin/videos" onClick={go} className="group grid gap-2.5 rounded-xl border border-line bg-surface p-4 transition-colors hover:border-muted">
          <span className="flex items-baseline justify-between gap-2">
            <span className="text-[.85rem] font-semibold">Video coverage</span>
            <b className="font-display text-[1.35rem] leading-none font-bold tabular-nums">{pct(covered, total)}%</b>
          </span>
          <Meter pct={pct(covered, total)} />
          <span className="flex items-center justify-between gap-2 text-[.8rem] text-muted">
            <span className="tabular-nums">{covered.toLocaleString("en-US")} of {total.toLocaleString("en-US")} topics</span>
            <span className="font-semibold text-route">Add videos <span aria-hidden="true" className="inline-block transition-transform group-hover:translate-x-0.5">→</span></span>
          </span>
        </Link>
      </div>
    </aside>
  );
}

function SideLink({ href, on, onClick, icon, badge, children }: { href: string; on: boolean; onClick: () => void; icon: React.ReactNode; badge?: number; children: React.ReactNode }) {
  return (
    <Link href={href} onClick={onClick} aria-current={on ? "page" : undefined}
      className={"flex h-11 items-center gap-3 rounded-xl px-3 text-[.95rem] font-semibold transition-colors " + (on ? "bg-route-soft text-ink" : "text-muted hover:bg-sunk/60 hover:text-ink")}>
      <NavIcon className={on ? "text-route" : ""}>{icon}</NavIcon>
      {children}
      {badge ? <span className="ml-auto rounded-full bg-highlight px-2 py-0.5 text-[.74rem] font-semibold text-white tabular-nums" aria-label={`${badge} new`}>{badge > 99 ? "99+" : badge}</span> : null}
    </Link>
  );
}

/** The signed-in admin, at the right of the top bar: their photo opens a small menu with name, email and sign out. */
function ProfileMenu() {
  const { user, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", key); };
  }, [open]);

  if (!user) return null;
  const profile = profileOf(user);
  return (
    <div ref={box} className="relative">
      <button type="button" aria-haspopup="menu" aria-expanded={open} aria-label={`Account: ${profile.name}`} onClick={() => setOpen((o) => !o)}
        className={"flex h-9 items-center gap-2 rounded-full border p-0.5 transition-colors sm:pr-2.5 " + (open ? "border-muted bg-surface" : "border-line hover:border-muted")}>
        <Avatar profile={profile} size={30} />
        <span className="hidden max-w-35 truncate text-[.85rem] font-semibold md:block">{profile.name}</span>
        <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"
          className={"hidden text-muted transition-transform sm:block " + (open ? "rotate-180" : "")}><path d="m6 9 6 6 6-6" /></svg>
      </button>
      {open && (
        <div role="menu" aria-label="Account" className="absolute top-[calc(100%+8px)] right-0 z-30 w-65 max-w-[calc(100vw-32px)] overflow-hidden rounded-xl border border-line bg-surface shadow-(--shadow)">
          <div className="flex items-center gap-3 border-b border-line p-3.5">
            <Avatar profile={profile} size={38} />
            <span className="grid min-w-0 leading-tight">
              <b className="truncate text-[.92rem]">{profile.name}</b>
              <span className="truncate text-[.8rem] text-muted">{profile.email}</span>
            </span>
          </div>
          <div className="p-1.5">
            <button type="button" role="menuitem" disabled={busy} onClick={() => { setBusy(true); signOut(); }}
              className="flex h-10 w-full items-center gap-2.5 rounded-lg px-2.5 text-[.9rem] font-semibold text-muted hover:bg-danger/10 hover:text-danger disabled:opacity-50">
              <NavIcon><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h10" /></NavIcon>
              {busy ? "Signing out…" : "Sign out"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
