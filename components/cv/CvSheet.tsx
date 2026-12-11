import type { CSSProperties, ReactNode } from "react";
import { contactParts, languageLines, layoutCv, skillGroups, skillTags, type Entry, type LaidSection, type Run } from "@/lib/cv/format";
import type { CvData } from "@/lib/cv/schema";
import { RULE, SHADE, SIDE_SECTIONS, SUB, TAG, templateOf, type CvTemplate } from "@/lib/cv/templates";

/*
 * One CV page on screen, in the design the CV uses (lib/cv/templates.ts): the same lines, in the same order, as
 * the PDF (lib/cv/pdf.tsx) and the Word file. Sizes are in points, as in the PDF, and the page is drawn at real
 * size: CvPreview and the template gallery scale it to fit. Black on white whatever the app theme.
 * Everything is plain text: links aren't clickable, so nothing typed into a CV can run in the page.
 */

const INK = "#111111";
const SANS = "Helvetica, Arial, sans-serif";
const SERIF = "Georgia, \"Times New Roman\", Times, serif";

type Ctx = { t: CvTemplate };

/** `minHeight`: the page height in px. */
export function CvSheet({ data, minHeight }: { data: CvData; minHeight?: number }) {
  const t = templateOf(data.template);
  const l = layoutCv(data);
  const c: Ctx = { t };
  const empty = !l.name && !l.contact && !l.sections.length;
  const root: CSSProperties = {
    fontFamily: t.serif ? SERIF : SANS, fontSize: "10.5pt", lineHeight: 1.35, color: INK,
    minHeight, overflowWrap: "anywhere",
  };
  const name = l.name || (empty ? "Your Name" : "");
  const nameStyle = (size: number, extra: CSSProperties = {}): CSSProperties => ({
    fontSize: `${size}pt`, fontWeight: 700, lineHeight: 1.15, ...(l.name ? {} : { opacity: 0.45 }), ...extra,
  });
  const hint = empty ? <p style={{ margin: "24pt 0 0", color: "#9ca3af", fontSize: "11pt" }}>Fill in the form and your CV appears here.</p> : null;

  const header = (() => {
    switch (t.header) {
      case "band":
        return (
          <div style={{ background: t.accent, color: "#fff", padding: "28pt 46pt 20pt" }}>
            {name && <div style={nameStyle(22)}>{name}</div>}
            {l.label && <div style={{ fontSize: "11.5pt", marginTop: "3pt", opacity: 0.88 }}>{l.label}</div>}
            {l.contact && <div style={{ fontSize: "9.5pt", marginTop: "6pt", opacity: 0.82 }}>{l.contact}</div>}
          </div>
        );
      case "centered":
        return (
          <div style={{ textAlign: "center" }}>
            {name && <div style={nameStyle(24, { letterSpacing: "0.5pt" })}>{name}</div>}
            {l.label && <div style={{ fontSize: "11.5pt", marginTop: "3pt", color: t.accent, fontStyle: "italic" }}>{l.label}</div>}
            {l.contact && <div style={{ fontSize: "9.5pt", marginTop: "5pt", color: SUB }}>{l.contact}</div>}
          </div>
        );
      case "topbar":
        return (
          <>
            <div style={{ height: "8pt", background: t.accent }} />
            <div style={{ padding: "26pt 46pt 0" }}>
              {name && <div style={nameStyle(22)}>{name}</div>}
              {l.label && <div style={{ fontSize: "11.5pt", fontWeight: 700, marginTop: "3pt", color: t.accent }}>{l.label}</div>}
              {l.contact && <div style={{ fontSize: "9.5pt", marginTop: "4pt", color: SUB }}>{l.contact}</div>}
            </div>
          </>
        );
      case "rule":
        return (
          <div style={{ borderBottom: `2pt solid ${t.accent}`, paddingBottom: "10pt", marginBottom: "4pt" }}>
            {name && <div style={nameStyle(22)}>{name}</div>}
            {l.label && <div style={{ fontSize: "11.5pt", fontWeight: 700, marginTop: "3pt", color: t.accent }}>{l.label}</div>}
            {l.contact && <div style={{ fontSize: "9.5pt", marginTop: "4pt", color: SUB }}>{l.contact}</div>}
          </div>
        );
      default:
        return (
          <>
            {name && <div style={nameStyle(20)}>{name}</div>}
            {l.label && <div style={{ fontSize: "11.5pt", marginTop: "2pt", color: SUB }}>{l.label}</div>}
            {l.contact && <div style={{ fontSize: "10pt", marginTop: "4pt", color: SUB }}>{l.contact}</div>}
          </>
        );
    }
  })();

  if (t.columns === 2 && t.side === "right") {
    // the summary across the page, then experience and the rest on the left, skills and the like on the right
    const summary = l.sections.find((x) => x.key === "summary");
    const side = l.sections.filter((x) => SIDE_SECTIONS.includes(x.key));
    const main = l.sections.filter((x) => x.key !== "summary" && !SIDE_SECTIONS.includes(x.key));
    return (
      <div style={{ ...root, padding: "36pt 40pt" }}>
        {header}
        {hint}
        {summary && <Section sec={summary} c={c} />}
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) 168pt", columnGap: "22pt" }}>
          <div>{main.map((sec) => <Section key={sec.key} sec={sec} c={c} />)}</div>
          <div style={{ fontSize: "9.5pt" }}>
            {side.map((sec) => sec.key === "skills" ? (
              <section key={sec.key} style={{ marginTop: "13pt" }}>
                <Heading title={sec.title} c={c} />
                {skillTags(data).map((g, i) => (
                  <div key={i} style={{ marginBottom: "6pt" }}>
                    {g.name && <div style={{ fontWeight: 700, marginBottom: "2pt" }}>{g.name}</div>}
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "3pt" }}>
                      {g.words.map((w, j) => <span key={j} style={{ background: TAG, borderRadius: "2pt", padding: "1pt 4pt", fontSize: "8.5pt", lineHeight: 1.3 }}>{w}</span>)}
                    </div>
                  </div>
                ))}
              </section>
            ) : <Section key={sec.key} sec={sec} c={c} />)}
          </div>
        </div>
      </div>
    );
  }

  if (t.columns === 2) {
    const side = l.sections.filter((s) => SIDE_SECTIONS.includes(s.key));
    const main = l.sections.filter((s) => !SIDE_SECTIONS.includes(s.key));
    const contact = contactParts(data.basics);
    const light = t.side === "light";
    return (
      <div style={{ ...root, display: "grid", gridTemplateColumns: "190pt minmax(0,1fr)" }}>
        <div style={{ background: light ? SHADE : t.accent, color: light ? INK : "#fff", padding: "34pt 18pt 34pt 22pt", fontSize: "9.5pt", lineHeight: 1.4 }}>
          {contact.length > 0 && (
            <SideBlock title={"Contact"} c={c}>
              {contact.map((p, i) => <div key={i} style={{ marginBottom: "3pt", color: light ? SUB : undefined }}>{p}</div>)}
            </SideBlock>
          )}
          {side.map((sec) => (
            <SideBlock key={sec.key} title={sec.title} c={c}>
              {sec.key === "skills" ? skillGroups(data).map((g, i) => (
                <div key={i} style={{ marginBottom: "5pt" }}>
                  {g.name && <div style={{ fontWeight: 700 }}>{g.name}</div>}
                  {g.words && <div style={{ opacity: 0.88 }}>{g.words}</div>}
                </div>
              )) : sec.key === "languages" ? languageLines(data).map((x, i) => <div key={i} style={{ marginBottom: "3pt" }}>{x}</div>)
                : sec.kind === "lines" ? sec.lines.map((r, i) => <div key={i} style={{ marginBottom: "4pt" }}><Runs runs={r} /></div>) : null}
            </SideBlock>
          ))}
        </div>
        <div style={{ padding: "34pt 34pt 34pt 26pt" }}>
          {name && <div style={nameStyle(22)}>{name}</div>}
          {l.label && <div style={{ fontSize: "12pt", fontWeight: 700, color: t.accent, marginTop: "3pt" }}>{l.label}</div>}
          {hint}
          {main.map((sec) => <Section key={sec.key} sec={sec} c={c} />)}
        </div>
      </div>
    );
  }

  // band and topbar run to the page's edges, so the page itself has no side margins
  const bleed = t.header === "band" || t.header === "topbar";
  const pad = bleed ? "0 0 40pt" : t.header === "centered" ? "40pt 52pt" : "40pt 46pt";
  return (
    <div style={{ ...root, padding: pad }}>
      {header}
      <div style={bleed ? { padding: t.header === "band" ? "4pt 46pt 0" : "0 46pt" } : undefined}>
        {hint}
        {l.sections.map((sec) => <Section key={sec.key} sec={sec} c={c} />)}
      </div>
    </div>
  );
}

function Runs({ runs }: { runs: Run[] }) {
  return <>{runs.map((r, i) => (r.bold ? <b key={i} style={{ fontWeight: 700 }}>{r.text}</b> : r.text))}</>;
}

function SideBlock({ title, c, children }: { title: string; c: Ctx; children: ReactNode }) {
  const light = c.t.side === "light";
  return (
    <section style={{ marginBottom: "16pt" }}>
      <h3 style={{
        margin: "0 0 6pt", paddingBottom: "3pt", fontSize: "9pt", fontWeight: 700, textTransform: "uppercase", letterSpacing: "1.2pt",
        color: light ? c.t.accent : "rgba(255,255,255,.78)", borderBottom: `.6pt solid ${light ? RULE : "rgba(255,255,255,.32)"}`,
      }}>
        {title}
      </h3>
      {children}
    </section>
  );
}

function Heading({ title, c }: { title: string; c: Ctx }) {
  const { t } = c;
  // one `margin` shorthand per heading: mixing it with marginBottom breaks React's style updates when the design changes
  const caps: CSSProperties = { textTransform: "uppercase", fontWeight: 700 };
  switch (t.heading) {
    case "accent":
      return <h3 style={{ ...caps, fontSize: "11pt", color: t.accent, letterSpacing: "1pt", paddingBottom: "2pt", margin: "0 0 6pt", borderBottom: `.8pt solid ${RULE}` }}>{title}</h3>;
    case "centered":
      return (
        <h3 style={{ ...caps, display: "flex", alignItems: "center", gap: "8pt", fontSize: "10.5pt", color: t.accent, letterSpacing: "2pt", margin: "0 0 6pt" }}>
          <span style={{ flex: 1, height: ".6pt", background: t.accent, opacity: 0.35 }} />{title}<span style={{ flex: 1, height: ".6pt", background: t.accent, opacity: 0.35 }} />
        </h3>
      );
    case "caps":
      return <h3 style={{ ...caps, fontSize: "9pt", color: t.accent, letterSpacing: "2pt", margin: "0 0 6pt" }}>{title}</h3>;
    case "shaded":
      return <h3 style={{ ...caps, fontSize: "10.5pt", color: t.accent, letterSpacing: "1pt", background: SHADE, padding: "3pt 6pt", margin: "0 0 6pt" }}>{title}</h3>;
    case "bar":
      return <h3 style={{ ...caps, fontSize: "11pt", color: INK, letterSpacing: ".8pt", borderLeft: `3pt solid ${t.accent}`, padding: "0 0 0 6pt", margin: "0 0 6pt", lineHeight: 1.2 }}>{title}</h3>;
    case "line":
      return (
        <h3 style={{ ...caps, display: "flex", alignItems: "center", gap: "8pt", fontSize: "11pt", color: t.accent, letterSpacing: ".4pt", margin: "0 0 6pt" }}>
          {title}<span style={{ flex: 1, height: ".8pt", background: RULE }} />
        </h3>
      );
    case "gutter":
      return <h3 style={{ ...caps, fontSize: "9.5pt", color: t.accent, letterSpacing: "1pt", paddingTop: "1.5pt", margin: 0 }}>{title}</h3>;
    default:
      return <h3 style={{ ...caps, fontSize: "12pt", letterSpacing: ".6pt", paddingBottom: "2pt", margin: "0 0 5pt", borderBottom: `.8pt solid ${INK}`, lineHeight: 1.35 }}>{title}</h3>;
  }
}

function Section({ sec, c }: { sec: LaidSection; c: Ctx }) {
  const body = sec.kind === "lines"
    ? sec.lines.map((r, i) => <p key={i} style={{ margin: "0 0 2pt" }}><Runs runs={r} /></p>)
    : sec.entries.map((e, i) => <EntryView key={i} e={e} c={c} />);
  if (c.t.heading === "gutter") {
    return (
      <section style={{ marginTop: "13pt", display: "grid", gridTemplateColumns: "100pt minmax(0,1fr)", columnGap: "12pt" }}>
        <Heading title={sec.title} c={c} />
        <div>{body}</div>
      </section>
    );
  }
  return (
    <section style={{ marginTop: "13pt" }}>
      <Heading title={sec.title} c={c} />
      {body}
    </section>
  );
}

function EntryView({ e, c }: { e: Entry; c: Ctx }) {
  const dot = c.t.accent;
  return (
    <div style={{ marginBottom: "7pt" }}>
      {/* data-keep: the preview won't start a new page inside these lines, or straight after them (CvPreview) */}
      {c.t.entry === "split" ? (
        <div data-keep="">
          <div style={{ display: "flex", alignItems: "baseline", gap: "8pt" }}>
            <b style={{ flex: 1, fontWeight: 700 }}>{e.title}</b>
            {e.right && <span style={{ color: SUB, fontSize: "9.5pt", whiteSpace: "nowrap" }}>{e.right}</span>}
          </div>
          {(e.org || e.place) && (
            <div style={{ fontSize: "10pt" }}>
              {e.org && <span style={{ color: c.t.accent, fontWeight: 700 }}>{e.org}</span>}
              {e.org && e.place && <span style={{ color: SUB }}> | </span>}
              {e.place && <span style={{ color: SUB }}>{e.place}</span>}
            </div>
          )}
          {e.note && <div style={{ color: SUB, fontSize: "9.5pt" }}>{e.note}</div>}
        </div>
      ) : (
        <div data-keep="">
          <div><Runs runs={e.head} /></div>
          {e.meta && <div style={{ color: SUB, fontSize: "10pt" }}>{e.meta}</div>}
        </div>
      )}
      {e.paras.map((p, j) => <p key={j} style={{ margin: "0 0 2pt" }}>{p}</p>)}
      {e.bullets.length > 0 && (
        <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {e.bullets.map((x, j) => (
            <li key={j} style={{ display: "flex", marginTop: "1.5pt", paddingLeft: "4pt" }}>
              <span aria-hidden="true" style={{ width: "10pt", flex: "none", color: dot }}>•</span><span style={{ flex: 1 }}>{x}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
