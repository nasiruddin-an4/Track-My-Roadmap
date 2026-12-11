"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { timeAgo } from "@/components/account/AccountData";
import { confirmDialog } from "@/components/dialog";
import { Dots } from "@/components/icons";
import { useToast } from "@/components/toast";
import type { CvSummary } from "@/lib/cv/repo";
import { templateOf } from "@/lib/cv/templates";
import { SheetThumb } from "./CvPreview";
import { CvStart } from "./CvStart";
import { btnOrange, pageGrid, pageTitle } from "./ui";

/** /cv: the person's CVs, and the way to start a new one (an existing CV file is uploaded in the editor). */
export function CvList() {
  const toast = useToast();
  const [cvs, setCvs] = useState<CvSummary[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    fetch("/api/cv", { cache: "no-store" })
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error); return j.cvs as CvSummary[]; })
      .then((list) => { if (live) setCvs(list); })
      .catch((e: Error) => { if (live) setError(e.message || "Couldn’t load your CVs."); });
    return () => { live = false; };
  }, []);

  const duplicate = async (cv: CvSummary) => {
    const r = await fetch(`/api/cv/${cv.id}/duplicate`, { method: "POST" });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { toast(j.error || "Couldn’t copy the CV."); return; }
    const c = j.cv;
    setCvs((list) => [{ id: c.id, title: c.title, isPrimary: false, isShared: false, pageSize: c.pageSize, createdAt: c.createdAt, updatedAt: c.updatedAt, name: cv.name, label: cv.label, template: cv.template, data: cv.data }, ...(list ?? [])]);
    toast(`Made “${c.title}”`);
  };

  const makePrimary = async (cv: CvSummary) => {
    const primary = !cv.isPrimary;
    const r = await fetch(`/api/cv/${cv.id}/primary`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ primary }) });
    if (!r.ok) { toast("Couldn’t change your primary CV."); return; }
    setCvs((list) => (list ?? []).map((x) => ({ ...x, isPrimary: x.id === cv.id ? primary : primary ? false : x.isPrimary })));
    toast(primary ? `“${cv.title}” is now your primary CV` : "No primary CV set");
  };

  const remove = async (cv: CvSummary) => {
    const sure = await confirmDialog({
      title: "Delete this CV?",
      text: `“${cv.title}” and its share link will be deleted for good. This can’t be undone.`,
      confirm: "Delete CV",
    });
    if (!sure) return;
    const r = await fetch(`/api/cv/${cv.id}`, { method: "DELETE" });
    if (!r.ok) { toast("Couldn’t delete the CV. Please try again."); return; }
    setCvs((list) => (list ?? []).filter((x) => x.id !== cv.id));
    toast(`Deleted ${cv.title}`);
  };

  // the primary CV first, then the most recently edited (the server sends them newest first)
  const sorted = cvs ? [...cvs].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary)) : null;

  return (
    <div className="wrap py-6 sm:py-10">
      {error ? (
        <>
          <h1 className={pageTitle + " mb-6"}>Your CVs</h1>
          <p className="rounded-[22px] border border-line bg-surface p-6 text-muted" role="alert">{error}</p>
        </>
      ) : !sorted ? (
        <div aria-busy="true" aria-label="Loading your CVs">
          <div className="mb-6 h-9 w-52 animate-pulse rounded-lg bg-surface" />
          <div className={pageGrid}>
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="grid content-start gap-2.5">
                <div className="aspect-210/297 animate-pulse rounded-xl bg-surface" />
                <div className="h-4 w-2/3 animate-pulse rounded bg-surface" />
              </div>
            ))}
          </div>
        </div>
      ) : !sorted.length ? (
        <CvStart />
      ) : (
        <>
          <header className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <h1 className={pageTitle}>Your CVs <span className="font-mono text-[.9rem] font-normal tracking-normal text-muted">{sorted.length}</span></h1>
            <Link href="/cv/new" className={btnOrange}><PlusIcon /> New CV</Link>
          </header>

          <ul className={"m-0 list-none p-0 " + pageGrid}>
            {sorted.map((cv) => (
              <CvCard key={cv.id} cv={cv} onDuplicate={() => duplicate(cv)} onPrimary={() => makePrimary(cv)} onDelete={() => remove(cv)} />
            ))}
            <li className="grid content-start">
              <Link href="/cv/new" className="group grid aspect-210/297 place-items-center rounded-xl border-2 border-dashed border-line p-4 text-center transition-colors hover:border-highlight/70 hover:bg-surface/50">
                <span className="grid justify-items-center gap-3">
                  <span className="grid size-11 place-items-center rounded-2xl bg-highlight/12 text-highlight transition-transform duration-300 group-hover:scale-110"><PlusIcon size={20} /></span>
                  <span className="grid gap-1">
                    <b className="font-display text-[1.05rem]">New CV</b>
                    <span className="max-w-[20ch] text-[.84rem] text-muted">Pick a template and replace the example text</span>
                  </span>
                </span>
              </Link>
            </li>
          </ul>
        </>
      )}
    </div>
  );
}

/** One CV: its first page, as it will print; hovering the page brings up Edit and the downloads. Below it, what it is. */
function CvCard({ cv, onDuplicate, onPrimary, onDelete }: {
  cv: CvSummary; onDuplicate: () => void; onPrimary: () => void; onDelete: () => void;
}) {
  const href = `/cv/${cv.id}`;
  const dl = "inline-flex h-9 min-w-0 items-center justify-center gap-1 rounded-lg border border-white/25 bg-bg/80 px-1 text-[.82rem] font-semibold text-ink transition hover:border-white/60";
  return (
    <li className="grid content-start gap-2.5">
      <div className={"group relative overflow-hidden rounded-xl bg-white ring-1 transition duration-300 hover:-translate-y-1 hover:ring-2 hover:ring-route "
        + "focus-within:ring-2 focus-within:ring-route motion-reduce:hover:translate-y-0 " + (cv.isPrimary ? "ring-done/60" : "ring-line")}>
        {/* the page opens the editor for mouse and touch; keyboards use the title link and the buttons */}
        <Link href={href} tabIndex={-1} aria-hidden="true" className="block">
          {cv.data ? <SheetThumb data={cv.data} pageSize={cv.pageSize} /> : <div className={cv.pageSize === "a4" ? "aspect-210/297" : "aspect-612/792"} />}
        </Link>
        {(cv.isPrimary || cv.isShared) && (
          // top right: the name sits at the top left (or the middle) in every design
          <span className="pointer-events-none absolute top-2 right-2 flex flex-col items-end gap-1">
            {cv.isPrimary && <Badge className="bg-done-soft text-done">Primary</Badge>}
            {cv.isShared && <Badge className="bg-route-soft text-route" title="Anyone with the link can see it">Shared</Badge>}
          </span>
        )}
        {/* touch screens can't hover: there, the page opens it and the ⋯ menu has the downloads */}
        <div className={"pointer-events-none absolute inset-x-0 bottom-0 grid gap-2 bg-linear-to-t from-slate-950/85 via-slate-950/45 to-transparent px-3 pt-12 pb-3 transition duration-200 "
          + "translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 pointer-coarse:hidden"}>
          <Link href={href} className={btnOrange + " pointer-events-auto w-full"} aria-label={`Edit ${cv.title}`}><PenIcon /> Edit</Link>
          <span className="pointer-events-auto grid grid-cols-2 gap-2">
            <a href={`/api/cv/${cv.id}/pdf`} className={dl} aria-label={`Download ${cv.title} as PDF`}><DownloadIcon size={13} /> PDF</a>
            <a href={`/api/cv/${cv.id}/docx`} className={dl} aria-label={`Download ${cv.title} as a Word file`}><DownloadIcon size={13} /> Word</a>
          </span>
        </div>
      </div>
      <div className="flex items-start justify-between gap-1.5 pl-1">
        <div className="grid min-w-0 gap-0.5 pt-0.5">
          <Link href={href} className="truncate font-display text-[1rem] font-bold tracking-[-.01em] hover:text-route">{cv.title}</Link>
          <span className="text-[.8rem] leading-snug text-muted">
            {templateOf(cv.template).name} · {cv.pageSize === "a4" ? "A4" : "Letter"} · <span className="whitespace-nowrap">Edited {timeAgo(new Date(cv.updatedAt).getTime())}</span>
          </span>
        </div>
        <MoreMenu cv={cv} onDuplicate={onDuplicate} onPrimary={onPrimary} onDelete={onDelete} />
      </div>
    </li>
  );
}

/** Downloads, duplicate, primary and delete, behind a ⋯ button. It opens upwards when there isn't room below. */
function MoreMenu({ cv, onDuplicate, onPrimary, onDelete }: {
  cv: CvSummary; onDuplicate: () => void; onPrimary: () => void; onDelete: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } };
    const blur = (e: FocusEvent) => { if (!box.current?.contains(e.relatedTarget as Node | null)) setOpen(false); };
    const el = box.current;
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", key);
    el?.addEventListener("focusout", blur);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", key); el?.removeEventListener("focusout", blur); };
  }, [open]);

  const toggle = () => {
    if (!open) {
      // the menu is about 290px tall: open it upwards when it would run off the bottom of the window
      const r = btn.current?.getBoundingClientRect();
      setUp(!!r && window.innerHeight - r.bottom < 310 && r.top > 310);
    }
    setOpen((v) => !v);
  };

  const item = "flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[.9rem] font-semibold transition hover:bg-sunk";
  const run = (fn: () => void) => () => { setOpen(false); fn(); };

  return (
    <div ref={box} className="relative shrink-0">
      <button ref={btn} type="button" aria-expanded={open} aria-label={`More for ${cv.title}`} onClick={toggle}
        className="inline-flex size-9 items-center justify-center rounded-xl text-muted transition hover:bg-surface hover:text-ink aria-expanded:bg-surface aria-expanded:text-ink"><Dots size={20} /></button>
      {open && (
        <div className={"absolute right-0 z-30 grid w-56 gap-0.5 rounded-2xl border border-line bg-surface p-1.5 shadow-[0_14px_36px_rgba(0,0,0,.35)] "
          + (up ? "bottom-full mb-2" : "top-full mt-2")}>
          <a href={`/api/cv/${cv.id}/pdf`} className={item} onClick={() => setOpen(false)}><DownloadIcon size={16} /> Download PDF</a>
          <a href={`/api/cv/${cv.id}/docx`} className={item} onClick={() => setOpen(false)}><DownloadIcon size={16} /> Download Word</a>
          <div className="mx-2 my-1 h-px bg-line" />
          <button type="button" className={item} onClick={run(onDuplicate)}><CopyIcon /> Duplicate</button>
          <button type="button" className={item} onClick={run(onPrimary)}><StarIcon filled={cv.isPrimary} /> {cv.isPrimary ? "Unset primary" : "Make primary"}</button>
          <div className="mx-2 my-1 h-px bg-line" />
          <button type="button" className={item + " text-danger hover:bg-danger/12"} onClick={run(onDelete)} aria-label={`Delete ${cv.title}`}>
            <TrashIcon /> Delete
          </button>
        </div>
      )}
    </div>
  );
}

const Badge = ({ className, title, children }: { className: string; title?: string; children: React.ReactNode }) => (
  <span title={title} className={"shrink-0 rounded-full px-2 py-0.5 font-mono text-[.66rem] font-semibold tracking-[.06em] uppercase " + className}>{children}</span>
);

type IconProps = { size?: number };
const svg = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const DownloadIcon = ({ size = 15 }: IconProps) => <svg width={size} height={size} viewBox="0 0 24 24" {...svg}><path d="M12 3v12m-4-4 4 4 4-4M5 19h14" /></svg>;
const PenIcon = ({ size = 15 }: IconProps) => <svg width={size} height={size} viewBox="0 0 24 24" {...svg}><path d="M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4" /></svg>;
const PlusIcon = ({ size = 16 }: IconProps) => <svg width={size} height={size} viewBox="0 0 24 24" {...svg} strokeWidth={2.4}><path d="M12 5v14M5 12h14" /></svg>;
const CopyIcon = ({ size = 16 }: IconProps) => <svg width={size} height={size} viewBox="0 0 24 24" {...svg}><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" /></svg>;
const TrashIcon = ({ size = 16 }: IconProps) => <svg width={size} height={size} viewBox="0 0 24 24" {...svg}><path d="M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14" /></svg>;
const StarIcon = ({ size = 16, filled }: IconProps & { filled?: boolean }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" {...svg} fill={filled ? "currentColor" : "none"} className={filled ? "text-done" : undefined}>
    <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9Z" />
  </svg>
);
