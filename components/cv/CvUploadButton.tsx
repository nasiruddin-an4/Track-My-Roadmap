"use client";

import { useEffect, useRef, useState } from "react";
import type { CvData } from "@/lib/cv/schema";

export type ParseResult = { data: CvData; upload: string | null; fileName: string };

const MAX = 5 * 1024 * 1024;
const STEPS = ["Uploading your CV…", "Reading the text…", "Sorting it into sections…", "Almost there…"];

/**
 * Choose (or drop) a PDF/DOCX; it's read on the server and handed back as CV sections. A small button for the
 * editor's top bar; problems are reported through `onError`.
 */
export function CvUploadButton({ onParsed, onError }: { onParsed: (r: ParseResult) => void; onError: (message: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!busy) return;
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 6000);
    return () => clearInterval(t);
  }, [busy]);

  const fail = (message: string) => onError(message);
  const send = async (file: File) => {
    if (!/\.(pdf|docx)$/i.test(file.name)) { fail("Please choose a PDF or a Word (.docx) file."); return; }
    if (file.size > MAX) { fail("That file is over 5 MB. Please choose a smaller one."); return; }
    setBusy(true);
    setStep(0);
    try {
      const form = new FormData();
      form.append("file", file);
      const r = await fetch("/api/cv/parse", { method: "POST", body: form });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "We couldn’t read that CV. Please try again.");
      onParsed({ data: j.data, upload: j.upload ?? null, fileName: j.fileName ?? file.name });
    } catch (e) {
      fail((e as Error).message);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  };

  const drop = {
    onDragOver: (e: React.DragEvent) => { e.preventDefault(); if (!busy) setDrag(true); },
    onDragLeave: () => setDrag(false),
    onDrop: (e: React.DragEvent) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files[0]; if (f && !busy) void send(f); },
  };
  const picker = (
    <input ref={input} type="file" className="sr-only" disabled={busy}
      accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      onChange={(e) => { const f = e.target.files?.[0]; if (f) void send(f); }} />
  );

  return (
    <label {...drop} title={busy ? undefined : "Upload a PDF or Word CV to fill in every step. From LinkedIn: on your profile, choose More, then Save to PDF."}
      className={"inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-2.5 text-[.9rem] font-semibold transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-route lg:px-3.5 "
        + (busy ? "cursor-wait border-route bg-route-soft" : drag ? "cursor-copy border-highlight bg-highlight/8" : "cursor-pointer border-line hover:border-muted")}>
      {picker}
      {busy
        ? <span className="size-[18px] shrink-0 animate-spin rounded-full border-2 border-route border-t-transparent" aria-hidden="true" />
        : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 15V4m-4.5 4.5L12 4l4.5 4.5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" /></svg>}
      <span className="hidden lg:inline">{busy ? "Reading…" : "Upload CV"}</span>
      <span className="sr-only lg:hidden">Upload a CV file</span>
      {busy && <span className="sr-only" role="status">{STEPS[step]}</span>}
    </label>
  );
}
