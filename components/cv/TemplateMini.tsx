import type { CSSProperties, ReactNode } from "react";
import type { TemplateId } from "@/lib/cv/schema";
import { TEMPLATES, templateOf } from "@/lib/cv/templates";

/*
 * A small drawing of a CV page in one of the designs: the real name and headline, and grey bars for the rest.
 * Drawn on a 200 × 283 px page (A4's shape) and zoomed to `width`. Black on white whatever the app theme.
 */
const BAR = "#dcdcdc";

export function TemplateMini({ id, name, label, width = 200 }: { id?: TemplateId; name?: string; label?: string; width?: number }) {
  const t = templateOf(id);
  const font = t.serif ? "Georgia, \"Times New Roman\", serif" : "Helvetica, Arial, sans-serif";
  const nameText = name?.trim() || "Your Name";
  const nameColor = name?.trim() ? "#111" : "#9ca3af";
  const labelText = label?.trim() || "Your headline";

  const bar = (w: string, i: number, color = BAR) => <span key={i} className="block h-[3px] rounded-full" style={{ width: w, background: color }} />;
  const bars = (ws: string[], color?: string) => <span className="mt-1.5 grid gap-[5px]">{ws.map((w, i) => bar(w, i, color))}</span>;
  const title: CSSProperties = { fontSize: 6.5, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", lineHeight: 1.2 };

  const heading = (text: string) => {
    switch (t.heading) {
      case "accent": return <span className="mt-3 block pb-[2px]" style={{ ...title, color: t.accent, borderBottom: "1px solid #d5dae1" }}>{text}</span>;
      case "caps": return <span className="mt-3 block" style={{ ...title, fontSize: 5.5, letterSpacing: ".2em", color: t.accent }}>{text}</span>;
      case "shaded": return <span className="mt-3 block px-1 py-[2px]" style={{ ...title, color: t.accent, background: "#eef1f5" }}>{text}</span>;
      case "line": return (
        <span className="mt-3 flex items-center gap-1.5" style={{ ...title, color: t.accent }}>
          {text}<span className="h-px flex-1 bg-[#d5dae1]" />
        </span>
      );
      case "bar": return <span className="mt-3 block pl-1" style={{ ...title, color: "#111", borderLeft: `2px solid ${t.accent}` }}>{text}</span>;
      case "centered": return (
        <span className="mt-3 flex items-center gap-1.5" style={{ ...title, color: t.accent }}>
          <span className="h-px flex-1" style={{ background: t.accent, opacity: 0.35 }} />{text}<span className="h-px flex-1" style={{ background: t.accent, opacity: 0.35 }} />
        </span>
      );
      default: return <span className="mt-3 block border-b border-[#111] pb-[2px] text-[#111]" style={title}>{text}</span>;
    }
  };
  const section = (text: string, ws: string[]) => t.heading === "gutter"
    ? <span className="mt-3 grid grid-cols-[46px_1fr] gap-2"><span style={{ ...title, color: t.accent, fontSize: 5.5 }}>{text}</span>{bars(ws)}</span>
    : <>{heading(text)}{bars(ws)}</>;

  const nameEl = (size: number, color = nameColor, extra: CSSProperties = {}) => (
    <span className="block truncate leading-tight font-bold" style={{ fontSize: size, color, ...extra }}>{nameText}</span>
  );

  let page: ReactNode;
  if (t.columns === 2 && t.side === "right") {
    const tags = (n: number[]) => (
      <span className="mt-1.5 flex flex-wrap gap-[3px]">{n.map((w, i) => <span key={i} className="block h-[5px] rounded-[1px]" style={{ width: w, background: "#dbe4ef" }} />)}</span>
    );
    page = (
      <span className="block h-full px-4 pt-4">
        <span className="block pb-1.5" style={{ borderBottom: `2px solid ${t.accent}` }}>
          {nameEl(13)}
          <span className="mt-0.5 block truncate text-[7.5px] font-bold" style={{ color: t.accent }}>{labelText}</span>
          <span className="mt-1.5 flex gap-1.5">{["22%", "26%", "18%"].map((w, i) => bar(w, i))}</span>
        </span>
        {section("Summary", ["96%", "88%"])}
        <span className="grid grid-cols-[1fr_52px] gap-2.5">
          <span className="block min-w-0">
            {section("Experience", ["60%", "92%", "84%", "70%"])}
            {section("Education", ["72%", "50%"])}
          </span>
          <span className="block min-w-0">
            {section("Skills", [])}
            {tags([14, 10, 16, 12, 9, 15, 11])}
            {tags([12, 16, 10, 13])}
          </span>
        </span>
      </span>
    );
  } else if (t.columns === 2) {
    const light = t.side === "light";
    const sideTitle: CSSProperties = { ...title, fontSize: 5, color: light ? t.accent : "rgba(255,255,255,.8)" };
    const sideBar = light ? "#cfd6de" : "rgba(255,255,255,.55)";
    page = (
      <span className="grid h-full grid-cols-[62px_1fr]">
        <span className="block px-2.5 pt-5" style={{ background: light ? "#eef1f5" : t.accent }}>
          <span className="block" style={sideTitle}>Contact</span>
          {bars(["90%", "70%", "80%"], sideBar)}
          <span className="mt-3 block" style={sideTitle}>Skills</span>
          {bars(["85%", "60%", "75%", "50%"], sideBar)}
        </span>
        <span className="block min-w-0 px-3 pt-5">
          {nameEl(12)}
          <span className="mt-0.5 block truncate text-[7px] font-bold" style={{ color: t.accent }}>{labelText}</span>
          {section("Summary", ["96%", "88%", "70%"])}
          {section("Experience", ["60%", "94%", "86%", "72%"])}
        </span>
      </span>
    );
  } else {
    const head = t.header === "band" ? (
      <span className="block px-5 pt-5 pb-3" style={{ background: t.accent }}>
        {nameEl(13, "#fff")}
        <span className="mt-0.5 block truncate text-[7.5px] text-white/85">{labelText}</span>
        <span className="mt-1.5 flex gap-1.5">{["22%", "26%", "18%"].map((w, i) => bar(w, i, "rgba(255,255,255,.5)"))}</span>
      </span>
    ) : t.header === "centered" ? (
      <span className="grid justify-items-center">
        {nameEl(14, nameColor, { maxWidth: "100%" })}
        <span className="mt-0.5 block truncate text-[7.5px] italic" style={{ color: t.accent }}>{labelText}</span>
        <span className="mt-1.5 flex w-full justify-center gap-1.5">{["20%", "24%", "16%"].map((w, i) => bar(w, i))}</span>
      </span>
    ) : t.header === "topbar" ? (
      <span className="block">
        <span className="block h-[5px]" style={{ background: t.accent }} />
        <span className="block px-5 pt-4">
          {nameEl(13)}
          <span className="mt-0.5 block truncate text-[7.5px] font-bold" style={{ color: t.accent }}>{labelText}</span>
          <span className="mt-1.5 flex gap-1.5">{["22%", "26%", "18%"].map((w, i) => bar(w, i))}</span>
        </span>
      </span>
    ) : (
      <span className="block" style={t.header === "rule" ? { borderBottom: `2px solid ${t.accent}`, paddingBottom: 5 } : undefined}>
        {nameEl(13)}
        <span className={"mt-0.5 block truncate text-[7.5px] " + (t.header === "rule" ? "font-bold" : "")} style={{ color: t.header === "rule" ? t.accent : "#555" }}>{labelText}</span>
        <span className="mt-1.5 flex gap-1.5">{["22%", "26%", "18%"].map((w, i) => bar(w, i))}</span>
      </span>
    );
    page = (
      <>
        {head}
        <span className={"block " + (t.header === "band" || t.header === "topbar" ? "px-5 pt-1" : "")}>
          {section("Experience", ["58%", "92%", "84%", "70%"])}
          {section("Skills", ["88%", "64%"])}
          {section("Education", ["72%", "50%"])}
        </span>
      </>
    );
  }

  return (
    <span className="block overflow-hidden bg-white" aria-hidden="true" style={{ width: 200, height: 283, zoom: width / 200, fontFamily: font }}>
      <span className={"block h-full " + (t.columns === 2 || t.header === "band" || t.header === "topbar" ? "" : t.header === "centered" ? "px-6 pt-6" : "px-5 pt-5")}>{page}</span>
    </span>
  );
}

/** Pick a design: a small drawing of each (with this CV's name and headline), as a grid of radio buttons. */
export function TemplateGrid({ value, onChange, name, label }: { value?: TemplateId; onChange: (id: TemplateId) => void; name?: string; label?: string }) {
  const current = templateOf(value).id;
  return (
    <div role="radiogroup" aria-label="Template" className="grid grid-cols-[repeat(auto-fill,minmax(104px,1fr))] gap-2">
      {TEMPLATES.map((t) => {
        const on = t.id === current;
        return (
          <button key={t.id} type="button" role="radio" aria-checked={on} onClick={() => onChange(t.id)} title={t.blurb}
            className={"grid justify-items-center gap-1.5 rounded-xl border p-1.5 pb-1 transition-colors "
              + (on ? "border-route bg-route-soft" : "border-transparent hover:border-line hover:bg-sunk")}>
            <span className={"block overflow-hidden rounded-[5px] ring-1 " + (on ? "ring-2 ring-route" : "ring-line")}><TemplateMini id={t.id} name={name} label={label} width={92} /></span>
            <span className={"text-[.8rem] font-semibold " + (on ? "text-ink" : "text-muted")}>{t.name}</span>
          </button>
        );
      })}
    </div>
  );
}
