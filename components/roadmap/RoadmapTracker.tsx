"use client";

/*
 * Layout: a sticky transit-style route rail of phases beside a one-phase-at-a-time
 * workspace; on phones the rail becomes a scrolling stop strip.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import Link from "next/link";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { useAuth } from "@/components/auth";
import { Check, Dots, Loop } from "@/components/icons";
import { useToast } from "@/components/toast";
import { buildRoadmap, cardTally, computeProgress, phaseMark, videoSlots, type Card, type Phase, type Progress, type RoadmapDef, type Row, type Tag, type Tally } from "@/lib/roadmap";
import { YouTubeMark } from "@/components/roadmap/ResourceLink";
import { ExplainButton, ExplainPanel } from "@/components/roadmap/TopicExplain";
import { VideoPlayer, type WatchRequest } from "@/components/roadmap/VideoPlayer";
import { habitSummary, type HabitDoc } from "@/lib/habits";
import { loadProgress, saveProgress } from "@/lib/progressRow";
import type { ResourceMap, TopicResource } from "@/lib/resources";
import { HABITS_KEY, UI_KEY, writeJSON } from "@/lib/storage";
import { syncLabel, useCloudDoc, type SyncStatus } from "@/lib/useCloudDoc";
import { emitLocalChange, useHash, useLocalItem } from "@/lib/useLocal";
import { confirmDialog } from "@/components/dialog";

type Doc = { done: string[]; updatedAt: number; completedAt: number | null };
type Filter = "all" | "todo" | "done";

const TAG_TEXT: Partial<Record<Tag, string>> = { opt: "Optional", adv: "Advanced" };
const PILL: Record<string, string> = { done: "Complete", current: "You’re here", started: "In progress", upcoming: "Not started", ongoing: "Ongoing" };
const pad = (n: number) => (n < 10 ? "0" + n : String(n));

function progressDoc(slug: string) {
  return {
    empty: (): Doc => ({ done: [], updatedAt: 0, completedAt: null }),
    normalize: (raw: unknown): Doc => {
      const r = (raw || {}) as Partial<Doc>;
      return { done: Array.isArray(r.done) ? r.done.filter((x) => typeof x === "string") : [], updatedAt: Number(r.updatedAt) || 0, completedAt: Number(r.completedAt) || null };
    },
    load: (sb: SupabaseClient, uid: string): Promise<Doc | null> => loadProgress(sb, uid, slug),
    save: (sb: SupabaseClient, uid: string, d: Doc) => saveProgress(sb, uid, slug, d),
  };
}

const NO_RESOURCES: ResourceMap = {};

/** `explain`: show the "What is this?" button on each topic (an AI provider is set up; see lib/explain.ts). */
export function RoadmapTracker({ def, resources = NO_RESOURCES, explain = false }: { def: RoadmapDef; resources?: ResourceMap; explain?: boolean }) {
  const rm = useMemo(() => buildRoadmap(def), [def]);
  const toast = useToast();
  const { user } = useAuth();
  const docOpts = useMemo(() => ({ localKey: def.localKey, ...progressDoc(def.slug) }), [def.localKey, def.slug]);
  const { doc, update, status, loads, hydrated } = useCloudDoc<Doc>(docOpts);
  const done = useMemo(() => new Set(doc.done), [doc.done]);

  const uiRaw = useLocalItem(UI_KEY);
  const countOpt = useMemo(() => { try { return !!(uiRaw && JSON.parse(uiRaw).countOpt); } catch { return false; } }, [uiRaw]);

  const p = useMemo(() => computeProgress(rm, done, countOpt), [rm, done, countOpt]);
  const last = rm.numbered[rm.numbered.length - 1];

  /* ---------- which phase is open ---------- */
  const [watch, setWatch] = useState<WatchRequest | null>(null); // the video popup
  const [filter, setFilter] = useState<Filter>("all");
  const [navId, setNavId] = useState<string | null>(null); // the phase the visitor picked
  const hash = useHash().replace(/^#/, "");
  const hashPhase = rm.byId[hash]?.ongoing ? rm.byId[hash] : rm.numbered[+(/^phase-(\d+)$/.exec(hash)?.[1] ?? 0) - 1];

  // a new link (#phase-3) wins over an earlier pick
  useEffect(() => {
    const onHash = () => setNavId(null);
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  // otherwise land on the phase you're on: re-checked each time progress loads, until you pick one yourself
  const [pin, setPin] = useState<{ loads: number; id: string } | null>(null);
  if (!navId && !hashPhase && pin?.loads !== loads) setPin({ loads, id: (p.current ?? last).id });

  const view = (navId && rm.byId[navId]) || hashPhase || (pin && rm.byId[pin.id]) || p.current || last;

  const titleRef = useRef<HTMLHeadingElement>(null);
  const select = useCallback((ph: Phase, focus = false) => {
    setNavId(ph.id);
    try { history.replaceState(null, "", "#" + (ph.ongoing ? ph.id : "phase-" + ph.num)); } catch {}
    window.scrollTo(0, 0);
    if (focus) requestAnimationFrame(() => titleRef.current?.focus({ preventScroll: true }));
  }, []);

  /* ---------- editing ---------- */
  const lastFull = useRef<Record<string, boolean> | null>(null);
  const edited = useRef(false);
  const lastEdit = useRef(0);
  const edit = useCallback((fn: (s: Set<string>) => void) => {
    edited.current = true;
    lastEdit.current = Date.now();
    update((d) => { const s = new Set(d.done); fn(s); return { ...d, done: Array.from(s) }; });
  }, [update]);

  // remember when the roadmap was completed (every phase complete: its required topics ticked, or marked complete by
  // the learner; optional topics are never needed) for the certificate; clear it if a phase is reopened
  const complete = useMemo(() => computeProgress(rm, done, false).complete, [rm, done]);
  useEffect(() => {
    if (!hydrated) return;
    if (complete && !doc.completedAt) {
      // just finished here: now; already complete before dates were kept: the last edit is the best guess
      const at = Date.now() - lastEdit.current < 10_000 ? Date.now() : doc.updatedAt || Date.now();
      update((d) => (d.completedAt ? d : { ...d, completedAt: at }));
    } else if (!complete && doc.completedAt) {
      update((d) => ({ ...d, completedAt: null }));
    }
  }, [complete, doc.completedAt, doc.updatedAt, hydrated, update]);
  const toggle = (key: string, on: boolean) => edit((s) => (on ? s.add(key) : s.delete(key)));

  // "Phase N complete" when a tick finishes a phase
  useEffect(() => {
    const prev = lastFull.current;
    lastFull.current = { ...p.full };
    if (!prev || !edited.current) return;
    edited.current = false;
    const finished = rm.numbered.filter((ph) => p.full[ph.id] && prev[ph.id] === false);
    if (!finished.length) return;
    const ph = finished[finished.length - 1], cur = p.current;
    if (cur) toast(`Phase ${ph.num} complete.`, cur === view ? undefined : { label: `Start Phase ${cur.num}`, run: () => select(cur, true) });
    else toast(`All ${rm.numbered.length} phases complete. Time to ship and apply.`);
  }, [p, rm, toast, view, select]);

  /** Finish a phase without ticking anything: topics the learner didn't tick stay unticked. Then open the next phase. */
  const completePhase = (ph: Phase) => {
    edit((s) => s.add(phaseMark(ph.id)));
    const nx = ph.num ? rm.numbered[ph.num] : undefined;
    if (nx) select(nx, true);
  };
  const reopenPhase = (ph: Phase) => edit((s) => s.delete(phaseMark(ph.id)));

  const setOpt = (v: boolean) => { writeJSON(UI_KEY, { countOpt: v }); emitLocalChange(); };
  const reset = () => { edit((s) => s.clear()); toast("Progress cleared"); select(rm.numbered[0], true); };

  /* ---------- views ---------- */
  const isNext = (key: string) => view === p.current && p.next && !p.next.pick && p.next.key === key;
  const nextCard = view === p.current && p.next ? p.next.cardId : null; // the card holding the next topic
  const onWatch = useCallback((topic: string, list: TopicResource[]) => setWatch({ topic, list }), []);
  const cardProps = { done, countOpt, filter, isNext, nextCard, resources, onWatch, onToggle: toggle, slug: def.slug, explain };

  const ph = view, t = p.tallies[ph.id], st = p.status(ph), cur = p.current;
  const rowsShown = ph.cards.flatMap((c) => c.rows);
  const prev = ph.num ? rm.numbered[ph.num - 2] : undefined, nx = ph.num ? rm.numbered[ph.num] : undefined;
  const settings = <SettingsMenu countOpt={countOpt} setCountOpt={setOpt} status={status} signedIn={!!user} onReset={reset} />;
  const main = (
    <>
      {/* kept short so the topics start high: title and one-line description, the phase's progress beside them */}
      <header className="ph-head mb-4 gap-1.5">
        <div className="ph-k">
          <span className="eyebrow">{ph.ongoing ? "Alongside every phase" : `Phase ${pad(ph.num!)} / ${rm.numbered.length}`}</span>
          <span className="pill" data-st={st}>{PILL[st]}</span>
        </div>
        <div className="grid gap-x-8 gap-y-2.5 md:grid-cols-[minmax(0,1fr)_220px] md:items-end">
          <div className="grid min-w-0 gap-1">
            <h1 ref={titleRef} tabIndex={-1} className="text-[clamp(1.5rem,2.8vw,2.1rem)]">{ph.title}</h1>
            <p className="desc text-[.95rem] leading-snug">{ph.description}</p>
          </div>
          <div className="ph-prog mt-0 max-w-none">
            <span className={"bar" + (st === "done" ? " is-done" : "")}><i style={{ width: (t.t ? (t.d / t.t) * 100 : 0) + "%" }} /></span>
            <span className="mono">{t.d} / {t.t} topics</span>
          </div>
        </div>
      </header>
      {cur && ph !== cur && (
        <div className="banner mb-5 gap-y-2.5 px-4 py-3 [&>.btn]:min-h-9 [&>.btn]:px-3.5 [&>.btn]:text-[.88rem] max-sm:[&>.btn]:min-h-10 max-sm:[&>.btn]:w-full">
          <p>{ph.ongoing ? "Keep these going while you work on " : p.full[ph.id] ? "Phase done. Your route continues at " : "You’re currently on "}<strong>Phase {cur.num}: {cur.title}</strong>.</p>
          <button type="button" className="btn" onClick={() => select(cur, true)}>Go to Phase {cur.num}</button>
        </div>
      )}
      <Toolbar filter={filter} setFilter={setFilter} rows={rowsShown} done={done} menu={settings} />
      <div className="cards">{ph.cards.map((c) => <CardView key={c.id} card={c} ph={ph} rows={c.rows} {...cardProps} />)}</div>
      <EmptyFilter rows={rowsShown} done={done} filter={filter} />
      {/* the end of the phase, as one block: finish it, and the phases either side. When the column is wide enough
          (a container query, so it follows the column, not the window) they sit side by side at the same height:
          finishing on the left, back / next stacked on the right. Narrower, they stack. */}
      {!ph.ongoing && (
        <div className="@container mt-6">
          <div className="grid gap-3 @2xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <PhaseFinish ph={ph} next={nx} tally={t} full={!!p.full[ph.id]} marked={!!p.marked[ph.id]}
              onComplete={() => completePhase(ph)} onReopen={() => reopenPhase(ph)} onNext={() => nx && select(nx, true)} />
            {(prev || nx) && (
              <nav className={"grid gap-3" + (prev && nx ? " sm:grid-cols-2 @2xl:grid-cols-1" : "")} aria-label="Phase navigation">
                {prev && <PhaseLink ph={prev} dir="prev" p={p} onGo={() => select(prev, true)} />}
                {nx && <PhaseLink ph={nx} dir="next" p={p} onGo={() => select(nx, true)} />}
              </nav>
            )}
          </div>
        </div>
      )}
    </>
  );

  const stopProps = { p, view, onGo: (ph: Phase) => select(ph) };

  const firstName = ((user?.user_metadata?.full_name as string) || "").split(" ")[0];

  return (
    <>
      <TrackerHead def={def} firstName={firstName} />

      <nav className="strip" aria-label="Phases">
        <StripScroller viewId={view.id}>
          {rm.numbered.map((ph) => <Stop key={ph.id} ph={ph} mode="strip" {...stopProps} />)}
          {rm.ongoing.length > 0 && <span className="strip-sep" aria-hidden="true" />}
          {rm.ongoing.map((ph) => <Stop key={ph.id} ph={ph} mode="strip" {...stopProps} />)}
        </StripScroller>
      </nav>

      <div className="wrap shell">
        <aside className="rail" aria-label="Your route">
          <nav className="route" aria-labelledby="routeH">
            <div className="route-h">
              <div className="eyebrow" id="routeH">Your route · {rm.numbered.length} phases</div>
              <div className="route-sum"><b>{p.phasesDone}</b> of {rm.numbered.length} phases complete</div>
              {/* one segment per phase: green done, orange where you are, blue started */}
              <div className="segs" aria-hidden="true">{rm.numbered.map((ph) => <i key={ph.id} data-st={p.status(ph)} />)}</div>
            </div>
            <ol>{rm.numbered.map((ph) => <Stop key={ph.id} ph={ph} mode="rail" {...stopProps} />)}</ol>
          </nav>
          {rm.ongoing.length > 0 && (
            <nav className="route" aria-labelledby="ongH">
              <div className="eyebrow" id="ongH">Alongside every phase</div>
              <ul>{rm.ongoing.map((ph) => <Stop key={ph.id} ph={ph} mode="rail" {...stopProps} />)}</ul>
            </nav>
          )}
        </aside>

        <div className="content">
          <main>{main}</main>
          <ProgressCard p={p} numbered={rm.numbered} />
        </div>
      </div>
      <VideoPlayer watch={watch} onClose={() => setWatch(null)} />
    </>
  );
}

/* ---------- pieces ---------- */

function matches(r: Row, done: Set<string>, f: Filter) {
  return f === "all" || (f === "done") === done.has(r.key);
}

/** All / To do / Done for the phase's topics, with the roadmap settings (the "⋯" menu) on the right. */
function Toolbar({ filter, setFilter, rows, done, menu }: { filter: Filter; setFilter: (f: Filter) => void; rows: Row[]; done: Set<string>; menu: React.ReactNode }) {
  const d = rows.filter((r) => done.has(r.key)).length;
  const cnt = { all: rows.length, todo: rows.length - d, done: d };
  const opts: [Filter, string][] = [["all", "All"], ["todo", "To do"], ["done", "Done"]];
  return (
    <div className="toolbar flex-nowrap justify-between">
      <div className="filters max-sm:min-w-0 max-sm:flex-1" role="radiogroup" aria-label="Show topics">
        {opts.map(([v, l]) => (
          <label key={v} className="max-sm:flex-1 max-sm:justify-center">
            <input type="radio" name="f" value={v} checked={filter === v} onChange={() => setFilter(v)} />
            {l} <span className="fc">{cnt[v]}</span>
          </label>
        ))}
      </div>
      {menu}
    </div>
  );
}

function EmptyFilter({ rows, done, filter }: { rows: Row[]; done: Set<string>; filter: Filter }) {
  if (!rows.length || rows.some((r) => matches(r, done, filter))) return null;
  return <div className="empty">{filter === "done" ? "Nothing ticked off here yet." : "Everything here is done. Nice work."}</div>;
}

// Topics are only ever ticked one at a time, by the learner. (A card-level "Mark all done" used to tick every topic in
// the card, including ones the learner never chose; finishing a phase early is "Mark phase complete" instead.)
type CardProps = {
  card: Card; ph: Phase; rows: Row[];
  done: Set<string>; countOpt: boolean; filter: Filter;
  isNext: (key: string) => boolean | null | undefined; nextCard: string | null;
  resources: ResourceMap;
  onWatch: (topic: string, list: TopicResource[]) => void;
  onToggle: (key: string, on: boolean) => void;
  slug: string; explain: boolean;
};

function CardView({ card, ph, rows, done, countOpt, filter, isNext, nextCard, resources, onWatch, onToggle, slug, explain }: CardProps) {
  const visible = rows.filter((r) => matches(r, done, filter));
  if (!visible.length) return null;
  const pick = card.mode === "pick";
  const t = cardTally(card, ph, done, countOpt);
  const complete = t.t > 0 && t.d === t.t;
  // videos for the whole card sit on its heading; otherwise ("Key concepts", "Pick one") on each topic
  const slot = videoSlots(card)[0];
  const whole = slot?.whole ? slot : null;
  const cardRes = whole ? resources[whole.key] : undefined;
  const next = nextCard === card.id;
  return (
    // the card with the next topic in it: orange border, a light orange tint (no glow) and an "Up next" label
    <article data-card={card.id}
      className={"card" + (complete ? " complete" : "") + (next ? " is-next bg-[color-mix(in_srgb,var(--highlight)_6%,var(--surface))] shadow-none" : "")}>
      {next && <span className="pill mb-2 inline-block" data-st="current">Up next</span>}
      <div className="card-h">
        <h3>{card.title}</h3>
        {pick ? <span className="tag pick">Pick one</span> : <TagChip tag={card.tag} />}
        <span className="cc mono">{pick ? (t.d ? "Chosen" : "Choose 1") : `${t.d}/${t.t}`}</span>
        {whole && cardRes?.length ? <WatchButton topic={card.title} list={cardRes} onWatch={onWatch} /> : null}
      </div>
      <div className="cbar"><i style={{ width: (t.t ? (t.d / t.t) * 100 : 0) + "%" }} /></div>
      {/* a list: hairlines between topics */}
      <div className="rows [&>.row-w+.row-w]:border-t [&>.row-w+.row-w]:border-line/60">
        {visible.map((r) => {
          const res = whole ? undefined : resources[r.key];
          const label = (
            <label className={"row max-sm:min-h-12" + (pick ? " pickrow" : "") + (isNext(r.key) ? " is-next" : "")} data-k={r.key}>
              <input type="checkbox" checked={done.has(r.key)} onChange={(e) => onToggle(r.key, e.target.checked)} />
              <span className="cb"><Check /></span>
              {/* the card says "Up next", so the next topic is only tinted, without its own label */}
              <span className="rl after:hidden">{r.name}</span>
              <TagChip tag={r.tag} />
            </label>
          );
          return <TopicRow key={r.key} row={r} label={label} res={res} onWatch={onWatch} slug={slug} explain={explain} />;
        })}
      </div>
    </article>
  );
}

/** One topic: its checkbox, its video (if any) and "What is this?", which opens a short explanation underneath. */
function TopicRow({ row, label, res, onWatch, slug, explain }: {
  row: Row; label: React.ReactNode; res?: TopicResource[]; onWatch: (topic: string, list: TopicResource[]) => void; slug: string; explain: boolean;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="row-w">
      {label}
      {res?.length ? <WatchButton topic={row.name} list={res} onWatch={onWatch} /> : null}
      {explain && <ExplainButton topic={row.name} open={open} controls={id} onToggle={() => setOpen(!open)} />}
      {open && <ExplainPanel id={id} slug={slug} topicKey={row.key} topic={row.name} />}
    </div>
  );
}

/** Opens the recommended video(s) for a card or topic in the in-page player. */
function WatchButton({ topic, list, onWatch }: { topic: string; list: TopicResource[]; onWatch: (topic: string, list: TopicResource[]) => void }) {
  return (
    <button type="button" className="vid-b" onClick={() => onWatch(topic, list)}
      aria-label={`Watch ${list.length === 1 ? "the recommended video" : `${list.length} recommended videos`} for ${topic}`}>
      <YouTubeMark size={14} />Watch{list.length > 1 && <span className="mono">· {list.length}</span>}
    </button>
  );
}

function TagChip({ tag }: { tag: Tag }) {
  return TAG_TEXT[tag] ? <span className={"tag " + tag}>{TAG_TEXT[tag]}</span> : null;
}

/** The end of a phase: mark it complete and move on (only ticked topics count as done), or see that it's done. */
function PhaseFinish({ ph, next, tally, full, marked, onComplete, onReopen, onNext }: {
  ph: Phase; next?: Phase; tally: Tally; full: boolean; marked: boolean;
  onComplete: () => void; onReopen: () => void; onNext: () => void;
}) {
  const left = tally.t - tally.d;
  if (full) {
    return (
      <section className="finish is-done mt-0 @2xl:grid-cols-[auto_minmax(0,1fr)] @2xl:content-center @2xl:[&>.finish-a]:col-span-full" aria-label={`Phase ${ph.num} complete`}>
        <span className="finish-ic" aria-hidden="true"><Check size={18} /></span>
        <div className="finish-t">
          <b>Phase {ph.num} complete</b>
          <p>
            {left > 0
              ? `You marked it complete with ${tally.d} of ${tally.t} topics ticked. The other ${left} stay unticked, so you can come back to them any time.`
              : `All ${tally.t} topics ticked.`}
            {!next && " That was the last phase: the roadmap is complete."}
          </p>
        </div>
        <div className="finish-a max-sm:[&>.btn]:flex-1">
          {marked && left > 0 && <button type="button" className="btn ghost" onClick={onReopen}>Reopen phase</button>}
          {next && <button type="button" className="btn primary" onClick={onNext}>Go to Phase {next.num} →</button>}
        </div>
      </section>
    );
  }
  return (
    <section className="finish mt-0 @2xl:grid-cols-1 @2xl:content-center" aria-label={`Finish Phase ${ph.num}`}>
      <div className="finish-t">
        <b>Done with this phase?</b>
        <p>
          Mark it complete {next ? <>to move on to <strong>Phase {next.num}: {next.title}</strong></> : "to finish the roadmap"}.
          {" "}Only the {tally.d} topic{tally.d === 1 ? "" : "s"} you ticked count as done; the other {left} stay unticked.
        </p>
      </div>
      <div className="finish-a max-sm:[&>.btn]:flex-1">
        <button type="button" className="btn primary" onClick={onComplete}><Check size={16} />Mark Phase {ph.num} complete</button>
      </div>
    </section>
  );
}

/** The previous or next phase under the topics: which way, its name and how far along it is, and an arrow. */
function PhaseLink({ ph, dir, p, onGo }: { ph: Phase; dir: "prev" | "next"; p: Progress; onGo: () => void }) {
  const t = p.tallies[ph.id], st = p.status(ph), next = dir === "next";
  const meta = st === "done" ? "Complete" : t.d ? `${t.d} of ${t.t} topics done` : `${t.t} topics`;
  const arrow = (
    <span aria-hidden="true"
      className={"grid size-10 flex-none place-items-center rounded-full border transition-colors " +
        (next ? "border-route/40 bg-route-soft text-route group-hover:border-route group-hover:bg-route group-hover:text-route-ink group-focus-visible:bg-route group-focus-visible:text-route-ink"
          : "border-line bg-bg text-muted group-hover:border-muted group-hover:text-ink")}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={"transition-transform " + (next ? "group-hover:translate-x-0.5" : "group-hover:-translate-x-0.5")}>
        <path d={next ? "M5 12h14M13 6l6 6-6 6" : "M19 12H5M11 6l-6 6 6 6"} />
      </svg>
    </span>
  );
  return (
    <button type="button" onClick={onGo}
      className="group flex min-w-0 items-center gap-3.5 rounded-2xl border border-line bg-surface p-3.5 text-left transition-colors hover:border-muted sm:p-4">
      {!next && arrow}
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="eyebrow">{next ? "Next" : "Back"} · Phase {ph.num}</span>
        <span className="line-clamp-2 font-display text-[1.05rem] leading-snug font-semibold">{ph.title}</span>
        <span className={"font-mono text-[.72rem] " + (st === "done" ? "text-done" : "text-muted")}>{meta}</span>
      </span>
      {next && arrow}
    </button>
  );
}

/** One phase on the route: a numbered marker (a tick when done), its name, and how far along it is. */
function Stop({ ph, mode, p, view, onGo }: { ph: Phase; mode: "rail" | "strip"; p: Progress; view: Phase | null; onGo: (ph: Phase) => void }) {
  const st = p.status(ph), t = p.tallies[ph.id], sel = ph === view;
  const pct = t.t ? Math.round((t.d / t.t) * 100) : 0;
  const partly = !!p.marked[ph.id] && t.d < t.t;
  const mk = (
    <span className="mk" aria-hidden="true">
      {ph.ongoing ? <Loop /> : <><span className="n">{ph.num}</span><Check size={14} className="ck" /></>}
    </span>
  );
  const meta = st === "done" ? (partly ? `Complete · ${t.d}/${t.t} ticked` : "Complete")
    : st === "current" ? <><em>You’re here</em> · {t.d}/{t.t}</>
    : st === "started" ? `In progress · ${t.d}/${t.t}`
    : st === "ongoing" ? `${t.d}/${t.t} · ongoing`
    : `${t.t} topics`;
  const label = `${ph.ongoing ? "" : `Phase ${ph.num}, `}${ph.title}, ${st === "done" ? "complete, " : ""}${t.d} of ${t.t} topics done${st === "current" ? ", you’re here" : ""}`;
  const btn = (
    <button type="button" className="stop" data-st={st} aria-current={sel ? "page" : undefined} aria-label={label} onClick={() => onGo(ph)}>
      {mk}
      {mode === "strip" ? <span className="st-n">{ph.short}</span> : (
        <span className="st-t">
          <span className="st-n">{ph.title}</span>
          <span className="st-c">{meta}</span>
          {(st === "current" || st === "started") && <span className="st-bar" aria-hidden="true"><i style={{ width: pct + "%" }} /></span>}
        </span>
      )}
    </button>
  );
  return mode === "strip" ? btn : <li data-st={st}>{btn}</li>;
}

/** Keeps the selected stop centred in the phone strip. */
function StripScroller({ viewId, children }: { viewId: string | null; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const center = () => {
      const s = ref.current, b = s?.querySelector<HTMLElement>('[aria-current="page"]');
      if (s && b && s.clientWidth) s.scrollLeft = b.offsetLeft - (s.clientWidth - b.offsetWidth) / 2;
    };
    center();
    window.addEventListener("resize", center);
    return () => window.removeEventListener("resize", center);
  }, [viewId]);
  return <div className="strip-in" ref={ref}>{children}</div>;
}

const RC = 2 * Math.PI * 27;

/** Today's habit count from the habit tracker (this device's synced copy), for the shortcut chip. */
function useTodayHabits() {
  const raw = useLocalItem(HABITS_KEY);
  return useMemo(() => {
    try {
      const d = raw ? (JSON.parse(raw) as HabitDoc) : null;
      if (!d || !Array.isArray(d.habits) || !d.habits.length) return null;
      return habitSummary({ habits: d.habits, checks: d.checks || {} }, new Date());
    } catch {
      return null;
    }
  }, [raw]);
}

/** Top of the tracker, kept short so the phase comes first: where you are, the greeting and a shortcut to today's habits. */
function TrackerHead({ def, firstName }: { def: RoadmapDef; firstName: string }) {
  return (
    <div className="wrap pt-4 pb-1 sm:pt-6">
      <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-[.84rem] text-muted sm:text-[.88rem]">
        <Link href="/roadmaps" className="hover:text-ink">Roadmaps</Link>
        <span aria-hidden="true">›</span>
        <Link href={`/roadmaps/${def.slug}`} className="truncate hover:text-ink">{def.title}</Link>
      </nav>
      <div className="mt-1.5 flex items-center justify-between gap-3">
        <p className="m-0 min-w-0 font-display text-[clamp(1.35rem,2.4vw,1.8rem)] leading-tight font-bold tracking-[-.03em]">
          {firstName ? <>Welcome back, <span className="text-highlight">{firstName}</span></> : <>{def.title} <span className="text-highlight">roadmap</span></>}
        </p>
        <HabitsLink />
      </div>
    </div>
  );
}

/** Under the phase: a ring and a segment per phase for the whole roadmap, and the counts (topics, phases, career habits). */
function ProgressCard({ p, numbered }: { p: Progress; numbered: Phase[] }) {
  const pct = Math.floor((p.total ? p.done / p.total : 0) * 100);
  const cur = p.current;
  const phases = numbered.length;
  const hasHabits = p.habitsTotal > 0; // only roadmaps with "alongside every phase" tracks
  return (
    <section aria-label="Your progress" className="mt-6 grid gap-4 rounded-[22px] border border-line bg-surface p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-6">
      <div className="flex min-w-0 items-center gap-4">
        <div className="pring size-18 flex-none sm:size-20" role="img" aria-label={`${pct}% of the roadmap done`}>
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <circle className="trk" cx="32" cy="32" r="27" fill="none" strokeWidth="6" />
            <circle className="val" cx="32" cy="32" r="27" fill="none" strokeWidth="6" strokeLinecap="round" strokeDasharray={RC.toFixed(2)} strokeDashoffset={(RC * (1 - pct / 100)).toFixed(2)} />
          </svg>
          <b className="font-display text-[1.05rem] font-bold sm:text-[1.15rem]" aria-hidden="true">{pct}%</b>
        </div>
        <div className="grid min-w-0 flex-1 gap-1">
          <h2 className="eyebrow m-0">Overall progress</h2>
          <b className="font-display text-[1.25rem] leading-tight font-bold tracking-[-.01em] sm:text-[1.4rem]">
            {cur ? (pct ? `${pct}% complete` : "Just getting started") : "Roadmap complete"}
          </b>
          {/* the route at a glance, one segment per phase: green done, orange where you are, blue started */}
          <span className="segs mt-1.5 lg:max-w-110" aria-hidden="true">{numbered.map((ph) => <i key={ph.id} data-st={p.status(ph)} />)}</span>
          <span className="text-[.8rem] text-muted">
            {cur ? <>You’re on <b className="font-semibold text-ink">Phase {cur.num}</b> of {phases}</> : "Time to ship and apply."}
          </span>
        </div>
      </div>
      <dl className={"m-0 grid divide-x divide-line border-t border-line pt-3.5 lg:border-t-0 lg:border-l lg:pt-0 " + (hasHabits ? "grid-cols-3" : "grid-cols-2")}>
        <Stat n={p.done} of={p.total} l="Topics done" />
        <Stat n={p.phasesDone} of={phases} l="Phases complete" />
        {hasHabits && <Stat n={p.habitsDone} of={p.habitsTotal} l="Career habits" />}
      </dl>
    </section>
  );
}

function Stat({ n, of, l }: { n: number; of: number; l: string }) {
  return (
    <div className="grid content-center justify-items-center gap-1.5 px-2 text-center lg:min-w-[132px] lg:justify-items-start lg:px-6 lg:text-left">
      <dt className="order-2 text-[.74rem] leading-tight text-muted sm:text-[.82rem]">{l}</dt>
      <dd className="order-1 m-0 font-display text-[1.3rem] leading-none font-bold tracking-[-.02em] tabular-nums sm:text-[1.55rem]">
        {n}<span className="text-[.8rem] font-semibold text-muted sm:text-[.95rem]"> / {of}</span>
      </dd>
    </div>
  );
}

/** Shortcut to the habit tracker with today's count: a small pill on phones, a card with a bar on bigger screens. */
function HabitsLink() {
  const habits = useTodayHabits();
  return (
    <Link href="/habits/track"
      className="group flex flex-none items-center gap-2 rounded-full border border-line bg-surface py-1.5 pr-3.5 pl-1.5 transition-colors hover:border-muted sm:min-w-[220px] sm:gap-3 sm:rounded-2xl sm:px-3.5 sm:py-2">
      <span className="grid size-8 place-items-center rounded-full bg-done-soft text-done sm:size-9 sm:rounded-xl">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M8.5 3v4M15.5 3v4M9 15l2 2 4-4" /></svg>
      </span>
      <span className="grid flex-1 gap-1">
        <span className="flex items-baseline justify-between gap-2 text-[.86rem] font-semibold sm:gap-3 sm:text-[.9rem]">
          <span><span className="max-sm:hidden">Today’s habits</span><span className="sm:hidden">Habits</span></span>
          {habits && <span className="font-mono text-[.78rem] font-medium text-muted">{habits.today}/{habits.total}</span>}
        </span>
        {habits
          ? <span className="block h-1.5 overflow-hidden rounded-full bg-sunk max-sm:hidden"><i className="block h-full rounded-full bg-done" style={{ width: (habits.total ? (habits.today / habits.total) * 100 : 0) + "%" }} /></span>
          : <span className="text-[.82rem] text-muted max-sm:hidden">Open the habit tracker</span>}
      </span>
      <span aria-hidden="true" className="text-muted transition-transform group-hover:translate-x-0.5 max-sm:hidden">→</span>
    </Link>
  );
}


function SettingsMenu({ countOpt, setCountOpt, status, signedIn, onReset }: { countOpt: boolean; setCountOpt: (v: boolean) => void; status: SyncStatus; signedIn: boolean; onReset: () => void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const click = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("click", click);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("click", click); document.removeEventListener("keydown", key); };
  }, [open]);

  return (
    <div className="menu-w" ref={box}>
      <button type="button" className="ibtn !size-11" aria-expanded={open} aria-label="Roadmap settings" onClick={() => setOpen(!open)}><Dots /></button>
      {open && (
        // phones: opens upwards, so it stays on screen and clear of the floating AI button
        <div className="menu max-sm:top-auto max-sm:bottom-[calc(100%+10px)]">
          <h2>How it works</h2>
          <div className="legend">
            <div><span className="tag opt">Optional</span> Nice to have, not counted by default</div>
            <div><span className="tag adv">Advanced</span> Deeper topics, counted</div>
            <div><span className="tag pick">Pick one</span> Any one choice completes it</div>
          </div>
          <label className="toggle">Count optional topics<input type="checkbox" checked={countOpt} onChange={(e) => setCountOpt(e.target.checked)} /></label>
          <p className="sync-m">{signedIn && status === "saved" ? "Progress is saved to your account and follows you across devices." : syncLabel(status) + "."}</p>
          <button type="button" className="danger" onClick={async () => {
            setOpen(false);
            if (await confirmDialog({ title: "Reset your progress?", text: "This erases every tick on this roadmap. It can’t be undone.", confirm: "Reset progress", icon: "reset" })) onReset();
          }}>
            Reset progress
          </button>
        </div>
      )}
    </div>
  );
}
