"use client";

import { createContext, useContext, useEffect, useId, useRef, useState, type FocusEvent, type MouseEvent } from "react";

/* Form pieces for the CV editor, in the app's dark theme. */

export const btnOrange = "inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-highlight px-4 text-[.92rem] font-semibold whitespace-nowrap text-white transition hover:brightness-110 disabled:opacity-50";
/** The one heading at the top of /cv and /cv/new. */
export const pageTitle = "m-0 font-display text-[clamp(1.45rem,2.6vw,1.9rem)] leading-tight font-bold tracking-[-.02em]";
/** Page previews in a grid: CV templates, and your CVs. Five a row on a laptop. */
export const pageGrid = "grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-7 md:grid-cols-4 lg:grid-cols-5";
export const inputCls ="h-11 w-full min-w-0 rounded-xl border border-line bg-bg px-3 text-[.95rem] text-ink placeholder:text-muted/70 focus:border-route focus:outline-none";
export const iconBtn = "grid size-9 shrink-0 place-items-center rounded-lg text-muted transition hover:bg-sunk hover:text-ink disabled:opacity-25 disabled:hover:bg-transparent";

/**
 * Example text in a new CV (lib/cv/examples.ts): the editor provides the check. A field still holding example
 * text is greyed out, and clicking into it selects the whole of it, so typing replaces it.
 */
export const ExampleText = createContext<((value: string | string[] | undefined) => boolean) | null>(null);

type Field = HTMLInputElement | HTMLTextAreaElement;
function useExample(value: string | undefined) {
  const check = useContext(ExampleText);
  const fresh = useRef(false);
  const on = !!check?.(value);
  return {
    cls: on ? " text-muted" : "",
    props: on ? {
      onFocus: (e: FocusEvent<Field>) => { e.currentTarget.select(); fresh.current = true; },
      // the click that focused the field would otherwise drop the selection again
      onMouseUp: (e: MouseEvent<Field>) => { if (fresh.current) { e.preventDefault(); fresh.current = false; } },
    } : {},
  };
}

export function Field({ label, hint, error, required, children, className = "" }: {
  label: string; hint?: string; error?: string; required?: boolean; children: (id: string) => React.ReactNode; className?: string;
}) {
  const id = useId();
  return (
    <div className={"grid content-start gap-1.5 " + className}>
      <label htmlFor={id} className="text-[.85rem] font-semibold">
        {label}{required && <span className="ml-0.5 text-highlight" aria-hidden="true">*</span>}
      </label>
      {children(id)}
      {error ? <span className="text-[.8rem] text-danger" role="alert">{error}</span> : hint ? <span className="text-[.8rem] text-muted">{hint}</span> : null}
    </div>
  );
}

/** Small pictures inside fields, at the start (e.g. an envelope in Email). */
const ICONS = {
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 8a7 7 0 0 1 14 0",
  briefcase: "M4 8h16v11H4zm5 0V5h6v3m-11 5h16",
  mail: "M3.5 5.5h17v13h-17zm0 1 8.5 6 8.5-6",
  phone: "M8 2.5h8A1.5 1.5 0 0 1 17.5 4v16a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 20V4A1.5 1.5 0 0 1 8 2.5zm3 15.5h2",
  pin: "M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  flag: "M5 21V4m0 0h12l-2.5 4.5L17 13H5",
  link: "M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1",
  building: "M4 21V5.5L12 3v18m0-11h8v11M8 8v.01M8 12v.01M8 16v.01M16 14v.01M16 17.5v.01M2.5 21h19",
  cap: "m2 9 10-5 10 5-10 5zm4 2v5c3 2 9 2 12 0v-5m4-2v6",
  book: "M4 19.5V5a2 2 0 0 1 2-2h14v15H6a2 2 0 0 0-2 2 2 2 0 0 0 2 2h14",
  star: "m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z",
  award: "M12 14a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm-3.5-1.3L7 21l5-3 5 3-1.5-8.3",
  tag: "M3 12V3.5h8.5L21 13l-8 8zm4.5-4.5v.01",
  code: "m8 8-4 4 4 4m8-8 4 4-4 4m-2-12-4 16",
  globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm-9-9h18M12 3c2.4 2.5 3.5 5.5 3.5 9s-1.1 6.5-3.5 9c-2.4-2.5-3.5-5.5-3.5-9s1.1-6.5 3.5-9z",
  level: "M5 20v-5m7 5V10m7 10V4",
} as const;
export type IconName = keyof typeof ICONS;

export function FieldIcon({ name, size = 17 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

export function TextField({ label, value, onChange, placeholder, type = "text", hint, error, className, autoComplete, maxLength = 200, icon, required }: {
  label: string; value?: string; onChange: (v: string) => void; placeholder?: string; type?: string; hint?: string; error?: string;
  className?: string; autoComplete?: string; maxLength?: number; icon?: IconName; required?: boolean;
}) {
  const ex = useExample(value);
  return (
    <Field label={label} hint={hint} error={error} required={required} className={className}>
      {(id) => (
        <div className="relative">
          {icon && <span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-muted"><FieldIcon name={icon} /></span>}
          <input id={id} type={type} className={inputCls + (icon ? " pl-10" : "") + (error ? " border-danger" : "") + ex.cls} value={value ?? ""} placeholder={placeholder}
            autoComplete={autoComplete ?? "off"} maxLength={maxLength} aria-invalid={!!error} aria-required={required || undefined}
            onChange={(e) => onChange(e.target.value)} {...ex.props} />
        </div>
      )}
    </Field>
  );
}

export function TextArea({ label, value, onChange, placeholder, hint, rows = 4, maxLength = 1500, className }: {
  label: string; value?: string; onChange: (v: string) => void; placeholder?: string; hint?: string; rows?: number; maxLength?: number; className?: string;
}) {
  const ex = useExample(value);
  return (
    <Field label={label} hint={hint} className={className}>
      {(id) => <textarea id={id} rows={rows} maxLength={maxLength} className={inputCls + " h-auto py-2.5 leading-relaxed" + ex.cls} value={value ?? ""}
        placeholder={placeholder} onChange={(e) => onChange(e.target.value)} {...ex.props} />}
    </Field>
  );
}

/** Bullet points, one per line. Stored as a list; blank lines are dropped from the CV itself. */
export function BulletsField({ label, value, onChange, placeholder }: { label: string; value?: string[]; onChange: (v: string[]) => void; placeholder?: string }) {
  return (
    <TextArea label={label} rows={4} maxLength={15 * 400} value={(value ?? []).join("\n")} placeholder={placeholder}
      hint="One point per line. Start with a verb, and add a number where you can (e.g. “Cut load time by 40%”)."
      onChange={(v) => onChange(v.split("\n").slice(0, 15).map((l) => l.slice(0, 400)))} />
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/**
 * A month and year ("YYYY-MM", or "YYYY" with no month), picked from a small calendar: the year with arrows either
 * side, then the twelve months. `placeholder` shows while it's empty (e.g. "Present" for a job you still have).
 */
export function MonthField({ label, value, onChange, disabled, placeholder = "Choose a month" }: {
  label: string; value?: string; onChange: (v: string) => void; disabled?: boolean; placeholder?: string;
}) {
  const [y, m] = (value ?? "").split("-");
  const now = new Date();
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(now.getFullYear());
  const box = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const shown = y ? (m ? `${MONTHS[Number(m) - 1] ?? m} ${y}` : y) : "";

  useEffect(() => {
    if (!open) return;
    const close = (e: globalThis.MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent) { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } return; }
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
  }, [open]);

  const pick = (v: string) => { onChange(v); setOpen(false); btn.current?.focus(); };
  const max = now.getFullYear() + 6;
  const chip = "h-10 rounded-lg text-[.9rem] font-semibold transition-colors";

  return (
    <Field label={label}>
      {(id) => (
        <div ref={box} className="relative">
          <button ref={btn} id={id} type="button" disabled={disabled} aria-haspopup="dialog" aria-expanded={open}
            onClick={() => { setYear(Number(y) || now.getFullYear()); setOpen((v) => !v); }}
            className={inputCls + " flex items-center justify-between gap-2 text-left disabled:cursor-not-allowed disabled:opacity-60 "
              + (open ? "border-route" : "hover:border-muted")}>
            <span className={shown ? "" : "text-muted"}>{shown || placeholder}</span>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 text-muted">
              <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" /><path d="M3.5 10h17M8 3v4m8-4v4" />
            </svg>
          </button>
          {open && (
            <div role="dialog" aria-label={`${label}: choose a month`}
              className="absolute top-[calc(100%+6px)] left-0 z-30 grid w-[min(18.5rem,calc(100vw-2rem))] gap-2 rounded-2xl border border-line bg-surface p-3 shadow-(--shadow)">
              <div className="flex items-center justify-between">
                <button type="button" className={iconBtn + " size-9"} aria-label="Previous year" disabled={year <= 1970} onClick={() => setYear(year - 1)}>‹</button>
                <b className="font-display text-[1.05rem]" aria-live="polite">{year}</b>
                <button type="button" className={iconBtn + " size-9"} aria-label="Next year" disabled={year >= max} onClick={() => setYear(year + 1)}>›</button>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {MONTHS.map((name, i) => {
                  const mm = String(i + 1).padStart(2, "0");
                  const on = y === String(year) && m === mm;
                  const today = year === now.getFullYear() && i === now.getMonth();
                  return (
                    <button key={name} type="button" aria-pressed={on} aria-label={`${name} ${year}`} onClick={() => pick(`${year}-${mm}`)}
                      className={chip + " " + (on ? "bg-route text-route-ink" : "text-ink hover:bg-sunk" + (today ? " ring-1 ring-line ring-inset" : ""))}>
                      {name}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-line pt-2">
                <button type="button" onClick={() => pick(String(year))}
                  className={"h-9 rounded-lg px-2.5 text-[.84rem] font-semibold " + (y === String(year) && !m ? "bg-route-soft text-ink" : "text-muted hover:bg-sunk hover:text-ink")}>
                  Year only
                </button>
                {value && <button type="button" onClick={() => pick("")} className="h-9 rounded-lg px-2.5 text-[.84rem] font-semibold text-muted hover:bg-sunk hover:text-danger">Clear</button>}
              </div>
            </div>
          )}
        </div>
      )}
    </Field>
  );
}

/** Move up, move down and remove, for one entry in a list. */
export function RowTools({ index, count, onMove, onRemove, what }: { index: number; count: number; onMove: (dir: -1 | 1) => void; onRemove: () => void; what: string }) {
  return (
    <div className="flex items-center gap-1">
      <button type="button" className={iconBtn} disabled={index === 0} onClick={() => onMove(-1)} aria-label={`Move ${what} up`}>↑</button>
      <button type="button" className={iconBtn} disabled={index === count - 1} onClick={() => onMove(1)} aria-label={`Move ${what} down`}>↓</button>
      <button type="button" className={iconBtn + " hover:text-danger"} onClick={onRemove} aria-label={`Remove ${what}`}>✕</button>
    </div>
  );
}
