/*
 * The CV designs people can pick from. Each is a small set of choices (columns, type, colour, header and heading
 * style) that the three renderers read: the on-screen sheet (components/cv/CvSheet.tsx), the PDF (lib/cv/pdf.tsx)
 * and the Word file (lib/cv/docx.ts). The words and their order always come from layoutCv() (lib/cv/format.ts),
 * so every design says exactly the same thing; only the look changes.
 *
 * Type-only imports: the unit tests run this file directly with `node --test`.
 */
import type { SectionKey, TemplateId } from "./schema";

export type CvTemplate = {
  id: TemplateId;
  name: string;
  blurb: string;
  /** 1: everything top to bottom, the most reliable for job sites. 2: contact, skills and more in a side column. */
  columns: 1 | 2;
  serif: boolean;
  /** "#rrggbb", dark enough for small text on white (and white text on it) */
  accent: string;
  /**
   * plain: name on the left. band: name on a coloured band. centered: everything centred. rule: a thick line under it.
   * topbar: a coloured strip across the top of the page, then the name on the left.
   */
  header: "plain" | "band" | "centered" | "rule" | "topbar";
  /**
   * rule: black, underlined. accent: coloured, underlined. centered: centred between two lines. gutter: in a left
   * margin. caps: small, spaced-out coloured capitals, no line. shaded: on a light grey bar. bar: black, after a
   * coloured marker. line: coloured, followed by a thin line to the right edge.
   */
  heading: "rule" | "accent" | "centered" | "gutter" | "caps" | "shaded" | "bar" | "line";
  /**
   * Two-column designs. accent (the default): a coloured column on the left with white text. light: a light grey
   * column on the left. right: no background, on the right, under a full-width summary, with skills as tags.
   */
  side?: "accent" | "light" | "right";
  /** stacked (the default): "Title — Company", then the dates. split: the dates on the right of the title, then the company in colour. */
  entry?: "stacked" | "split";
};

// gallery order: Pro first, then the one-column designs from plainest to boldest, then the other two-column ones
export const TEMPLATES: CvTemplate[] = [
  { id: "pro", name: "Pro", blurb: "Experience on the left and skills as tags on the right, with dates beside each job. Some job sites read two columns less well.", columns: 2, serif: false, accent: "#1d5fa8", header: "rule", heading: "line", side: "right", entry: "split" },
  { id: "classic", name: "Classic", blurb: "Black and white in one column. The safest choice for any job site.", columns: 1, serif: false, accent: "#111111", header: "plain", heading: "rule" },
  { id: "professional", name: "Professional", blurb: "Section titles on light grey bars and dates on the right, so every part is quick to find.", columns: 1, serif: false, accent: "#1f2937", header: "rule", heading: "shaded", entry: "split" },
  { id: "minimal", name: "Minimal", blurb: "Plenty of white space and small slate-grey section titles.", columns: 1, serif: false, accent: "#475569", header: "plain", heading: "caps" },
  { id: "modern", name: "Modern", blurb: "Your name on a navy band, with blue section titles.", columns: 1, serif: false, accent: "#1e3a5f", header: "band", heading: "accent" },
  { id: "corporate", name: "Corporate", blurb: "A blue strip across the top of the page, blue section titles and dates on the right.", columns: 1, serif: false, accent: "#1d4ed8", header: "topbar", heading: "accent", entry: "split" },
  { id: "executive", name: "Executive", blurb: "Section titles in the left margin, with orange accents.", columns: 1, serif: false, accent: "#b4471b", header: "rule", heading: "gutter" },
  { id: "academic", name: "Academic", blurb: "A traditional serif layout with a centred name, common in academia, law and finance.", columns: 1, serif: true, accent: "#111111", header: "centered", heading: "rule" },
  { id: "elegant", name: "Elegant", blurb: "A serif type, a centred heading and deep red accents.", columns: 1, serif: true, accent: "#8a2c2c", header: "centered", heading: "centered" },
  { id: "bold", name: "Bold", blurb: "A green marker before each section title, for a confident look.", columns: 1, serif: false, accent: "#166534", header: "rule", heading: "bar" },
  { id: "creative", name: "Creative", blurb: "Your name on a deep purple band, with a marker before each section title.", columns: 1, serif: false, accent: "#4c1d95", header: "band", heading: "bar" },
  { id: "sidebar", name: "Sidebar", blurb: "Contact, skills and languages in a teal side column. Some job sites read two columns less well.", columns: 2, serif: false, accent: "#0f4c4a", header: "plain", heading: "accent" },
  { id: "clean", name: "Clean", blurb: "Contact, skills and languages in a light grey side column. Some job sites read two columns less well.", columns: 2, serif: false, accent: "#2b5c8a", header: "plain", heading: "caps", side: "light" },
];

/** The design with this id; Classic for a CV with no design saved (or one we no longer have), whatever comes first in the gallery. */
export const templateOf = (id?: string): CvTemplate => TEMPLATES.find((t) => t.id === id) ?? TEMPLATES.find((t) => t.id === "classic")!;

/** In a two-column design, these sections go in the side column (after the contact details); the rest in the main one. */
export const SIDE_SECTIONS: readonly SectionKey[] = ["skills", "certificates", "languages"];

/** Grey for dates and contact details, and the light line under headings. */
export const SUB = "#444444";
export const RULE = "#d5dae1";
/** The light grey behind "shaded" headings, and the light side column. */
export const SHADE = "#eef1f5";
/** Behind each skill tag in the "right" side column. */
export const TAG = "#e8eef6";
