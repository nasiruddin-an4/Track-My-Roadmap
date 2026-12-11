"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useToast } from "@/components/toast";
import { exampleCv } from "@/lib/cv/examples";
import type { TemplateId } from "@/lib/cv/schema";
import { TEMPLATES, type CvTemplate } from "@/lib/cv/templates";
import { SheetThumb } from "./CvPreview";
import { btnOrange, pageGrid, pageTitle } from "./ui";

/**
 * Starting a CV: pick a design, then edit. By default the new CV is filled with example text in that design, so
 * people only replace text; switched off, it starts blank. An existing CV file is uploaded in the editor's first
 * step, once a design is chosen. It carries the page's heading (h1), so the page around it shouldn't have its own.
 */
export function CvStart() {
  const router = useRouter();
  const toast = useToast();
  const [example, setExample] = useState(true);
  const [busy, setBusy] = useState<TemplateId | null>(null);

  const create = async (t: CvTemplate) => {
    setBusy(t.id);
    try {
      const r = await fetch("/api/cv", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: `${t.name} CV`, template: t.id, example }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error);
      router.push(`/cv/${j.cv.id}`);
    } catch (e) {
      toast((e as Error).message || "Couldn’t create the CV.");
      setBusy(null);
    }
  };

  return (
    <section className="grid gap-6" aria-labelledby="pickH">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h1 id="pickH" className={pageTitle}>Choose a template for your CV</h1>
        <button type="button" role="switch" aria-checked={example} onClick={() => setExample((v) => !v)}
          title={example ? "Your new CV comes filled with example text to replace" : "Your new CV starts blank"}
          className="inline-flex h-10 items-center gap-2.5 rounded-xl border border-line px-3 text-[.9rem] font-semibold whitespace-nowrap transition-colors hover:border-muted">
          <span className={"relative h-5 w-9 shrink-0 rounded-full transition-colors " + (example ? "bg-done" : "bg-sunk ring-1 ring-line")} aria-hidden="true">
            <span className={"absolute top-0.5 size-4 rounded-full bg-white transition-all " + (example ? "left-[18px]" : "left-0.5")} />
          </span>
          Fill with example text
        </button>
      </div>

      <ul className={"m-0 list-none p-0 " + pageGrid}>
        {TEMPLATES.map((t) => <TemplateCard key={t.id} t={t} busy={busy} onPick={() => void create(t)} />)}
      </ul>
    </section>
  );
}

function TemplateCard({ t, busy, onPick }: { t: CvTemplate; busy: TemplateId | null; onPick: () => void }) {
  // the example CV in this design, with a made-up name
  const sample = useMemo(() => exampleCv({ name: "Ayesha Rahman", email: "ayesha.rahman@example.com" }, t.id), [t.id]);
  const creating = busy === t.id;
  return (
    <li className="grid content-start gap-2.5">
      {/* the page itself: hovering it (or focusing its button) brings up "Use this template" over its bottom edge */}
      <div className={"group relative overflow-hidden rounded-xl bg-white ring-1 ring-line transition duration-300 "
        + "hover:-translate-y-1 hover:ring-2 hover:ring-route focus-within:ring-2 focus-within:ring-route motion-reduce:hover:translate-y-0"
        + (creating ? " ring-2 ring-route" : "")}>
        {/* the picture picks too, for mouse users; the button is the one for keyboards and screen readers */}
        <div className={busy ? "cursor-progress" : "cursor-pointer"} onClick={busy ? undefined : onPick} aria-hidden="true">
          <SheetThumb data={sample} />
        </div>
        <div className={"pointer-events-none absolute inset-x-0 bottom-0 flex justify-center bg-linear-to-t from-slate-950/85 via-slate-950/45 to-transparent "
          + "px-2.5 pt-12 pb-3 transition duration-200 sm:px-3 sm:pt-16 sm:pb-4 "
          + (creating ? "opacity-100" : "translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 pointer-coarse:translate-y-0 pointer-coarse:opacity-100")}>
          <button type="button" className={btnOrange + " pointer-events-auto w-full max-w-60"} onClick={onPick} disabled={!!busy}
            aria-label={`Use the ${t.name} template`}>
            {creating ? "Creating…" : <span>Use <span className="hidden xl:inline">this </span>template</span>}
          </button>
        </div>
      </div>
      <span className="flex items-center gap-2 px-1" title={t.blurb}>
        <span className="size-2.5 shrink-0 rounded-full ring-1 ring-white/20" style={{ background: t.accent }} aria-hidden="true" />
        <b className="font-display text-[1rem]">{t.name}</b>
        {t.columns === 2 && <span className="hidden rounded-full bg-sunk px-2 py-px text-[.68rem] font-semibold whitespace-nowrap text-muted sm:inline">Two columns</span>}
      </span>
    </li>
  );
}
