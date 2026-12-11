"use client";

import { useEffect, useRef, useState } from "react";
import { useToast } from "@/components/toast";
import type { PageSize } from "@/lib/cv/schema";
import { inputCls } from "./ui";
import { confirmDialog } from "@/components/dialog";

type Props = {
  id: string; pageSize: PageSize; flush: () => Promise<boolean>; onPageSize: (p: PageSize) => void; onDelete: () => void;
  /** the CV still has [X] placeholders from an AI suggestion */
  placeholders?: boolean;
  /** the CV still has example text from its template (lib/cv/examples.ts) */
  examples?: boolean;
  isPrimary: boolean; onPrimary: (primary: boolean) => Promise<void>;
  shareToken: string | null; onShare: (on: boolean) => Promise<void>;
  onDuplicate: () => Promise<void>;
  /** the CV's name, for the delete question */
  title: string;
};

const item = "flex h-10 w-full items-center rounded-lg px-3 text-left hover:bg-sunk disabled:opacity-50";
const file = "grid w-full gap-0.5 rounded-lg px-3 py-2 text-left hover:bg-sunk disabled:opacity-50";

/**
 * Download the CV as a PDF or Word file, after saving it. Warns first (with "Download anyway") while it still
 * has example text or [X] placeholders. `busy` names the file being prepared.
 */
export function useCvDownload({ id, flush, placeholders, examples }: { id: string; flush: () => Promise<boolean>; placeholders?: boolean; examples?: boolean }) {
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);

  const work = async (name: string, fn: () => Promise<void>) => {
    setBusy(name);
    try { await fn(); } finally { setBusy(null); }
  };

  const download = async (kind: "pdf" | "docx", anyway = false) => {
    if ((placeholders || examples) && !anyway) {
      toast(examples ? "Your CV still has example text to replace." : "Your CV still has [X] placeholders to fill in.",
        { label: "Download anyway", run: () => void download(kind, true) });
      return;
    }
    await work(kind, async () => {
      if (!(await flush())) { toast(`Fix the form first: the ${kind === "pdf" ? "PDF" : "Word file"} is made from your saved CV.`); return; }
      // a file download, not a page: a temporary link keeps the editor open
      const a = document.createElement("a");
      a.href = `/api/cv/${id}/${kind}`;
      a.download = "";
      document.body.appendChild(a);
      a.click();
      a.remove();
    });
  };

  return { busy, work, download };
}

export const DownloadIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3v12m-4.5-4.5L12 15l4.5-4.5M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
  </svg>
);

/**
 * ⋯: paper size, primary, copy, share link, delete. Then Download PDF (after saving), and beside it ▾: the PDF,
 * the Word file, or the PDF in a new tab. Phones have no ▾; the ⋯ menu has the Word file and the new tab there.
 */
export function ExportMenu({ id, pageSize, flush, onPageSize, onDelete, placeholders, examples, isPrimary, onPrimary, shareToken, onShare, onDuplicate, title }: Props) {
  const toast = useToast();
  const { busy, work, download } = useCvDownload({ id, flush, placeholders, examples });
  const [open, setOpen] = useState<"more" | "files" | null>(null);
  const menu = useRef<HTMLDivElement>(null);
  const shareUrl = shareToken ? `${typeof window === "undefined" ? "" : window.location.origin}/cv/s/${shareToken}` : "";

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !menu.current?.contains(e.target as Node)) setOpen(null);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [open]);

  const view = async () => {
    const w = window.open("about:blank", "_blank"); // opened now, while the click still counts, so it isn't blocked
    setOpen(null);
    const ok = await flush();
    if (!ok) { w?.close(); toast("Fix the form first: the PDF is made from your saved CV."); return; }
    if (w) w.location.href = `/api/cv/${id}/pdf?inline=1`;
  };
  const get = (kind: "pdf" | "docx") => { setOpen(null); void download(kind); };

  const copy = async () => {
    try { await navigator.clipboard.writeText(shareUrl); toast("Link copied"); } catch { toast("Couldn’t copy. Select the link and copy it."); }
  };

  const half = "flex items-center transition-colors hover:bg-black/12 disabled:opacity-60";
  return (
    <div className="relative flex items-center gap-1.5 sm:gap-2" ref={menu}>
      <button type="button" className={"grid size-10 shrink-0 place-items-center rounded-full border border-line transition-colors hover:border-muted hover:text-ink "
        + (open === "more" ? "bg-sunk text-ink" : "text-muted")}
        aria-haspopup="menu" aria-expanded={open === "more"} aria-label="More" title="More" onClick={() => setOpen((v) => (v === "more" ? null : "more"))}>⋯</button>
      <div className="flex h-10 items-stretch overflow-hidden rounded-full bg-highlight font-semibold whitespace-nowrap text-white">
        <button type="button" className={half + " gap-2 px-3 sm:pr-3 sm:pl-4"} onClick={() => get("pdf")} disabled={!!busy}>
          <DownloadIcon />
          <span className="hidden sm:inline">{busy === "pdf" ? "Preparing…" : "Download PDF"}</span>
          <span className="sr-only sm:hidden">Download PDF</span>
        </button>
        <span className="my-2.5 hidden w-px bg-white/35 sm:block" aria-hidden="true" />
        <button type="button" className={half + " hidden w-9 justify-center sm:flex" + (open === "files" ? " bg-black/12" : "")}
          aria-haspopup="menu" aria-expanded={open === "files"} aria-label="Other ways to download" onClick={() => setOpen((v) => (v === "files" ? null : "files"))}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
            className={"transition-transform " + (open === "files" ? "rotate-180" : "")}><path d="m6 9 6 6 6-6" /></svg>
        </button>
      </div>
      {open === "files" && (
        <div role="menu" className="absolute top-12 right-0 z-30 grid w-[min(18rem,calc(100vw-32px))] gap-0.5 rounded-2xl border border-line bg-surface p-2 shadow-(--shadow)">
          <button type="button" role="menuitem" className={file} onClick={() => get("pdf")} disabled={!!busy}>
            <b>PDF</b><span className="text-[.8rem] text-muted">Best for applying to jobs</span>
          </button>
          <button type="button" role="menuitem" className={file} onClick={() => get("docx")} disabled={!!busy}>
            <b>{busy === "docx" ? "Preparing…" : "Word (.docx)"}</b><span className="text-[.8rem] text-muted">If a job site asks for a Word file</span>
          </button>
          <hr className="my-1 border-line" />
          <button type="button" role="menuitem" className={item} onClick={view}>Open the PDF in a new tab</button>
        </div>
      )}
      {open === "more" && (
        <div role="menu" className="absolute top-12 right-0 z-30 grid max-h-[calc(100vh-var(--top)-90px)] w-[min(20rem,calc(100vw-32px))] gap-1 overflow-y-auto rounded-2xl border border-line bg-surface p-2 shadow-(--shadow)">
          <div className="grid gap-1 sm:hidden">
            <button type="button" role="menuitem" className={item} onClick={() => get("docx")} disabled={!!busy}>{busy === "docx" ? "Preparing…" : "Download Word (.docx)"}</button>
            <button type="button" role="menuitem" className={item} onClick={view}>Open the PDF in a new tab</button>
            <hr className="my-1 border-line" />
          </div>
          <div className="grid gap-1.5 px-3 py-2">
            <span className="text-[.8rem] text-muted">Paper size</span>
            <div className="grid grid-cols-2 gap-1 rounded-lg bg-bg p-1">
              {(["a4", "letter"] as const).map((p) => (
                <button key={p} type="button" role="menuitemradio" aria-checked={pageSize === p} onClick={() => onPageSize(p)}
                  className={"h-8 rounded-md text-[.86rem] font-semibold " + (pageSize === p ? "bg-sunk text-ink" : "text-muted")}>
                  {p === "a4" ? "A4" : "US Letter"}
                </button>
              ))}
            </div>
          </div>
          <hr className="my-1 border-line" />
          <button type="button" role="menuitem" className={item} disabled={!!busy} onClick={() => void work("primary", () => onPrimary(!isPrimary))}>
            {isPrimary ? "★ Primary CV (click to unset)" : "☆ Make this my primary CV"}
          </button>
          <button type="button" role="menuitem" className={item} disabled={!!busy} onClick={() => void work("dup", onDuplicate)}>
            {busy === "dup" ? "Copying…" : "Duplicate (tailor for another job)"}
          </button>
          <hr className="my-1 border-line" />
          <div className="grid gap-2 px-3 py-2">
            <span className="flex items-center justify-between text-[.86rem]">
              <b>Share link</b>
              <span className={"font-mono text-[.72rem] " + (shareToken ? "text-done" : "text-muted")}>{shareToken ? "ON" : "OFF"}</span>
            </span>
            {shareToken ? (
              <>
                <input readOnly value={shareUrl} aria-label="Share link" className={inputCls + " h-9 text-[.8rem]"} onFocus={(e) => e.target.select()} />
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" className="h-8 rounded-md bg-route px-3 text-[.82rem] font-semibold text-route-ink" onClick={copy}>Copy</button>
                  <button type="button" className="h-8 rounded-md border border-line px-3 text-[.82rem] font-semibold" disabled={!!busy}
                    onClick={() => void work("share", () => onShare(true))} title="The old link stops working">New link</button>
                  <button type="button" className="h-8 rounded-md px-3 text-[.82rem] font-semibold text-danger hover:bg-sunk" disabled={!!busy}
                    onClick={() => void work("share", () => onShare(false))}>Turn off</button>
                </div>
              </>
            ) : (
              <>
                <span className="text-[.8rem] text-muted">Anyone with the link can see this CV, including your contact details. You can turn it off at any time.</span>
                <button type="button" className="h-9 justify-self-start rounded-lg border border-line px-3 text-[.86rem] font-semibold hover:border-muted" disabled={!!busy}
                  onClick={() => void work("share", () => onShare(true))}>{busy === "share" ? "Making link…" : "Create a link"}</button>
              </>
            )}
          </div>
          <hr className="my-1 border-line" />
          <button type="button" role="menuitem" className="h-10 rounded-lg px-3 text-left text-danger hover:bg-sunk"
            onClick={async () => {
              setOpen(null);
              if (await confirmDialog({ title: "Delete this CV?", text: `“${title}” and its share link will be deleted for good. This can’t be undone.`, confirm: "Delete CV" })) onDelete();
            }}>
            Delete this CV
          </button>
        </div>
      )}
    </div>
  );
}
