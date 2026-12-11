import "server-only";
import { AlignmentType, BorderStyle, Document, Packer, Paragraph, ShadingType, Tab, TabStopType, TextRun } from "docx";
import { layoutCv, type Run } from "@/lib/cv/format";
import type { CvData, PageSize } from "@/lib/cv/schema";
import { templateOf } from "@/lib/cv/templates";

/*
 * A CV as a Word file, drawn from layoutCv() (lib/cv/format.ts) like the PDF and preview, in the colours, type and
 * heading style of its design (lib/cv/templates.ts). Same ATS rules: one column of plain paragraphs (no tables,
 * text boxes, columns or images), so a two-column design comes out in one column here. Contact details are in the
 * body rather than a Word header, standard section names, plain "•" bullets.
 * Sizes are in half-points (21 = 10.5pt); page sizes and margins in twentieths of a point.
 */
const SANS = "Arial", SERIF = "Georgia", INK = "111111", SUB = "444444", RULE = "D5DAE1", SHADE = "EEF1F5";
const PAGE = { a4: { width: 11906, height: 16838 }, letter: { width: 12240, height: 15840 } } as const;

type RunOpts = { bold?: boolean; italics?: boolean; size?: number; color?: string; characterSpacing?: number };

function runMaker(font: string) {
  return (text: string, o: RunOpts = {}) => new TextRun({
    text, font, bold: o.bold, italics: o.italics, size: o.size ?? 21, color: o.color ?? INK,
    ...(o.characterSpacing ? { characterSpacing: o.characterSpacing } : {}),
  });
}

type ParaOpts = { before?: number; after?: number; line?: number; center?: boolean };
const para = (children: TextRun[], o: ParaOpts = {}) => new Paragraph({
  children, spacing: { before: o.before ?? 0, after: o.after ?? 40, line: o.line ?? 276 },
  ...(o.center ? { alignment: AlignmentType.CENTER } : {}),
});

export async function renderCvDocx(data: CvData, pageSize: PageSize, title: string): Promise<Buffer> {
  const l = layoutCv(data);
  const t = templateOf(data.template);
  const accent = t.accent.replace("#", "").toUpperCase();
  const latin = t.serif ? SERIF : SANS;
  const run = runMaker(latin);
  // the width between the margins, where a right-aligned tab stop sits
  const textWidth = PAGE[pageSize].width - 920 * 2;
  const line = 276;
  const runs = (r: Run[], size = 21) => r.map((x) => run(x.text, { bold: x.bold, size }));
  const body: Paragraph[] = [];

  // the heading: name, headline and contact line
  if (t.header === "band") {
    // a coloured block: shaded paragraphs with white text. Borders in the same colour, with space inside them, pad
    // the text away from the edge; Word draws consecutive paragraphs with the same borders as one box.
    const edge = (space: number) => ({ style: BorderStyle.SINGLE, size: 6, color: accent, space });
    const band = (children: TextRun[], after = 0) => new Paragraph({
      children, spacing: { before: 0, after, line },
      shading: { type: ShadingType.CLEAR, color: "auto", fill: accent },
      border: { top: edge(14), bottom: edge(12), left: edge(14), right: edge(14) },
      indent: { left: 280, right: 280 },
    });
    const lines = [
      l.name && [run(l.name, { bold: true, size: 44, color: "FFFFFF" })],
      l.label && [run(l.label, { size: 23, color: "FFFFFF" })],
      l.contact && [run(l.contact, { size: 19, color: "FFFFFF" })],
    ].filter(Boolean) as TextRun[][];
    lines.forEach((r, i) => body.push(band(r, i === lines.length - 1 ? 200 : 20)));
  } else {
    const center = t.header === "centered";
    const nameSize = t.header === "centered" ? 48 : t.header === "plain" ? 40 : 44;
    if (l.name) body.push(new Paragraph({
      children: [run(l.name, { bold: true, size: nameSize })],
      spacing: { before: 0, after: 20, line },
      ...(center ? { alignment: AlignmentType.CENTER } : {}),
      // topbar: Word can't draw a strip to the page's edges, so a thick line above the name stands in for it
      ...(t.header === "topbar" ? { border: { top: { style: BorderStyle.SINGLE, size: 48, color: accent, space: 16 } } } : {}),
    }));
    if (l.label) {
      const labelRun = t.header === "plain" ? run(l.label, { size: 23, color: SUB })
        : run(l.label, { size: 23, color: accent, bold: t.header !== "centered", italics: t.header === "centered" });
      body.push(para([labelRun], { after: 20, line, center }));
    }
    if (l.contact) body.push(new Paragraph({
      children: [run(l.contact, { size: 20, color: SUB })],
      spacing: { before: 0, after: 60, line },
      ...(center ? { alignment: AlignmentType.CENTER } : {}),
      ...(t.header === "rule" ? { border: { bottom: { style: BorderStyle.SINGLE, size: 16, color: accent, space: 8 } } } : {}),
    }));
  }

  // each heading style, as close as Word paragraphs get to the PDF
  const h = t.heading;
  const headingColor = h === "rule" || h === "bar" ? INK : accent;
  const headingSize = h === "rule" ? 24 : h === "caps" ? 18 : h === "bar" ? 22 : 21;
  const spacing = h === "caps" ? 40 : h === "centered" ? 30 : 16;
  const line6 = (color: string, size: number, space: number) => ({ style: BorderStyle.SINGLE, size, color, space });
  const headingLook = h === "shaded"
    // a light grey bar: shading, padded by borders in the same grey
    ? { shading: { type: ShadingType.CLEAR, color: "auto", fill: SHADE }, border: { top: line6(SHADE, 6, 2), bottom: line6(SHADE, 6, 2), left: line6(SHADE, 6, 5), right: line6(SHADE, 6, 5) }, indent: { left: 110, right: 110 } }
    : h === "bar" ? { border: { left: line6(accent, 24, 6) }, indent: { left: 140 } }
    : h === "caps" ? {}
    : { border: { bottom: line6(h === "rule" ? INK : h === "centered" ? accent : RULE, h === "rule" ? 6 : 4, 2) } };
  for (const sec of l.sections) {
    body.push(new Paragraph({
      children: [run(sec.title.toUpperCase(), { bold: true, size: headingSize, color: headingColor, characterSpacing: spacing })],
      spacing: { before: 260, after: 100, line },
      ...(h === "centered" ? { alignment: AlignmentType.CENTER } : {}),
      ...headingLook,
      keepNext: true,
    }));
    if (sec.kind === "lines") {
      for (const r of sec.lines) body.push(para(runs(r), { line }));
      continue;
    }
    sec.entries.forEach((e, i) => {
      // space between entries comes from the heading line, so there are no blank paragraphs for an ATS to trip on
      if (t.entry === "split") {
        // the dates at the right margin, on a right-aligned tab stop
        const right = e.right ? [new TextRun({ children: [new Tab(), e.right], font: latin, size: 19, color: SUB })] : [];
        body.push(new Paragraph({
          children: [run(e.title, { bold: true }), ...right], tabStops: [{ type: TabStopType.RIGHT, position: textWidth }],
          spacing: { before: i ? 160 : 0, after: 0, line }, keepNext: true,
        }));
        const where = [e.org && run(e.org, { bold: true, color: accent, size: 20 }), e.org && e.place && run(" | ", { color: SUB, size: 20 }), e.place && run(e.place, { color: SUB, size: 20 })].filter(Boolean) as TextRun[];
        if (where.length) body.push(para(where, { after: 20, line }));
        if (e.note) body.push(para([run(e.note, { size: 19, color: SUB })], { after: 20, line }));
      } else {
        body.push(new Paragraph({ children: runs(e.head), spacing: { before: i ? 160 : 0, after: 0, line }, keepNext: true }));
        if (e.meta) body.push(para([run(e.meta, { size: 20, color: SUB })], { after: 20, line }));
      }
      for (const p of e.paras) body.push(para(runs([{ text: p }]), { line }));
      for (const b of e.bullets) {
        // a plain "• " (no tab or Word list numbering), with a hanging indent so wrapped lines line up
        body.push(new Paragraph({
          children: [run("•  ", { color: accent }), run(b)],
          indent: { left: 300, hanging: 220 },
          spacing: { before: 20, after: 0, line },
        }));
      }
    });
  }

  const doc = new Document({
    title, creator: "Track My Roadmap", description: l.label || "CV",
    styles: { default: { document: { run: { font: latin, size: 21, color: INK } } } },
    sections: [{
      properties: { page: { size: PAGE[pageSize], margin: { top: 800, bottom: 800, left: 920, right: 920 } } },
      children: body,
    }],
  });
  return Packer.toBuffer(doc);
}
