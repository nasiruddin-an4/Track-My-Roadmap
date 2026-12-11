"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { confirmDialog } from "@/components/dialog";
import { useToast } from "@/components/toast";
import type { AtsSection } from "@/lib/cv/ats";
import { clearExamples, exampleCount, isExampleText } from "@/lib/cv/examples";
import { dateRange, hasContent, SECTION_LABELS } from "@/lib/cv/format";
import { cvDataSchema, type CvData, type PageSize, type SectionKey } from "@/lib/cv/schema";
import { templateOf } from "@/lib/cv/templates";
import { BulletAssist, SummaryAssist } from "./AiAssist";
import { AtsCheckPanel } from "./AtsCheckPanel";
import { CvPreview } from "./CvPreview";
import { CvUploadButton, type ParseResult } from "./CvUploadButton";
import { DownloadIcon, ExportMenu, useCvDownload } from "./ExportMenu";
import { RoadmapAutofillPanel } from "./RoadmapAutofillPanel";
import { TemplateGrid } from "./TemplateMini";
import { BulletsField, ExampleText, FieldIcon, iconBtn, inputCls, MonthField, RowTools, TextArea, TextField } from "./ui";

type Cv = { title: string; pageSize: PageSize; data: CvData };
type SaveState = "saved" | "pending" | "saving" | "error" | "invalid";

/**
 * The editor is a set of steps, one at a time. `nav`: the step's name in the step list (with `sub` under it) and on
 * the Next button; `title` and `intro` head the form.
 */
const STEPS = [
  { id: "contact", nav: "Contact", sub: "Name, email, phone", title: "Contact details",
    intro: "How recruiters reach you. Add your full name and an email address or a phone number." },
  { id: "experience", nav: "Experience", sub: "Jobs and internships", title: "Work experience",
    intro: "Start with your latest job. No job yet? Add an internship, freelance work or volunteering, or skip this step." },
  { id: "education", nav: "Education", sub: "Degrees and schools", title: "Education",
    intro: "Add your degree, or the highest level you’ve studied to so far." },
  { id: "skills", nav: "Skills", sub: "What you’re good at", title: "Skills",
    intro: "Group your skills, e.g. Languages, Frameworks and Tools. Recruiters and job sites search for these words." },
  { id: "projects", nav: "Projects", sub: "Things you’ve built", title: "Projects",
    intro: "Projects show your skills at work. Add a link where people can see them." },
  { id: "summary", nav: "Summary", sub: "A few lines on you", title: "Professional summary",
    intro: "Two or three lines: who you are, what you’re good at and the job you want. It’s easier to write now that the rest is done." },
  { id: "extras", nav: "Extras", sub: "Courses, languages", title: "Certificates and languages",
    intro: "Optional. Add courses you’ve finished and the languages you speak." },
  { id: "finish", nav: "Download", sub: "PDF or Word file", title: "Review and download",
    intro: "Put the sections in the order you want, then download your CV. You can come back and change anything later." },
] as const;
type StepId = (typeof STEPS)[number]["id"];

const stepIndex = (id: StepId) => STEPS.findIndex((s) => s.id === id);

/** Whether a step has been filled in (a tick in the step row). */
function stepDone(id: StepId, d: CvData): boolean {
  switch (id) {
    case "contact": return !!d.basics.name.trim() && !!(d.basics.email?.trim() || d.basics.phone?.trim());
    case "experience": return hasContent(d, "work");
    case "education": return hasContent(d, "education");
    case "skills": return hasContent(d, "skills");
    case "projects": return hasContent(d, "projects");
    case "summary": return hasContent(d, "summary");
    case "extras": return hasContent(d, "certificates") || hasContent(d, "languages");
    case "finish": return false;
  }
}

/** Where an ATS suggestion is fixed. */
const STEP_OF: Record<AtsSection, StepId> = {
  basics: "contact", summary: "summary", skills: "skills", work: "experience", projects: "projects",
  education: "education", certificates: "extras", languages: "extras",
};

/**
 * /cv/:id: three cards on wide screens: the steps (left), one step's form with Previous / Next (middle) and the live
 * page with a page counter and zoom (right). Phones: Edit / Preview tabs. Saves itself, with undo and redo. `ai`:
 * importing a CV file, the ATS check and AI writing help are switched on (they need an AI key); hidden otherwise.
 */
export function CvEditor({ id, ai }: { id: string; ai: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [cv, setCv] = useState<Cv | null>(null);
  const [loadError, setLoadError] = useState("");
  const [save, setSave] = useState<SaveState>("saved");
  const [saveError, setSaveError] = useState("");
  // the step is kept in the address (#experience), so a reload opens the same one
  const [step, setStep] = useState(() => {
    if (typeof window === "undefined") return 0;
    const i = STEPS.findIndex((s) => `#${s.id}` === window.location.hash);
    return i < 0 ? 0 : i;
  });
  const [contactError, setContactError] = useState(false);
  // phones show one pane at a time; wide screens show the step and, beside it, the preview or the ATS check
  const [tab, setTab] = useState<"edit" | "preview" | "check">("edit");
  const [side, setSide] = useState<"preview" | "check">("preview");
  const [full, setFull] = useState(false);
  // primary and sharing are changed by their own requests, not by autosave
  const [meta, setMeta] = useState<{ isPrimary: boolean; shareToken: string | null }>({ isPrimary: false, shareToken: null });

  const latest = useRef<Cv | null>(null);
  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chain = useRef<Promise<boolean>>(Promise.resolve(true));
  const heading = useRef<HTMLHeadingElement>(null);
  const stepRow = useRef<HTMLOListElement>(null);
  // the Templates button in the top bar, and the designs it opens
  const [pick, setPick] = useState(false);
  const pickBtn = useRef<HTMLButtonElement>(null);
  const pickBox = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pick) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent) { if (e.key === "Escape") { setPick(false); pickBtn.current?.focus(); } return; }
      const t = e.target as Node;
      if (!pickBox.current?.contains(t) && !pickBtn.current?.contains(t)) setPick(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [pick]);

  // undo and redo: copies of the CV from before each change (a burst of typing counts as one change)
  const past = useRef<Cv[]>([]);
  const future = useRef<Cv[]>([]);
  const lastPush = useRef(0);
  const [hist, setHist] = useState({ undo: false, redo: false });

  useEffect(() => {
    let live = true;
    fetch(`/api/cv/${id}`, { cache: "no-store" })
      .then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.error); return j.cv; })
      .then((c) => {
        if (!live) return;
        const v = { title: c.title, pageSize: c.pageSize, data: c.data };
        latest.current = v;
        setCv(v);
        setMeta({ isPrimary: !!c.isPrimary, shareToken: c.shareToken ?? null });
      })
      .catch((e: Error) => { if (live) setLoadError(e.message || "Couldn’t open this CV."); });
    return () => { live = false; };
  }, [id]);

  /** Save the latest copy now (after any save already running). Resolves true once it's saved. */
  const flush = useCallback((): Promise<boolean> => {
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    if (!dirty.current) return chain.current;
    dirty.current = false;
    chain.current = chain.current.then(async () => {
      const c = latest.current;
      if (!c) return false;
      const check = cvDataSchema.safeParse(c.data);
      if (!check.success) { setSave("invalid"); setSaveError(check.error.issues[0]?.message ?? ""); return false; }
      setSave("saving");
      try {
        const r = await fetch(`/api/cv/${id}`, {
          method: "PATCH", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: c.title.trim() || "My CV", pageSize: c.pageSize, data: c.data }),
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || "Couldn’t save.");
        setSave(dirty.current ? "pending" : "saved");
        setSaveError("");
        return true;
      } catch (e) {
        dirty.current = true; // try again with the next change, or on the next export
        setSave("error");
        setSaveError((e as Error).message);
        return false;
      }
    });
    return chain.current;
  }, [id]);

  /** Show this copy and save it a second later. */
  const commit = useCallback((next: Cv) => {
    latest.current = next;
    setCv(next);
    dirty.current = true;
    setSave("pending");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => { void flush(); }, 1000);
  }, [flush]);

  const change = useCallback((fn: (c: Cv) => Cv) => {
    const now = latest.current;
    if (!now) return;
    const t = Date.now();
    if (t - lastPush.current > 800) past.current = [...past.current, now].slice(-100);
    lastPush.current = t;
    future.current = [];
    setHist({ undo: true, redo: false });
    commit(fn(now));
  }, [commit]);
  const setData = useCallback((fn: (d: CvData) => CvData) => change((c) => ({ ...c, data: fn(c.data) })), [change]);

  const undo = useCallback(() => {
    const prev = past.current.at(-1);
    if (!prev || !latest.current) return;
    past.current = past.current.slice(0, -1);
    future.current = [...future.current, latest.current];
    lastPush.current = 0;
    commit(prev);
    setHist({ undo: past.current.length > 0, redo: future.current.length > 0 });
  }, [commit]);
  const redo = useCallback(() => {
    const next = future.current.at(-1);
    if (!next || !latest.current) return;
    future.current = future.current.slice(0, -1);
    past.current = [...past.current, latest.current];
    lastPush.current = 0;
    commit(next);
    setHist({ undo: past.current.length > 0, redo: future.current.length > 0 });
  }, [commit]);

  // ⌘Z / Ctrl+Z and ⇧⌘Z / Ctrl+Y, except while typing in a field (which has its own undo)
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el?.closest("input, textarea, select, [contenteditable='true']")) return;
      const k = e.key.toLowerCase();
      if (k === "z" && !e.shiftKey) { e.preventDefault(); undo(); }
      else if ((k === "z" && e.shiftKey) || k === "y") { e.preventDefault(); redo(); }
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  }, [undo, redo]);

  // warn before leaving with changes not yet saved, save when the tab is hidden, and save on the way out
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty.current) { void flush(); e.preventDefault(); } };
    const hide = () => { if (document.visibilityState === "hidden") void flush(); };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("visibilitychange", hide);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("visibilitychange", hide);
      void flush();
    };
  }, [flush]);

  // keep the open step in view in the step row (it scrolls sideways on phones)
  const loaded = cv !== null;
  useEffect(() => {
    const row = stepRow.current, chip = row?.children[step] as HTMLElement | undefined;
    if (row && chip) row.scrollTo({ left: chip.offsetLeft - row.clientWidth / 2 + chip.clientWidth / 2, behavior: "smooth" });
  }, [step, loaded]);

  const issues = useMemo(() => {
    if (!cv) return {} as Record<string, string>;
    const r = cvDataSchema.safeParse(cv.data);
    return r.success ? {} : Object.fromEntries(r.error.issues.map((i) => [i.path.join("."), i.message]));
  }, [cv]);

  const placeholders = !!cv && /\[X[^\]]*\]/.test(JSON.stringify(cv.data));
  // example text from the template that hasn't been replaced yet (lib/cv/examples.ts)
  const left = cv ? exampleCount(cv.data) : 0;
  const { busy, download } = useCvDownload({ id, flush, placeholders, examples: left > 0 });

  /** Open a step: saves first, and puts the reader at its heading. */
  const go = (i: number) => {
    const n = Math.max(0, Math.min(STEPS.length - 1, i));
    setStep(n);
    setContactError(false);
    setTab("edit");
    window.history.replaceState(null, "", `#${STEPS[n].id}`);
    void flush();
    window.scrollTo({ top: 0, behavior: "smooth" });
    setTimeout(() => heading.current?.focus({ preventScroll: true }), 0);
  };

  const remove = async () => {
    const r = await fetch(`/api/cv/${id}`, { method: "DELETE" });
    if (!r.ok) { toast("Couldn’t delete the CV. Please try again."); return; }
    dirty.current = false;
    toast("CV deleted");
    router.push("/cv");
  };

  const call = async (url: string, method: string, body?: object) => {
    const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || "That didn’t work. Please try again.");
    return j;
  };
  const setPrimary = async (primary: boolean) => {
    try {
      await call(`/api/cv/${id}/primary`, "POST", { primary });
      setMeta((m) => ({ ...m, isPrimary: primary }));
      toast(primary ? "This is now your primary CV" : "No longer your primary CV");
    } catch (e) { toast((e as Error).message); }
  };
  const setShare = async (on: boolean) => {
    try {
      const j = on ? await call(`/api/cv/${id}/share`, "POST") : await call(`/api/cv/${id}/share`, "DELETE");
      setMeta((m) => ({ ...m, shareToken: on ? j.token : null }));
      toast(on ? "Share link ready" : "Share link turned off. The old link no longer works.");
    } catch (e) { toast((e as Error).message); }
  };
  const duplicate = async () => {
    try {
      if (!(await flush())) throw new Error("Fix the form first, then make the copy.");
      const j = await call(`/api/cv/${id}/duplicate`, "POST");
      toast("Copy made. You’re now editing the copy.");
      router.push(`/cv/${j.cv.id}`);
    } catch (e) { toast((e as Error).message); }
  };

  /** A missing keyword from the ATS check, added to an "Additional skills" group. */
  const addKeyword = (term: string) => {
    setData((x) => {
      if (x.skills.some((g) => g.keywords.some((k) => k.trim().toLowerCase() === term.toLowerCase()))) return x;
      const at = x.skills.findIndex((g) => g.name === "Additional skills");
      if (at >= 0) return { ...x, skills: x.skills.map((g, i) => (i === at ? { ...g, keywords: [...g.keywords, term].slice(0, 40) } : g)) };
      return { ...x, skills: [...x.skills, { name: "Additional skills", keywords: [term], source: "user" as const }].slice(0, 20) };
    });
    toast(`Added ${term} to Skills`);
  };

  /** An uploaded CV file fills in every step. The design stays as chosen; asks first if there's your own text to lose. */
  const fillFrom = async (r: ParseResult) => {
    const now = latest.current?.data;
    if (!now) return;
    const mine = clearExamples(now);
    if (now.sectionOrder.some((k) => hasContent(mine, k))) {
      const sure = await confirmDialog({
        title: "Replace what’s in this CV?",
        text: `Every step is filled in from “${r.fileName}”, replacing what you’ve written here. You can undo it afterwards.`,
        confirm: "Replace", danger: false, icon: "upload",
      });
      if (!sure) return;
    }
    const before = latest.current!.data;
    setData((x) => ({
      ...r.data,
      template: x.template,
      basics: { ...r.data.basics, name: r.data.basics.name || x.basics.name, email: r.data.basics.email || x.basics.email },
    }));
    toast(`Filled in from ${r.fileName}. Check each step.`, { label: "Undo", run: () => setData(() => before) });
  };

  if (loadError) {
    return (
      <div className="wrap grid place-items-center py-24">
        <div className="grid max-w-[440px] gap-3 rounded-[22px] border border-line bg-surface p-8 text-center">
          <h1 className="m-0 font-display text-[1.5rem] font-bold">Can’t open this CV</h1>
          <p className="m-0 text-muted">{loadError}</p>
          <Link href="/cv" className="font-semibold text-route hover:underline">← Back to your CVs</Link>
        </div>
      </div>
    );
  }
  if (!cv) return <div className="wrap py-24 text-center text-muted" aria-busy="true">Opening your CV…</div>;

  const d = cv.data;
  const ats = ai;
  const s = STEPS[step];
  const last = step === STEPS.length - 1;
  const clearAll = () => {
    const before = d;
    setData(clearExamples);
    toast("Example text cleared", { label: "Undo", run: () => setData(() => before) });
  };
  const next = () => {
    if (s.id === "contact" && !stepDone("contact", d)) { setContactError(true); return; }
    go(step + 1);
  };
  const showCheck = () => { setSide("check"); setTab("check"); };
  const setBasics = (p: Partial<CvData["basics"]>) => setData((x) => ({ ...x, basics: { ...x.basics, ...p } }));
  const todo = STEPS.filter((t) => t.id !== "finish" && t.id !== "extras" && !stepDone(t.id, d));

  const tpl = templateOf(d.template);
  const filled = STEPS.filter((t) => t.id !== "finish" && stepDone(t.id, d)).length;
  const pct = Math.round((filled / (STEPS.length - 1)) * 100);
  const checking = ats && side === "check";
  const cols = checking
    ? "lg:max-[1139px]:grid-cols-[200px_minmax(0,1fr)_380px] min-[1140px]:max-xl:grid-cols-[240px_minmax(0,1fr)_420px] xl:grid-cols-[260px_minmax(0,1fr)_500px] 2xl:grid-cols-[280px_minmax(0,1fr)_600px]"
    : "lg:max-[1139px]:grid-cols-[200px_minmax(0,1fr)_320px] min-[1140px]:max-xl:grid-cols-[240px_minmax(0,1fr)_360px] xl:grid-cols-[260px_minmax(0,1fr)_430px] 2xl:grid-cols-[280px_minmax(0,1fr)_520px]";
  // (1024–1139px: a narrower steps card without subtitles, so the form keeps two fields a row; the ranges don't
  // overlap, as an arbitrary breakpoint's rules can come out before lg's)
  // the cards either side of the form stay in view, just under the top bar
  const stick = " lg:sticky lg:top-[calc(var(--top)+5rem)] lg:self-start";

  return (
    // cv-editor: on wide screens the floating AI button hides here, so it doesn't sit on the preview's page and zoom controls
    <div className="cv-editor">
      {/* top bar: back, the CV's name, saved or not, undo/redo, templates, upload, more, download */}
      <div className="sticky top-(--top) z-20 border-b border-line bg-bg/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1600px] items-center gap-2 px-3 sm:gap-3 sm:px-5">
          <Link href="/cv" className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[.92rem] font-semibold text-muted transition-colors hover:bg-sunk hover:text-ink sm:px-3" aria-label="All CVs">
            <span aria-hidden="true">←</span><span className="hidden sm:inline">CVs</span>
          </Link>
          <span className="hidden h-8 w-px shrink-0 bg-line sm:block" aria-hidden="true" />
          <div className="grid min-w-0 flex-1 justify-items-start">
            <label className="sr-only" htmlFor="cvTitle">CV name</label>
            <input id="cvTitle" value={cv.title} maxLength={80} onChange={(e) => change((c) => ({ ...c, title: e.target.value }))}
              className="-ml-2 h-8 w-full max-w-[24rem] min-w-0 truncate rounded-md border border-transparent bg-transparent px-2 font-display text-[1.02rem] font-bold hover:border-line focus:border-route focus:outline-none sm:text-[1.1rem]" />
            <span className="hidden max-w-full truncate text-[.78rem] text-muted sm:block">
              {tpl.name} template · {cv.pageSize === "a4" ? "A4" : "US Letter"}
            </span>
          </div>
          <div className="relative flex shrink-0 items-center gap-1.5 sm:gap-2">
            <SaveStatus state={save} error={saveError} />
            <div className="hidden items-center rounded-full border border-line lg:flex">
              <button type="button" className={iconBtn + " size-10 rounded-l-full rounded-r-none"} onClick={undo} disabled={!hist.undo} aria-label="Undo" title="Undo (⌘Z)"><UndoIcon /></button>
              <span className="h-5 w-px bg-line" aria-hidden="true" />
              <button type="button" className={iconBtn + " size-10 rounded-l-none rounded-r-full"} onClick={redo} disabled={!hist.redo} aria-label="Redo" title="Redo (⇧⌘Z)"><UndoIcon redo /></button>
            </div>
            <button ref={pickBtn} type="button" aria-haspopup="dialog" aria-expanded={pick} onClick={() => setPick((v) => !v)} title="Change the design"
              className={"inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-2.5 text-[.9rem] font-semibold transition-colors lg:px-3.5 "
                + (pick ? "border-muted bg-sunk" : "border-line hover:border-muted")}>
              <GridIcon /><span className="hidden lg:inline">Templates</span><span className="sr-only lg:hidden">Templates</span>
            </button>
            {ai && <CvUploadButton onParsed={(r) => void fillFrom(r)} onError={(m) => toast(m)} />}
            <ExportMenu id={id} pageSize={cv.pageSize} flush={flush} placeholders={placeholders} examples={left > 0}
              onPageSize={(p) => change((c) => ({ ...c, pageSize: p }))} onDelete={remove}
              isPrimary={meta.isPrimary} onPrimary={setPrimary} shareToken={meta.shareToken} onShare={setShare} onDuplicate={duplicate} title={cv.title || "My CV"} />
            {pick && (
              <div ref={pickBox} role="dialog" aria-label="Choose a template"
                className="absolute top-[calc(100%+10px)] right-0 z-30 grid max-h-[min(36rem,calc(100dvh-var(--top)-6rem))] w-[min(32rem,calc(100vw-1.5rem))] gap-2 overflow-y-auto rounded-2xl border border-line bg-surface p-3 shadow-(--shadow)">
                <div className="flex items-start justify-between gap-3 px-1.5 pt-1">
                  <span className="grid gap-0.5">
                    <b className="font-display text-[1.02rem]">Templates</b>
                    <span className="text-[.84rem] text-muted">Your text stays the same; only the design changes.</span>
                  </span>
                  <button type="button" className={iconBtn} onClick={() => { setPick(false); pickBtn.current?.focus(); }} aria-label="Close">✕</button>
                </div>
                <TemplateGrid value={d.template} name={d.basics.name} label={d.basics.label} onChange={(t) => setData((x) => ({ ...x, template: t }))} />
              </div>
            )}
          </div>
        </div>
        {(save === "error" || save === "invalid") && saveError && (
          <p className="m-0 border-t border-line px-5 py-2 text-center text-[.85rem] text-danger" role="alert">
            {save === "invalid" ? `Check the form: ${saveError}.` : `${saveError} We’ll try again when you make another change.`}
          </p>
        )}
      </div>

      <div className={"mx-auto max-w-[1600px] px-3 pt-4 pb-24 sm:px-5 lg:grid lg:items-start lg:gap-4 lg:px-4 lg:pb-8 xl:gap-5 xl:px-5 " + cols}>
        {/* wide screens: every step, ticked once it's filled in, under how much of the CV is done */}
        <nav aria-label="Steps" className={"hidden rounded-2xl border border-line bg-surface p-2 lg:block lg:max-h-[calc(100dvh-var(--top)-6rem)] lg:overflow-y-auto [scrollbar-width:thin]" + stick}>
          <div className="grid gap-2 px-2.5 pt-2 pb-3">
            <div className="flex items-baseline justify-between gap-2 text-[.82rem] font-semibold">
              <span>Step {step + 1} of {STEPS.length}</span>
              <span className="text-highlight" title="How much of your CV is filled in">{pct}% done</span>
            </div>
            <span className="block h-1.5 overflow-hidden rounded-full bg-sunk" aria-hidden="true">
              <span className="block h-full rounded-full bg-highlight transition-[width] duration-300" style={{ width: `${pct}%` }} />
            </span>
          </div>
          <ol className="relative m-0 grid list-none gap-1 p-0">
            {STEPS.map((t, k) => {
              const on = k === step, ok = stepDone(t.id, d);
              return (
                <li key={t.id}>
                  <button type="button" onClick={() => go(k)} aria-current={on ? "step" : undefined}
                    className={"flex w-full items-center gap-2.5 rounded-xl border px-2 py-1.5 text-left transition-colors "
                      + (on ? "border-highlight/55 bg-highlight/8" : "border-transparent hover:bg-sunk")}>
                    <span className={"grid size-9 shrink-0 place-items-center rounded-full transition-colors " + (on ? "bg-highlight text-white" : "bg-sunk text-muted")}>
                      <StepIcon id={t.id} size={18} />
                    </span>
                    <span className="grid min-w-0 flex-1 leading-snug">
                      <span className="text-[.9rem] font-semibold">{t.nav}</span>
                      <span className="hidden text-[.75rem] text-muted min-[1140px]:block">{t.sub}</span>
                    </span>
                    {t.id !== "finish" && (ok
                      ? <span className="grid size-[18px] shrink-0 place-items-center rounded-full bg-done text-bg"><CheckIcon size={10} /><span className="sr-only">(filled in)</span></span>
                      : <span className="size-[18px] shrink-0 rounded-full border-2 border-line" aria-hidden="true" />)}
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        {/* phones and tablets: the form, the page or (with AI) the ATS check */}
        <div className={"mb-3 grid gap-1 rounded-xl border border-line bg-surface p-1 lg:hidden " + (ats ? "grid-cols-3" : "grid-cols-2")} role="tablist" aria-label="View">
          {(ats ? (["edit", "preview", "check"] as const) : (["edit", "preview"] as const)).map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => { setTab(t); if (t !== "edit") setSide(t); }}
              className={"h-11 rounded-lg font-semibold " + (tab === t ? "bg-sunk text-ink" : "text-muted")}>
              {t === "edit" ? "Edit" : t === "preview" ? "Preview" : "ATS check"}
            </button>
          ))}
        </div>

        <ExampleText.Provider value={isExampleText}>
          <div className={(tab === "edit" ? "grid" : "hidden") + " min-w-0 grid-cols-1 gap-3 lg:grid"}>
            {/* phones and tablets: every step in a row that scrolls sideways, ticked once it's filled in */}
            <nav aria-label="Steps" className="min-w-0 lg:hidden">
              <ol ref={stepRow} className="relative m-0 -mx-1 flex list-none gap-1.5 overflow-x-auto p-1 [scrollbar-width:none]">
                {STEPS.map((t, k) => {
                  const on = k === step, ok = stepDone(t.id, d);
                  return (
                    <li key={t.id} className="shrink-0">
                      <button type="button" onClick={() => go(k)} aria-current={on ? "step" : undefined}
                        className={"inline-flex h-9 items-center gap-2 rounded-full border pr-3.5 pl-1.5 text-[.86rem] font-semibold transition-colors "
                          + (on ? "border-highlight/55 bg-highlight/8 text-ink" : "border-line text-muted hover:border-muted hover:text-ink")}>
                        <span className={"grid size-6 place-items-center rounded-full text-[.74rem] font-bold "
                          + (ok ? "bg-done text-bg" : on ? "bg-highlight text-white" : "bg-sunk text-muted")}>
                          {ok ? <CheckIcon /> : k + 1}
                        </span>
                        {t.nav}
                        {ok && <span className="sr-only">(filled in)</span>}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </nav>

            <section aria-labelledby="stepTitle" className="min-w-0 rounded-2xl border border-line bg-surface">
              <header className="flex items-start gap-4 border-b border-line px-5 py-5 sm:px-7 sm:pt-6">
                <span className="hidden size-12 shrink-0 place-items-center rounded-full bg-highlight/12 text-highlight sm:grid">
                  <StepIcon id={s.id} size={22} />
                </span>
                <div className="grid min-w-0 gap-1">
                  <span className="font-mono text-[.72rem] font-medium tracking-wide text-muted uppercase lg:hidden">Step {step + 1} of {STEPS.length}</span>
                  <h1 id="stepTitle" ref={heading} tabIndex={-1}
                    className="m-0 font-display text-[clamp(1.35rem,2.1vw,1.7rem)] leading-tight font-bold tracking-[-.015em] focus:outline-none">{s.title}</h1>
                  <p className="m-0 max-w-[62ch] text-[.94rem] leading-relaxed text-muted">{s.intro}</p>
                </div>
              </header>

              <div className="grid grid-cols-1 gap-6 px-5 py-6 sm:px-7">
                {left > 0 && (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-highlight/35 bg-highlight/8 px-4 py-2.5">
                    <span className="min-w-0 flex-1 basis-60 text-[.88rem]">
                      <b>{left === 1 ? "1 piece" : `${left} pieces`} of example text left</b>
                      <span className="text-muted">, shown in grey. Click one and type to replace it.</span>
                    </span>
                    <button type="button" onClick={clearAll}
                      className="h-9 rounded-full border border-line px-3.5 text-[.86rem] font-semibold whitespace-nowrap transition hover:border-muted">Clear all examples</button>
                  </div>
                )}

                {s.id === "contact" && (
                  <>
                    <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
                      <TextField label="Full name" icon="user" required value={d.basics.name} autoComplete="name" placeholder="e.g. Ayesha Rahman"
                        error={issues["basics.name"]} onChange={(v) => setBasics({ name: v })} />
                      <TextField label="Job title you want" icon="briefcase" value={d.basics.label} placeholder="e.g. Frontend Developer" error={issues["basics.label"]}
                        hint="Shown under your name." onChange={(v) => setBasics({ label: v })} />
                      <TextField label="Email" icon="mail" type="email" value={d.basics.email} autoComplete="email" placeholder="you@example.com"
                        error={issues["basics.email"]} onChange={(v) => setBasics({ email: v })} />
                      <TextField label="Phone" icon="phone" type="tel" value={d.basics.phone} autoComplete="tel" placeholder="+880 1XXX-XXXXXX" onChange={(v) => setBasics({ phone: v })} />
                      <TextField label="City" icon="pin" value={d.basics.location?.city} placeholder="e.g. Dhaka"
                        onChange={(v) => setBasics({ location: { ...d.basics.location, city: v } })} />
                      <TextField label="Country" icon="flag" value={d.basics.location?.country} placeholder="e.g. Bangladesh"
                        onChange={(v) => setBasics({ location: { ...d.basics.location, country: v } })} />
                      <TextField label="Website or portfolio" icon="link" value={d.basics.url} placeholder="yoursite.dev" className="sm:col-span-2" onChange={(v) => setBasics({ url: v })} />
                    </div>
                    <p className="-mt-2 m-0 text-[.82rem] text-muted"><span className="text-highlight" aria-hidden="true">*</span> Needed. Add an email address, a phone number or both.</p>
                    <Profiles list={d.basics.profiles ?? []} onChange={(p) => setBasics({ profiles: p })} />
                  </>
                )}

                {s.id === "experience" && (
                  <List items={d.work} what="job" addLabel="Add a job"
                    blank={{ name: "", position: "", location: "", startDate: "", endDate: "", highlights: [] }}
                    onChange={(v) => setData((x) => ({ ...x, work: v }))}
                    heading={(w) => [w.position, w.name].filter(Boolean).join(" at ") || "New job"}
                    detail={(w) => dateRange(w.startDate, w.endDate, true)}
                    render={(w, patch, i) => (
                      <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
                        <TextField label="Job title" icon="briefcase" value={w.position} placeholder="e.g. Junior Developer" onChange={(v) => patch({ position: v })} />
                        <TextField label="Company" icon="building" value={w.name} onChange={(v) => patch({ name: v })} />
                        <TextField label="Location" icon="pin" value={w.location} placeholder="e.g. Dhaka or Remote" className="sm:col-span-2" onChange={(v) => patch({ location: v })} />
                        <MonthField label="Start" value={w.startDate} onChange={(v) => patch({ startDate: v })} />
                        <div className="grid gap-2">
                          <MonthField label="End" value={w.endDate} disabled={!w.endDate} placeholder={w.endDate ? undefined : "Present"} onChange={(v) => patch({ endDate: v })} />
                          <label className="flex items-center gap-2 text-[.88rem] text-muted">
                            <input type="checkbox" className="size-4 accent-[var(--highlight)]" checked={!w.endDate}
                              onChange={(e) => patch({ endDate: e.target.checked ? "" : thisMonth() })} />
                            I work here now
                          </label>
                        </div>
                        <div className="sm:col-span-2">
                          <BulletsField label="What you did" value={w.highlights} placeholder={"Built …\nImproved …"} onChange={(v) => patch({ highlights: v })} />
                          {ai && <BulletAssist cvId={id} bullets={w.highlights} position={w.position} company={w.name}
                            onReplace={(j, t) => patch({ highlights: w.highlights.map((h, k) => (k === j ? t : h)) })} />}
                        </div>
                        {issues[`work.${i}.startDate`] && <p className="m-0 text-[.8rem] text-danger sm:col-span-2">{issues[`work.${i}.startDate`]}</p>}
                      </div>
                    )} />
                )}

                {s.id === "education" && (
                  <List items={d.education} what="school" addLabel="Add education"
                    blank={{ institution: "", area: "", studyType: "", startDate: "", endDate: "", score: "" }}
                    onChange={(v) => setData((x) => ({ ...x, education: v }))}
                    heading={(e) => [[e.studyType, e.area].filter(Boolean).join(" in "), e.institution].filter(Boolean).join(", ") || "New education"}
                    detail={(e) => dateRange(e.startDate, e.endDate)}
                    render={(e, patch) => (
                      <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
                        <TextField label="School or university" icon="building" value={e.institution} className="sm:col-span-2" onChange={(v) => patch({ institution: v })} />
                        <TextField label="Degree" icon="cap" value={e.studyType} placeholder="e.g. BSc" onChange={(v) => patch({ studyType: v })} />
                        <TextField label="Subject" icon="book" value={e.area} placeholder="e.g. Computer Science" onChange={(v) => patch({ area: v })} />
                        <MonthField label="Start" value={e.startDate} onChange={(v) => patch({ startDate: v })} />
                        <MonthField label="End (or expected)" value={e.endDate} onChange={(v) => patch({ endDate: v })} />
                        <TextField label="Result" icon="star" value={e.score} placeholder="e.g. CGPA 3.6/4.0" maxLength={40} onChange={(v) => patch({ score: v })} />
                      </div>
                    )} />
                )}

                {s.id === "skills" && (
                  <>
                    <RoadmapAutofillPanel data={d} onApply={setData} />
                    <List items={d.skills} what="skill group" addLabel="Add a skill group"
                      blank={{ name: "", keywords: [], source: "user" as const }} onChange={(v) => setData((x) => ({ ...x, skills: v }))}
                      heading={(g) => g.name || "Skill group"} detail={(g) => `${g.keywords.filter((k) => k.trim()).length} skills`}
                      badge={(g) => (g.source === "roadmap" ? "From your roadmaps" : undefined)}
                      render={(g, patch) => (
                        <div className="grid gap-x-5 gap-y-4 sm:grid-cols-[minmax(0,.7fr)_minmax(0,1.3fr)]">
                          <TextField label="Group" icon="tag" value={g.name} placeholder="e.g. Languages" onChange={(v) => patch({ name: v })} />
                          <TextField label="Skills (comma separated)" value={g.keywords.join(", ")} maxLength={1200}
                            placeholder="JavaScript, TypeScript, Python" onChange={(v) => patch({ keywords: v.split(/,\s*/).slice(0, 40) })} />
                        </div>
                      )} />
                  </>
                )}

                {s.id === "projects" && (
                  <List items={d.projects} what="project" addLabel="Add a project"
                    blank={{ name: "", description: "", highlights: [], url: "" }} onChange={(v) => setData((x) => ({ ...x, projects: v }))}
                    heading={(p) => p.name || "New project"} detail={(p) => p.url ?? ""}
                    render={(p, patch) => (
                      <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
                        <TextField label="Project name" icon="code" value={p.name} onChange={(v) => patch({ name: v })} />
                        <TextField label="Link" icon="link" value={p.url} placeholder="github.com/you/project" onChange={(v) => patch({ url: v })} />
                        <TextArea label="One-line description" rows={2} maxLength={600} value={p.description} className="sm:col-span-2"
                          placeholder="What it is and what you built it with." onChange={(v) => patch({ description: v })} />
                        <div className="sm:col-span-2">
                          <BulletsField label="Highlights" value={p.highlights} onChange={(v) => patch({ highlights: v })} />
                          {ai && <BulletAssist cvId={id} bullets={p.highlights ?? []} position={p.name}
                            onReplace={(j, t) => patch({ highlights: (p.highlights ?? []).map((h, k) => (k === j ? t : h)) })} />}
                        </div>
                      </div>
                    )} />
                )}

                {s.id === "summary" && (
                  <div className="grid gap-3">
                    <TextArea label="Professional summary" rows={6} value={d.basics.summary}
                      placeholder="e.g. Frontend developer with 2 years of React and TypeScript, who has built dashboards used by 3,000+ people. Looking for a product team where I can grow into full-stack work."
                      hint="Keep it short. Mention your main skills and the kind of role you want."
                      onChange={(v) => setBasics({ summary: v })} />
                    {ai && <SummaryAssist cvId={id} current={d.basics.summary ?? ""} flush={flush} onAccept={(t) => setBasics({ summary: t })} />}
                  </div>
                )}

                {s.id === "extras" && (
                  <>
                    <section className="grid gap-3" aria-labelledby="certH">
                      <h2 id="certH" className="m-0 font-display text-[1.15rem] font-bold">{SECTION_LABELS.certificates}</h2>
                      <List items={d.certificates} what="certificate" addLabel="Add a certificate"
                        blank={{ name: "", issuer: "", date: "", url: "", source: "user" as const }}
                        onChange={(v) => setData((x) => ({ ...x, certificates: v }))}
                        heading={(c) => c.name || "New certificate"} detail={(c) => c.issuer ?? ""}
                        badge={(c) => (c.source === "trackmyroadmap" ? "From your roadmaps" : undefined)}
                        render={(c, patch) => (
                          <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
                            <TextField label="Certificate" icon="award" value={c.name} onChange={(v) => patch({ name: v })} />
                            <TextField label="Issued by" icon="building" value={c.issuer} onChange={(v) => patch({ issuer: v })} />
                            <MonthField label="Date" value={c.date} onChange={(v) => patch({ date: v })} />
                            <TextField label="Link" icon="link" value={c.url} placeholder="Verification link" onChange={(v) => patch({ url: v })} />
                          </div>
                        )} />
                    </section>
                    <section className="grid gap-3" aria-labelledby="langH">
                      <h2 id="langH" className="m-0 font-display text-[1.15rem] font-bold">{SECTION_LABELS.languages}</h2>
                      <List items={d.languages ?? []} what="language" addLabel="Add a language"
                        blank={{ language: "", fluency: "" }} onChange={(v) => setData((x) => ({ ...x, languages: v }))}
                        heading={(l) => l.language || "New language"} detail={(l) => l.fluency ?? ""}
                        render={(l, patch) => (
                          <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
                            <TextField label="Language" icon="globe" value={l.language} placeholder="e.g. English" onChange={(v) => patch({ language: v })} />
                            <TextField label="Level" icon="level" value={l.fluency} placeholder="e.g. Fluent, Native" onChange={(v) => patch({ fluency: v })} />
                          </div>
                        )} />
                    </section>
                  </>
                )}

                {s.id === "finish" && (
                  <>
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-4 rounded-xl border border-line bg-bg p-5">
                      <span className="grid min-w-0 flex-1 basis-60 gap-0.5">
                        <b className="font-display text-[1.08rem]">Download your CV</b>
                        <span className="text-[.88rem] text-muted">The PDF is for applying. Get the Word file if a job site asks for one.</span>
                      </span>
                      <div className="flex flex-wrap gap-2">
                        <button type="button" className="inline-flex h-11 items-center gap-2 rounded-full bg-highlight px-5 font-semibold text-white transition hover:brightness-110 disabled:opacity-50"
                          onClick={() => void download("pdf")} disabled={!!busy}><DownloadIcon />{busy === "pdf" ? "Preparing…" : "PDF"}</button>
                        <button type="button" className="inline-flex h-11 items-center gap-2 rounded-full border border-line px-5 font-semibold transition hover:border-muted disabled:opacity-50"
                          onClick={() => void download("docx")} disabled={!!busy}><DownloadIcon />{busy === "docx" ? "Preparing…" : "Word"}</button>
                      </div>
                    </div>
                    {todo.length > 0 && (
                      <div className="grid gap-2.5 rounded-xl border border-line p-5">
                        <b className="text-[.95rem]">Not filled in yet</b>
                        <div className="flex flex-wrap gap-2">
                          {todo.map((t) => (
                            <button key={t.id} type="button" onClick={() => go(stepIndex(t.id))}
                              className="h-9 rounded-full border border-line px-3.5 text-[.86rem] font-semibold text-muted transition hover:border-muted hover:text-ink">
                              {t.nav} →
                            </button>
                          ))}
                        </div>
                        <span className="text-[.84rem] text-muted">Empty sections are left out of the CV.</span>
                      </div>
                    )}
                    {ats && (
                      <div className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-xl border border-line p-5">
                        <span className="grid min-w-0 flex-1 basis-60 gap-0.5">
                          <b className="font-display text-[1.08rem]">Check it against a job post</b>
                          <span className="text-[.88rem] text-muted">Paste a job ad to see which of its keywords your CV is missing.</span>
                        </span>
                        <button type="button" onClick={showCheck}
                          className="h-11 rounded-full border border-line px-5 font-semibold transition hover:border-muted">Run the ATS check</button>
                      </div>
                    )}
                    <section className="grid gap-3" aria-labelledby="orderH">
                      <h2 id="orderH" className="m-0 font-display text-[1.15rem] font-bold">Section order</h2>
                      <Order order={d.sectionOrder} onChange={(o) => setData((x) => ({ ...x, sectionOrder: o }))} />
                    </section>
                  </>
                )}

                {contactError && (
                  <p className="m-0 rounded-xl border border-danger/40 bg-danger/8 px-4 py-3 text-[.9rem]" role="alert">
                    Add your full name and an email address or phone number, so recruiters can reach you.
                  </p>
                )}
              </div>

              {/* Previous / Next: stays at the bottom of the screen on wide screens while a long step scrolls */}
              <footer className="z-10 flex items-center justify-between gap-3 rounded-b-2xl border-t border-line bg-surface px-5 py-4 sm:px-7 lg:sticky lg:bottom-0">
                <button type="button" onClick={() => go(step - 1)} disabled={step === 0}
                  className="inline-flex h-11 items-center gap-2 rounded-full border border-line px-5 font-semibold whitespace-nowrap transition-colors hover:border-muted disabled:pointer-events-none disabled:opacity-40">
                  <span aria-hidden="true">←</span> Previous
                </button>
                {last
                  ? <Link href="/cv" className="inline-flex h-11 items-center rounded-full bg-highlight px-7 font-semibold text-white transition hover:brightness-110">Done</Link>
                  : (
                    <button type="button" onClick={next} aria-label={`Next: ${STEPS[step + 1].nav}`}
                      className="inline-flex h-11 items-center gap-2 rounded-full bg-highlight px-6 font-semibold whitespace-nowrap text-white transition hover:brightness-110">
                      <span>Next<span className="hidden sm:inline">: {STEPS[step + 1].nav}</span></span><span aria-hidden="true">→</span>
                    </button>
                  )}
              </footer>
            </section>
          </div>
        </ExampleText.Provider>

        {/* the page as it will print, or the ATS check */}
        <PreviewCard className={(tab !== "edit" ? "flex" : "hidden") + " lg:flex" + stick}
          data={d} pageSize={cv.pageSize} ats={ats} side={side} onSide={(v) => { setSide(v); setTab(v); }} onFull={() => setFull(true)}
          check={<AtsCheckPanel cvId={id} data={d} flush={flush} onAddKeyword={addKeyword} onGoTo={(sec) => go(stepIndex(STEP_OF[sec]))} />} />
      </div>

      {full && <FullPreview data={d} pageSize={cv.pageSize} onClose={() => setFull(false)} />}
    </div>
  );
}

const thisMonth = () => new Date().toISOString().slice(0, 7);

/** Saved or not, beside the buttons in the top bar; it saves by itself. */
function SaveStatus({ state, error }: { state: SaveState; error: string }) {
  const bad = state === "error" || state === "invalid";
  const label = bad ? "Not saved" : state === "saved" ? "Saved" : "Saving…";
  return (
    <span role="status" title={bad && error ? `${label}: ${error}` : state === "saved" ? "Your changes save by themselves" : label}
      className={"inline-flex h-10 shrink-0 items-center gap-1.5 px-1 text-[.86rem] font-medium " + (bad ? "text-danger" : "text-muted")}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
        className={(state === "saved" ? "text-done" : "") + (state === "saving" || state === "pending" ? " animate-pulse" : "")}>
        <path d="M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 9.5a4 4 0 0 1-.5 8.5z" />
        {state === "saved" && <path d="m9.5 13.5 2 2 3.5-3.5" />}
        {bad && <path d="M12 10.5v3m0 2.5h.01" />}
      </svg>
      <span className="sr-only lg:not-sr-only">{label}</span>
    </span>
  );
}

const ZOOMS = [0.5, 0.75, 1, 1.25, 1.5, 2];

/**
 * The right-hand card: the CV page by page, or the ATS check. Wide screens: it stays in view, as tall as the screen
 * allows, with a page counter and zoom along its foot (100% = the page fits the card's width).
 */
function PreviewCard({ className, data, pageSize, ats, side, onSide, onFull, check }: {
  className: string; data: CvData; pageSize: PageSize; ats: boolean; side: "preview" | "check";
  onSide: (v: "preview" | "check") => void; onFull: () => void; check: React.ReactNode;
}) {
  const body = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [count, setCount] = useState(1);
  const [cur, setCur] = useState(0);
  // while zooming, the scroll position as a share of the whole height, so the same part stays in view
  const keep = useRef<number | null>(null);
  const checking = ats && side === "check";

  const pages = () => Array.from(body.current?.querySelectorAll<HTMLElement>("figure") ?? []);
  const track = useCallback(() => {
    const el = body.current;
    if (!el) return;
    const line = el.scrollTop + el.clientHeight * 0.4;
    let k = 0;
    pages().forEach((f, i) => { if (f.offsetTop <= line) k = i; });
    setCur(k);
  }, []);
  const toPage = (k: number) => {
    const el = body.current, f = pages()[k];
    if (el && f) el.scrollTo({ top: f.offsetTop - 16, behavior: "smooth" });
  };
  const zoomTo = (z: number) => {
    const el = body.current;
    keep.current = el && el.scrollHeight > el.clientHeight ? el.scrollTop / el.scrollHeight : null;
    setZoom(z);
    setTimeout(() => { keep.current = null; }, 500);
  };
  const at = ZOOMS.indexOf(zoom);

  useEffect(() => {
    const el = inner.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const b = body.current;
      if (b && keep.current !== null) b.scrollTop = keep.current * b.scrollHeight;
      track();
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [checking, track]);

  const small = iconBtn + " size-8";
  return (
    <aside aria-label={checking ? "ATS check" : "CV preview"}
      className={"relative min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface lg:h-[calc(100dvh-var(--top)-6rem)] " + className}>
      <div className="flex h-12 shrink-0 items-center gap-2.5 border-b border-line pr-1.5 pl-4">
        <span className="text-muted">{checking ? <FieldIcon name="star" size={18} /> : <EyeIcon />}</span>
        <b className="min-w-0 flex-1 truncate font-display text-[1rem]">{checking ? "ATS check" : "CV preview"}</b>
        {ats && (
          <button type="button" onClick={() => onSide(checking ? "preview" : "check")}
            className="hidden h-9 items-center rounded-full border border-line px-3 text-[.84rem] font-semibold whitespace-nowrap transition-colors hover:border-muted lg:inline-flex">
            {checking ? "Back to preview" : "ATS check"}
          </button>
        )}
        {!checking && (
          <button type="button" onClick={onFull} className={iconBtn + " size-9"} aria-label="Full-size preview" title="Full-size preview">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
            </svg>
          </button>
        )}
      </div>

      <div ref={body} onScroll={track} className="relative min-h-0 flex-1 overflow-auto bg-band p-3 [scrollbar-width:thin] sm:p-4">
        {checking ? check : (
          <div ref={inner} className="mx-auto" style={{ width: `${zoom * 100}%` }}>
            {/* a click on the page opens it full size (the button above does the same for keyboards) */}
            <div className="cursor-zoom-in" onClick={onFull} aria-hidden="true">
              <CvPreview data={data} pageSize={pageSize} maxScale={4} onPages={setCount} />
            </div>
          </div>
        )}
      </div>

      {!checking && (
        <div className="hidden h-12 shrink-0 items-center justify-between gap-2 border-t border-line px-2 lg:flex">
          <div className="flex items-center" role="group" aria-label="Pages">
            <button type="button" className={small} disabled={cur <= 0} onClick={() => toPage(cur - 1)} aria-label="Previous page"><Chevron left /></button>
            <span className="min-w-[3.25rem] text-center font-mono text-[.8rem] tabular-nums" aria-hidden="true">{Math.min(cur, count - 1) + 1} / {count}</span>
            <span className="sr-only" aria-live="polite">Page {Math.min(cur, count - 1) + 1} of {count}</span>
            <button type="button" className={small} disabled={cur >= count - 1} onClick={() => toPage(cur + 1)} aria-label="Next page"><Chevron /></button>
          </div>
          <div className="flex items-center" role="group" aria-label="Zoom">
            <button type="button" className={small} disabled={at <= 0} onClick={() => zoomTo(ZOOMS[at - 1])} aria-label="Zoom out">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M5 12h14" /></svg>
            </button>
            <button type="button" onClick={() => zoomTo(1)} title="Fit the page to the card"
              className="h-8 min-w-[3.5rem] rounded-lg font-mono text-[.8rem] tabular-nums transition-colors hover:bg-sunk" aria-label={`Zoom ${Math.round(zoom * 100)}%. Fit the page to the card`}>
              {Math.round(zoom * 100)}%
            </button>
            <button type="button" className={small} disabled={at >= ZOOMS.length - 1} onClick={() => zoomTo(ZOOMS[at + 1])} aria-label="Zoom in">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M5 12h14M12 5v14" /></svg>
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}

const EyeIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="2.8" />
  </svg>
);

const GridIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" aria-hidden="true">
    <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
    <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" /><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
  </svg>
);

const Chevron = ({ left }: { left?: boolean }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={left ? "m15 6-6 6 6 6" : "m9 6 6 6-6 6"} />
  </svg>
);

/** The page at a readable size, over everything; Escape or the close button shuts it. */
function FullPreview({ data, pageSize, onClose }: { data: CvData; pageSize: PageSize; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    // (removing the dialog from the page closes it, so there's nothing to undo here)
    if (el && !el.open) el.showModal();
  }, []);
  return (
    <dialog ref={ref} onClose={onClose} aria-label="Full-size preview"
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-transparent p-0 backdrop:bg-slate-950/85">
      <div className="grid min-h-full justify-items-center px-3 py-14 sm:px-8" onClick={(e) => { if (e.target === e.currentTarget) ref.current?.close(); }}>
        <div className="w-full max-w-[860px]"><CvPreview data={data} pageSize={pageSize} /></div>
      </div>
      <button type="button" onClick={() => ref.current?.close()} autoFocus
        className="fixed top-3 right-3 inline-flex h-10 items-center gap-2 rounded-full border border-white/25 bg-slate-900 px-4 text-[.9rem] font-semibold text-white hover:bg-slate-800">
        Close <span className="text-white/60" aria-hidden="true">Esc</span>
      </button>
    </dialog>
  );
}

/** Entries of one section: each folds to one line, and can be moved and removed. New ones open. */
function List<T>({ items, onChange, blank, render, heading, detail, badge, what, addLabel }: {
  items: T[]; onChange: (v: T[]) => void; blank: T; what: string; addLabel: string; badge?: (item: T) => string | undefined;
  heading: (item: T) => string; detail?: (item: T) => string;
  render: (item: T, patch: (p: Partial<T>) => void, index: number) => React.ReactNode;
}) {
  const [fresh, setFresh] = useState<number | null>(null);
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    const a = [...items];
    [a[i], a[j]] = [a[j], a[i]];
    onChange(a);
  };
  return (
    <div className="grid grid-cols-1 gap-3">
      {items.map((item, i) => (
        <Entry key={i} open={items.length <= 2 || i === fresh} title={heading(item)} detail={detail?.(item)} badge={badge?.(item)}
          tools={<RowTools index={i} count={items.length} what={what} onMove={(dir) => move(i, dir)} onRemove={() => onChange(items.filter((_, k) => k !== i))} />}>
          {render(item, (p) => onChange(items.map((x, k) => (k === i ? { ...x, ...p } : x))), i)}
        </Entry>
      ))}
      <button type="button" onClick={() => { setFresh(items.length); onChange([...items, { ...blank }]); }}
        className="flex h-12 items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line font-semibold text-muted transition hover:border-muted hover:text-ink">
        <span className="text-[1.2rem] leading-none" aria-hidden="true">+</span> {addLabel}
      </button>
    </div>
  );
}

/** One entry: its title line (click to open or fold it) and, when open, its fields. `open` only sets how it starts. */
function Entry({ open: start, title, detail, badge, tools, children }: {
  open: boolean; title: string; detail?: string; badge?: string; tools: React.ReactNode; children: React.ReactNode;
}) {
  const [open, setOpen] = useState(start);
  return (
    <div className={"rounded-xl border bg-surface transition-colors " + (open ? "border-muted/60" : "border-line")}>
      <div className="flex items-center gap-2 py-2 pr-2 pl-4">
        <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="flex min-h-11 min-w-0 flex-1 items-center gap-3 text-left">
          <span className="grid min-w-0 flex-1 gap-0.5">
            <span className="flex min-w-0 items-center gap-2">
              <b className="truncate text-[.98rem]">{title}</b>
              {badge && <span className="shrink-0 rounded-full bg-route-soft px-2 py-0.5 text-[.72rem] font-semibold text-route">{badge}</span>}
            </span>
            {detail && <span className="truncate text-[.84rem] text-muted">{detail}</span>}
          </span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
            className={"shrink-0 text-muted transition-transform " + (open ? "rotate-180" : "")}><path d="m6 9 6 6 6-6" /></svg>
        </button>
        {tools}
      </div>
      {open && <div className="border-t border-line px-4 pt-4 pb-5 sm:px-5">{children}</div>}
    </div>
  );
}

const NETWORKS = ["LinkedIn", "GitHub"];

function Profiles({ list, onChange }: { list: { network: string; url: string }[]; onChange: (v: { network: string; url: string }[]) => void }) {
  const missing = NETWORKS.filter((n) => !list.some((p) => p.network.toLowerCase() === n.toLowerCase()));
  return (
    <div className="grid gap-2">
      <span className="text-[.85rem] font-semibold">Profiles</span>
      {list.map((p, i) => (
        <div key={i} className="flex gap-2">
          <input aria-label="Site" className={inputCls.replace("w-full ", "") + " w-28 flex-none sm:w-32"} value={p.network} maxLength={40} placeholder="Site"
            onChange={(e) => onChange(list.map((x, k) => (k === i ? { ...x, network: e.target.value } : x)))} />
          <input aria-label={`${p.network || "Profile"} link`} className={inputCls + " flex-1" + (isExampleText(p.url) ? " text-muted" : "")} value={p.url} maxLength={300} placeholder="linkedin.com/in/you"
            onFocus={(e) => { if (isExampleText(e.target.value)) e.target.select(); }}
            onChange={(e) => onChange(list.map((x, k) => (k === i ? { ...x, url: e.target.value } : x)))} />
          <button type="button" className={iconBtn + " size-11 hover:text-danger"} aria-label={`Remove ${p.network || "profile"}`}
            onClick={() => onChange(list.filter((_, k) => k !== i))}>✕</button>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        {missing.map((n) => (
          <button key={n} type="button" className="h-9 rounded-full border border-line px-3 text-[.86rem] font-semibold text-muted hover:border-muted hover:text-ink"
            onClick={() => onChange([...list, { network: n, url: "" }])}>+ {n}</button>
        ))}
        {list.length < 8 && (
          <button type="button" className="h-9 rounded-full border border-line px-3 text-[.86rem] font-semibold text-muted hover:border-muted hover:text-ink"
            onClick={() => onChange([...list, { network: "", url: "" }])}>+ Other</button>
        )}
      </div>
    </div>
  );
}

function Order({ order, onChange }: { order: SectionKey[]; onChange: (o: SectionKey[]) => void }) {
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= order.length) return;
    const a = [...order];
    [a[i], a[j]] = [a[j], a[i]];
    onChange(a);
  };
  return (
    <ol className="m-0 grid list-none gap-1.5 p-0">
      {order.map((k, i) => (
        <li key={k} className="flex min-h-12 items-center justify-between gap-2 rounded-xl border border-line bg-surface pr-2 pl-4">
          <span><span className="mr-3 font-mono text-[.8rem] text-muted">{i + 1}</span>{SECTION_LABELS[k]}</span>
          <span className="flex gap-1">
            <button type="button" className={iconBtn} disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${SECTION_LABELS[k]} up`}>↑</button>
            <button type="button" className={iconBtn} disabled={i === order.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${SECTION_LABELS[k]} down`}>↓</button>
          </span>
        </li>
      ))}
    </ol>
  );
}

const CheckIcon = ({ size = 13 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);

/** A picture for each step. */
function StepIcon({ id, size = 20 }: { id: StepId; size?: number }) {
  const d = {
    contact: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 8a7 7 0 0 1 14 0",
    experience: "M4 8h16v11H4zm5 0V5h6v3m-11 5h16",
    education: "m2 9 10-5 10 5-10 5zm4 2v5c3 2 9 2 12 0v-5m4-2v6",
    skills: "M14.5 5.5a4 4 0 0 0-5 5L4 16l4 4 5.5-5.5a4 4 0 0 0 5-5l-2.5 2.5-3-1-1-3z",
    projects: "m8 8-4 4 4 4m8-8 4 4-4 4m-2-12-4 16",
    summary: "M4 5h16v14H4zm4 4h8m-8 3h8m-8 3h5",
    extras: "M12 14a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm-3.5-1.3L7 21l5-3 5 3-1.5-8.3",
    finish: "M12 3v12m-4.5-4.5L12 15l4.5-4.5M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2",
  }[id];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

const UndoIcon = ({ redo }: { redo?: boolean }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
    style={redo ? { transform: "scaleX(-1)" } : undefined}>
    <path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
  </svg>
);
