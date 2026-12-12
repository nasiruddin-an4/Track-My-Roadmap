/*
 * Small building blocks shared by the admin pages, so every page has the same heading, figures and bars.
 * Labels are plain sentence case (no monospace capitals); numbers use tabular figures so columns line up.
 */

/** Page title with an optional line under it and optional actions on the right. */
export function PageHead({ title, children, aside }: { title: React.ReactNode; children?: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div className="grid min-w-0 gap-1.5">
        <h1 className="m-0 font-display text-[clamp(1.75rem,3.2vw,2.4rem)] leading-[1.05] font-bold tracking-[-.03em]">{title}</h1>
        {children && <p className="m-0 max-w-[68ch] text-[.95rem] text-muted">{children}</p>}
      </div>
      {aside}
    </header>
  );
}

type Tone = "route" | "done" | "warm" | "highlight" | "muted";
const TONE_TEXT: Record<Tone, string> = { route: "text-route", done: "text-done", warm: "text-warm", highlight: "text-highlight", muted: "text-muted" };
const TONE_BG: Record<Tone, string> = { route: "bg-route", done: "bg-done", warm: "bg-warm", highlight: "bg-highlight", muted: "bg-muted/55" };

/** One key figure. `lead` makes it the figure that matters most on the page: larger, and tinted. */
export function Stat({ label, value, of, note, tone = "route", lead, icon }: {
  label: string; value: number; of?: number; note?: React.ReactNode; tone?: Tone; lead?: boolean; icon?: React.ReactNode;
}) {
  return (
    <div className={"grid content-start gap-2 rounded-2xl border p-4 sm:p-5 " + (lead ? "border-route/40 bg-route-soft" : "border-line bg-surface")}>
      <dt className="flex items-center gap-2 text-[.85rem] font-medium text-muted">
        {icon && <span aria-hidden="true" className={"grid size-7 place-items-center rounded-lg bg-bg/60 " + TONE_TEXT[tone]}>{icon}</span>}
        {label}
      </dt>
      <dd className="m-0 grid gap-1">
        <span className={"font-display leading-none font-bold tracking-[-.02em] tabular-nums " + (lead ? "text-[2.5rem]" : "text-[2.1rem]")}>
          {value.toLocaleString("en-US")}
          {of !== undefined && <span className="text-[1.05rem] font-semibold text-muted"> / {of.toLocaleString("en-US")}</span>}
        </span>
        {note && <span className="text-[.82rem] text-muted">{note}</span>}
      </dd>
    </div>
  );
}

/** A thin progress bar. Full bars turn green; `tone` colours the unfinished ones. */
export function Meter({ pct, tone = "warm", className = "" }: { pct: number; tone?: Tone; className?: string }) {
  const p = Math.max(0, Math.min(100, pct));
  return (
    <span className={"block h-1.5 overflow-hidden rounded-full bg-sunk " + className} aria-hidden="true">
      <i className={"block h-full rounded-full " + (p >= 100 ? "bg-done" : TONE_BG[tone])} style={{ width: p + "%" }} />
    </span>
  );
}

/** A panel with a heading row: optional icon before the title, and `meta` (a note, link or control) on the right. */
export function Panel({ id, title, meta, sub, icon, children, className = "", line = true }: {
  id: string; title: string; meta?: React.ReactNode; sub?: React.ReactNode; icon?: React.ReactNode;
  children: React.ReactNode; className?: string; line?: boolean;
}) {
  return (
    <section aria-labelledby={id} className={"overflow-hidden rounded-2xl border border-line bg-surface " + className}>
      <div className={"flex flex-wrap items-center justify-between gap-x-3 gap-y-2 px-4 py-3.5 sm:px-5 " + (line ? "border-b border-line" : "pb-0")}>
        <div className="flex min-w-0 items-center gap-3">
          {icon && <span aria-hidden="true" className="grid size-9 flex-none place-items-center rounded-xl bg-route-soft text-route">{icon}</span>}
          <div className="grid min-w-0 gap-0.5">
            <h2 id={id} className="m-0 text-[1.08rem] font-bold">{title}</h2>
            {sub && <p className="m-0 text-[.84rem] text-muted">{sub}</p>}
          </div>
        </div>
        {meta && <div className="text-[.84rem] text-muted tabular-nums">{meta}</div>}
      </div>
      {children}
    </section>
  );
}

/** A small outlined link for a panel's heading row, e.g. "View all →". */
export const pillLink = "inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-3 text-[.82rem] font-semibold text-ink hover:border-muted";

/** Table header cell / column label. */
export const colLabel = "text-left text-[.8rem] font-medium text-muted";

export const pct = (n: number, d: number) => (d ? Math.round((n / d) * 100) : 0);

/* Icons for the figures (24px grid, stroked like the rest of the admin icons). */
const I = ({ children }: { children: React.ReactNode }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{children}</svg>
);
export const IconUsers = () => <I><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14a6.5 6.5 0 0 1 3.5 6" /></I>;
export const IconPulse = () => <I><path d="M3 12h4l3-7 4 14 3-7h4" /></I>;
export const IconCheck = () => <I><circle cx="12" cy="12" r="9" /><path d="m8 12.5 2.8 2.7L16.5 9.5" /></I>;
export const IconAward = () => <I><circle cx="12" cy="9" r="6" /><path d="m8.5 14-1.5 7 5-3 5 3-1.5-7" /></I>;
export const IconPlay = () => <I><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m10 9.5 5 2.5-5 2.5v-5Z" /></I>;
export const IconMap = () => <I><path d="M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5L9 4ZM9 4v13.5M15 6.5V20" /></I>;
export const IconBars = () => <I><path d="M5 20V11M12 20V5M19 20v-7" /></I>;
export const IconCalendar = () => <I><rect x="3.5" y="5" width="17" height="15" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></I>;
export const IconFlag = () => <I><path d="M5 21V4M5 4h11l-2 4 2 4H5" /></I>;

/** Shown when the learner data can't be read (no secret key yet, or Supabase didn't answer). */
export function InsightsUnavailable({ reason, message }: { reason: string; message?: string }) {
  return (
    <div className="grid max-w-[640px] gap-2 rounded-2xl border border-line bg-surface p-6">
      <h1 className="m-0 text-[1.2rem] font-bold">This page isn&rsquo;t available yet</h1>
      <p className="m-0 text-muted">
        {reason === "no-secret-key"
          ? "Add SUPABASE_SECRET_KEY (see the Overview page for the steps), then reload."
          : message || "Supabase didn’t answer. Try again in a moment."}
      </p>
    </div>
  );
}

export const initialsOf = (name: string) => name.split(/\s+/).filter(Boolean).map((w) => w[0]).join("").slice(0, 2).toUpperCase() || "?";
