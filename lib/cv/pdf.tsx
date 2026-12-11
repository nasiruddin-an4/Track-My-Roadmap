import "server-only";
import { Document, Font, Page, renderToBuffer, Text, View, type Styles } from "@react-pdf/renderer";
import { contactParts, languageLines, layoutCv, skillGroups, skillTags, type CvLayout, type Entry, type LaidSection, type Run } from "@/lib/cv/format";
import type { CvData, PageSize } from "@/lib/cv/schema";
import { RULE, SHADE, SIDE_SECTIONS, SUB, TAG, templateOf, type CvTemplate } from "@/lib/cv/templates";

/*
 * A CV as a PDF, in the design it uses (lib/cv/templates.ts), drawn from layoutCv() (lib/cv/format.ts): the same
 * lines as the on-screen sheet (components/cv/CvSheet.tsx) and the Word file. Built for applicant tracking systems:
 * real selectable text in reading order, standard section names, contact details in the page body (not a PDF
 * header), "•" bullets, no images, icons or skill bars. One-column designs read top to bottom; the two-column one
 * reads its side column (contact, skills…) first, then the main column.
 * It uses the standard PDF fonts (Helvetica, or Times for serif designs), so there's nothing to embed.
 */

// never split words with hyphens: an ATS would read "Java-" and "Script" as two words
Font.registerHyphenationCallback((word) => [word]);

type Style = Styles[string];

const INK = "#111111";
const SIDE_W = 190;

type Kit = { t: CvTemplate; regular: Style; bold: Style; italic: Style; lh: number };

function kit(t: CvTemplate): Kit {
  const fam = t.serif ? ["Times-Roman", "Times-Bold", "Times-Italic"] : ["Helvetica", "Helvetica-Bold", "Helvetica-Oblique"];
  return { t, lh: 1.35, regular: { fontFamily: fam[0] }, bold: { fontFamily: fam[1] }, italic: { fontFamily: fam[2] } };
}

/** Runs on one line of text, so they're read in order. */
const Line = ({ runs, k, style }: { runs: Run[]; k: Kit; style?: Style }) => (
  <Text style={style}>{runs.map((r, i) => (r.bold ? <Text key={i} style={k.bold}>{r.text}</Text> : r.text))}</Text>
);

function EntryView({ e, k }: { e: Entry; k: Kit }) {
  const dot = k.t.accent;
  const bullet = (b: string, i: number) => (
    <View key={i} style={{ flexDirection: "row", marginTop: 1.5, paddingLeft: 4 }} wrap={false}>
      <Text style={{ width: 10, color: dot }}>•</Text><Text style={{ flex: 1 }}>{b}</Text>
    </View>
  );
  const split = k.t.entry === "split";
  return (
    <View style={{ marginBottom: 7 }}>
      {/* a job title never ends a page on its own: it moves over with its dates and first line */}
      <View wrap={false}>
        {split ? (
          <>
            <View style={{ flexDirection: "row", alignItems: "flex-end" }}>
              <Text style={{ ...k.bold, flex: 1, paddingRight: 8 }}>{e.title}</Text>
              {e.right ? <Text style={{ color: SUB, fontSize: 9.5 }}>{e.right}</Text> : null}
            </View>
            {e.org || e.place ? (
              <Text style={{ fontSize: 10 }}>
                {e.org ? <Text style={{ ...k.bold, color: k.t.accent }}>{e.org}</Text> : null}
                {e.org && e.place ? <Text style={{ color: SUB }}> | </Text> : null}
                {e.place ? <Text style={{ color: SUB }}>{e.place}</Text> : null}
              </Text>
            ) : null}
            {e.note ? <Text style={{ color: SUB, fontSize: 9.5 }}>{e.note}</Text> : null}
          </>
        ) : (
          <>
            <Line runs={e.head} k={k} />
            {e.meta && <Text style={{ color: SUB, fontSize: 10 }}>{e.meta}</Text>}
          </>
        )}
        {e.paras.length ? <Text>{e.paras[0]}</Text> : e.bullets.length ? bullet(e.bullets[0], -1) : null}
      </View>
      {e.paras.slice(1).map((p, i) => <Text key={i}>{p}</Text>)}
      {e.bullets.slice(e.paras.length ? 0 : 1).map(bullet)}
    </View>
  );
}

function Heading({ title, k }: { title: string; k: Kit }) {
  const { t } = k;
  const caps: Style = { ...k.bold, textTransform: "uppercase" };
  switch (t.heading) {
    case "accent":
      return <Text minPresenceAhead={30} style={{ ...caps, fontSize: 11, color: t.accent, letterSpacing: 1, paddingBottom: 2, marginBottom: 6, borderBottomWidth: 0.8, borderBottomColor: RULE }}>{title}</Text>;
    case "centered":
      return (
        <View minPresenceAhead={30} style={{ flexDirection: "row", alignItems: "center", marginBottom: 6 }}>
          <View style={{ flex: 1, height: 0.6, backgroundColor: t.accent, opacity: 0.35 }} />
          <Text style={{ ...caps, fontSize: 10.5, color: t.accent, letterSpacing: 2, marginHorizontal: 8 }}>{title}</Text>
          <View style={{ flex: 1, height: 0.6, backgroundColor: t.accent, opacity: 0.35 }} />
        </View>
      );
    case "caps":
      return <Text minPresenceAhead={30} style={{ ...caps, fontSize: 9, color: t.accent, letterSpacing: 2, marginBottom: 6 }}>{title}</Text>;
    case "shaded":
      return (
        <View minPresenceAhead={30} style={{ backgroundColor: SHADE, paddingVertical: 3, paddingHorizontal: 6, marginBottom: 6 }}>
          <Text style={{ ...caps, fontSize: 10.5, color: t.accent, letterSpacing: 1 }}>{title}</Text>
        </View>
      );
    case "bar":
      return (
        <View minPresenceAhead={30} style={{ borderLeftWidth: 3, borderLeftColor: t.accent, paddingLeft: 6, marginBottom: 6 }}>
          <Text style={{ ...caps, fontSize: 11, letterSpacing: 0.8, lineHeight: 1.2 }}>{title}</Text>
        </View>
      );
    case "line":
      return (
        <View minPresenceAhead={30} style={{ flexDirection: "row", alignItems: "center", marginBottom: 6 }}>
          <Text style={{ ...caps, fontSize: 11, color: t.accent, letterSpacing: 0.4, marginRight: 8 }}>{title}</Text>
          <View style={{ flex: 1, height: 0.8, backgroundColor: RULE }} />
        </View>
      );
    case "gutter":
      return <Text style={{ ...caps, fontSize: 9.5, color: t.accent, letterSpacing: 1, paddingTop: 1.5, width: 100, marginRight: 12 }}>{title}</Text>;
    default:
      return <Text minPresenceAhead={30} style={{ ...caps, fontSize: 12, letterSpacing: 0.6, paddingBottom: 2, marginBottom: 5, borderBottomWidth: 0.8, borderBottomColor: INK }}>{title}</Text>;
  }
}

function SectionView({ sec, k }: { sec: LaidSection; k: Kit }) {
  const body = sec.kind === "lines"
    ? sec.lines.map((l, i) => <Line key={i} runs={l} k={k} style={{ marginBottom: 2 }} />)
    : sec.entries.map((e, i) => <EntryView key={i} e={e} k={k} />);
  if (k.t.heading === "gutter") {
    return (
      <View style={{ marginTop: 13, flexDirection: "row" }}>
        <Heading title={sec.title} k={k} />
        <View style={{ flex: 1 }}>{body}</View>
      </View>
    );
  }
  return (
    <View style={{ marginTop: 13 }}>
      {/* keep a heading with the start of its section */}
      <Heading title={sec.title} k={k} />
      {body}
    </View>
  );
}

/** A heading and its lines in the coloured side column. */
function SideBlock({ title, k, children }: { title: string; k: Kit; children: React.ReactNode }) {
  const light = k.t.side === "light";
  return (
    <View style={{ marginBottom: 16 }}>
      <Text minPresenceAhead={20} style={{
        ...k.bold, fontSize: 9, textTransform: "uppercase", letterSpacing: 1.2, paddingBottom: 3, marginBottom: 6, borderBottomWidth: 0.6,
        ...(light ? { color: k.t.accent, borderBottomColor: RULE } : { color: "#ffffff", opacity: 0.8, borderBottomColor: "#6f9593" }),
      }}>{title}</Text>
      {children}
    </View>
  );
}

function TwoColumns({ data, k }: { data: CvData; k: Kit }) {
  const l = layoutCv(data);
  const side = l.sections.filter((s) => SIDE_SECTIONS.includes(s.key));
  const main = l.sections.filter((s) => !SIDE_SECTIONS.includes(s.key));
  const contact = contactParts(data.basics);
  const light = k.t.side === "light";
  return (
    <>
      {/* the side column's colour, on every page */}
      <View fixed style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: SIDE_W, backgroundColor: light ? SHADE : k.t.accent }} />
      <View style={{ width: SIDE_W, paddingLeft: 22, paddingRight: 18, color: light ? INK : "#ffffff", fontSize: 9.5, lineHeight: 1.4 }}>
        {contact.length > 0 && (
          <SideBlock title={"Contact"} k={k}>
            {contact.map((p, i) => <Text key={i} style={{ marginBottom: 3, ...(light ? { color: SUB } : {}) }}>{p}</Text>)}
          </SideBlock>
        )}
        {side.map((sec) => (
          <SideBlock key={sec.key} title={sec.title} k={k}>
            {sec.key === "skills" ? skillGroups(data).map((g, i) => (
              <View key={i} style={{ marginBottom: 5 }} wrap={false}>
                {g.name ? <Text style={k.bold}>{g.name}</Text> : null}
                {g.words ? <Text style={{ opacity: 0.88 }}>{g.words}</Text> : null}
              </View>
            )) : sec.key === "languages" ? languageLines(data).map((x, i) => <Text key={i} style={{ marginBottom: 3 }}>{x}</Text>)
              : sec.kind === "lines" ? sec.lines.map((r, i) => <Line key={i} runs={r} k={k} style={{ marginBottom: 4 }} />) : null}
          </SideBlock>
        ))}
      </View>
      <View style={{ flex: 1, paddingLeft: 26, paddingRight: 34 }}>
        {l.name ? <Text style={{ ...k.bold, fontSize: 22, lineHeight: 1.15 }}>{l.name}</Text> : null}
        {l.label ? <Text style={{ ...k.bold, fontSize: 12, color: k.t.accent, marginTop: 3 }}>{l.label}</Text> : null}
        {main.map((sec) => <SectionView key={sec.key} sec={sec} k={k} />)}
      </View>
    </>
  );
}

function Header({ l, k }: { l: CvLayout; k: Kit }) {
  const { t } = k;
  const nameStyle = (size: number): Style => ({ ...k.bold, fontSize: size, lineHeight: 1.15 });
  switch (t.header) {
    case "band":
      // the page keeps its top margin on later pages; on the first, the band is pulled up to the edge
      return (
        <View style={{ backgroundColor: t.accent, color: "#ffffff", marginTop: -40, paddingTop: 28, paddingBottom: 20, paddingHorizontal: 46 }}>
          {l.name ? <Text style={nameStyle(22)}>{l.name}</Text> : null}
          {l.label ? <Text style={{ fontSize: 11.5, marginTop: 3, opacity: 0.88 }}>{l.label}</Text> : null}
          {l.contact ? <Text style={{ fontSize: 9.5, marginTop: 6, opacity: 0.82 }}>{l.contact}</Text> : null}
        </View>
      );
    case "centered":
      return (
        <View style={{ alignItems: "center" }}>
          {l.name ? <Text style={{ ...nameStyle(24), letterSpacing: 0.5, textAlign: "center" }}>{l.name}</Text> : null}
          {l.label ? <Text style={{ ...k.italic, fontSize: 11.5, marginTop: 3, color: t.accent, textAlign: "center" }}>{l.label}</Text> : null}
          {l.contact ? <Text style={{ fontSize: 9.5, marginTop: 5, color: SUB, textAlign: "center" }}>{l.contact}</Text> : null}
        </View>
      );
    case "topbar":
      // a strip across the top of the first page, pulled up to the edge like the band
      return (
        <>
          <View style={{ backgroundColor: t.accent, height: 8, marginTop: -40, marginBottom: 26 }} />
          <View style={{ paddingHorizontal: 46 }}>
            {l.name ? <Text style={nameStyle(22)}>{l.name}</Text> : null}
            {l.label ? <Text style={{ ...k.bold, fontSize: 11.5, marginTop: 3, color: t.accent }}>{l.label}</Text> : null}
            {l.contact ? <Text style={{ fontSize: 9.5, marginTop: 4, color: SUB }}>{l.contact}</Text> : null}
          </View>
        </>
      );
    case "rule":
      return (
        <View style={{ borderBottomWidth: 2, borderBottomColor: t.accent, paddingBottom: 10, marginBottom: 4 }}>
          {l.name ? <Text style={nameStyle(22)}>{l.name}</Text> : null}
          {l.label ? <Text style={{ ...k.bold, fontSize: 11.5, marginTop: 3, color: t.accent }}>{l.label}</Text> : null}
          {l.contact ? <Text style={{ fontSize: 9.5, marginTop: 4, color: SUB }}>{l.contact}</Text> : null}
        </View>
      );
    default:
      return (
        <>
          {l.name ? <Text style={nameStyle(20)}>{l.name}</Text> : null}
          {l.label ? <Text style={{ fontSize: 11.5, marginTop: 2, color: SUB }}>{l.label}</Text> : null}
          {l.contact ? <Text style={{ fontSize: 10, marginTop: 4, color: SUB }}>{l.contact}</Text> : null}
        </>
      );
  }
}

function OneColumn({ data, k }: { data: CvData; k: Kit }) {
  const l = layoutCv(data);
  const { t } = k;
  const header = <Header l={l} k={k} />;
  return (
    <>
      {header}
      <View style={t.header === "band" ? { paddingHorizontal: 46, paddingTop: 4 } : t.header === "topbar" ? { paddingHorizontal: 46 } : undefined}>
        {l.sections.map((sec) => <SectionView key={sec.key} sec={sec} k={k} />)}
      </View>
    </>
  );
}

/** The header and summary across the page, then two columns: experience and the rest, and skills (as tags) and the like. */
function RightColumns({ data, k }: { data: CvData; k: Kit }) {
  const l = layoutCv(data);
  const summary = l.sections.find((x) => x.key === "summary");
  const side = l.sections.filter((x) => SIDE_SECTIONS.includes(x.key));
  const main = l.sections.filter((x) => x.key !== "summary" && !SIDE_SECTIONS.includes(x.key));
  return (
    <>
      <Header l={l} k={k} />
      {summary ? <SectionView sec={summary} k={k} /> : null}
      <View style={{ flexDirection: "row" }}>
        <View style={{ flex: 1 }}>{main.map((sec) => <SectionView key={sec.key} sec={sec} k={k} />)}</View>
        <View style={{ width: 168, marginLeft: 22, fontSize: 9.5 }}>
          {side.map((sec) => sec.key === "skills" ? (
            <View key={sec.key} style={{ marginTop: 13 }}>
              <Heading title={sec.title} k={k} />
              {skillTags(data).map((g, i) => (
                <View key={i} style={{ marginBottom: 6 }} wrap={false}>
                  {g.name ? <Text style={{ ...k.bold, marginBottom: 2 }}>{g.name}</Text> : null}
                  <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                    {g.words.map((w, j) => (
                      <View key={j} style={{ backgroundColor: TAG, borderRadius: 2, paddingVertical: 1, paddingHorizontal: 4, marginRight: 3, marginBottom: 3 }}>
                        <Text style={{ fontSize: 8.5, lineHeight: 1.3 }}>{w}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              ))}
            </View>
          ) : <SectionView key={sec.key} sec={sec} k={k} />)}
        </View>
      </View>
    </>
  );
}

export function CvDocument({ data, pageSize, title }: { data: CvData; pageSize: PageSize; title: string }) {
  const l = layoutCv(data);
  const t = templateOf(data.template);
  const k = kit(t);
  const right = t.columns === 2 && t.side === "right";
  const pad: Style = right ? { paddingVertical: 36, paddingHorizontal: 40 }
    : t.columns === 2 ? { paddingVertical: 34, flexDirection: "row" }
    : t.header === "band" || t.header === "topbar" ? { paddingVertical: 40 }
    : t.header === "centered" ? { paddingVertical: 40, paddingHorizontal: 52 }
    : { paddingVertical: 40, paddingHorizontal: 46 };
  return (
    <Document title={title} author={l.name || undefined} subject={l.label || "CV"} creator="Track My Roadmap" producer="Track My Roadmap"
      language="en">
      <Page size={pageSize === "letter" ? "LETTER" : "A4"} style={{ ...k.regular, fontSize: 10.5, lineHeight: k.lh, color: INK, ...pad }}>
        {right ? <RightColumns data={data} k={k} /> : t.columns === 2 ? <TwoColumns data={data} k={k} /> : <OneColumn data={data} k={k} />}
      </Page>
    </Document>
  );
}

export function renderCvPdf(data: CvData, pageSize: PageSize, title: string): Promise<Buffer> {
  return renderToBuffer(<CvDocument data={data} pageSize={pageSize} title={title} />);
}
