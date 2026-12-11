/*
 * Example text for a new CV: a filled-in CV that people replace with their own details, so they see what goes
 * where. Their real name and email are kept. The editor greys out text that is still the example, selects it
 * when clicked so typing replaces it, and warns before a download while any is left.
 *
 * Type-only imports: the unit tests run this file directly with `node --test`.
 */
import type { CvData, TemplateId } from "./schema";

const SUMMARY = "Software engineer with 2+ years of experience building fast, accessible web apps with React, TypeScript and Node.js. I turn rough ideas into clean, well-tested features, and I’m looking for a role where I can grow into full-stack work.";

const WORK: CvData["work"] = [
  {
    position: "Software Engineer", name: "Example Tech Ltd.", location: "Dhaka", startDate: "2023-03", endDate: "",
    highlights: [
      "Built and shipped 12 features for a React and Next.js web app used by 40,000 customers",
      "Cut page load time by 35% by splitting bundles and caching API responses",
      "Wrote unit and end-to-end tests that raised coverage from 45% to 80%",
    ],
  },
  {
    position: "Junior Web Developer", name: "Sample Studio", location: "Remote", startDate: "2021-06", endDate: "2023-02",
    highlights: [
      "Turned Figma designs into responsive pages for 15+ client websites",
      "Set up a shared component library that halved the time to build a new page",
    ],
  },
];

const PROJECTS: CvData["projects"] = [{
  name: "Task tracker app", url: "github.com/yourname/task-tracker",
  description: "A full-stack to-do app with sign-in, built with Next.js, PostgreSQL and Tailwind CSS.",
  highlights: ["Used by 300+ people within a month of launch"],
}];

const EDUCATION: CvData["education"] = [{
  institution: "Your University", studyType: "BSc", area: "Computer Science and Engineering", startDate: "2017", endDate: "2021", score: "CGPA 3.60 / 4.00",
}];

const SKILLS: CvData["skills"] = [
  { name: "Languages", keywords: ["JavaScript", "TypeScript", "Python", "SQL"], source: "user" },
  { name: "Frameworks", keywords: ["React", "Next.js", "Node.js", "Express"], source: "user" },
  { name: "Tools", keywords: ["Git", "Docker", "PostgreSQL", "AWS"], source: "user" },
];

const CERTIFICATES: CvData["certificates"] = [{ name: "AWS Certified Cloud Practitioner", issuer: "Amazon Web Services", date: "2024-05", url: "", source: "user" }];
const LANGUAGES: NonNullable<CvData["languages"]> = [{ language: "Bengali", fluency: "Native" }, { language: "English", fluency: "Fluent" }];
const PHONE = "+880 1XXX-XXXXXX";
const URL = "yourname.dev";
const PROFILES = [{ network: "LinkedIn", url: "linkedin.com/in/yourname" }, { network: "GitHub", url: "github.com/yourname" }];

/** A filled-in example CV with this person's own name and email. */
export function exampleCv(basics: { name?: string; email?: string } = {}, template?: TemplateId): CvData {
  const copy = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
  return {
    ...(template ? { template } : {}),
    basics: {
      name: basics.name ?? "", email: basics.email ?? "", label: "Software Engineer", phone: PHONE,
      location: { city: "Dhaka", country: "Bangladesh" }, url: URL, profiles: copy(PROFILES), summary: SUMMARY,
    },
    work: copy(WORK), education: copy(EDUCATION), skills: copy(SKILLS), projects: copy(PROJECTS),
    certificates: copy(CERTIFICATES), languages: copy(LANGUAGES),
    sectionOrder: ["summary", "skills", "work", "projects", "education", "certificates", "languages"],
  };
}

/* ---------- finding example text that's still there ---------- */

// text that only the example has. Generic values people may well keep (Dhaka, English, "Software Engineer", Git…)
// aren't listed, so they're never flagged.
const EXAMPLE_TEXT = new Set([
  SUMMARY, PHONE, URL, ...PROFILES.map((p) => p.url),
  ...WORK.flatMap((w) => [w.name, ...w.highlights]),
  ...PROJECTS.flatMap((p) => [p.name, p.url ?? "", p.description ?? "", ...(p.highlights ?? [])]),
  EDUCATION[0].institution, CERTIFICATES[0].name,
].filter(Boolean));

/** True when this text is (still) example text. For a list of bullets, when every line is. */
export function isExampleText(value: string | string[] | undefined): boolean {
  const lines = (Array.isArray(value) ? value : (value ?? "").split("\n")).map((x) => x.trim()).filter(Boolean);
  return lines.length > 0 && lines.every((x) => EXAMPLE_TEXT.has(x));
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const isExampleSkill = (s: CvData["skills"][number]) => SKILLS.some((x) => x.name === s.name.trim() && same(x.keywords, s.keywords.map((k) => k.trim())));
const isExampleLanguage = (l: NonNullable<CvData["languages"]>[number]) => LANGUAGES.some((x) => x.language === l.language.trim() && x.fluency === (l.fluency ?? "").trim());

/** How many pieces of example text are left: the summary, a bullet, a contact detail, a whole entry… */
export function exampleCount(d: CvData): number {
  const b = d.basics;
  return [b.summary, b.phone, b.url, ...(b.profiles ?? []).map((p) => p.url)].filter((x) => isExampleText(x)).length
    + d.work.reduce((n, w) => n + (isExampleText(w.name) ? 1 : 0) + w.highlights.filter((h) => isExampleText(h)).length, 0)
    + d.projects.reduce((n, p) => n + [p.name, p.url, p.description].filter((x) => isExampleText(x)).length + (p.highlights ?? []).filter((h) => isExampleText(h)).length, 0)
    + d.education.filter((e) => isExampleText(e.institution)).length
    + d.certificates.filter((c) => isExampleText(c.name)).length;
}

/**
 * The CV without its example text: example entries (a job at the example company, the example project…) are
 * removed, example bullets and contact details emptied, and the example skills and languages dropped if unchanged.
 * Anything the person has written stays.
 */
export function clearExamples(d: CvData): CvData {
  const keep = (v?: string) => (isExampleText(v) ? "" : v);
  return {
    ...d,
    basics: {
      ...d.basics, summary: keep(d.basics.summary), phone: keep(d.basics.phone), url: keep(d.basics.url),
      profiles: (d.basics.profiles ?? []).filter((p) => !isExampleText(p.url)),
    },
    work: d.work.filter((w) => !isExampleText(w.name)).map((w) => ({ ...w, highlights: w.highlights.filter((h) => !isExampleText(h)) })),
    projects: d.projects.filter((p) => !isExampleText(p.name)),
    education: d.education.filter((e) => !isExampleText(e.institution)),
    certificates: d.certificates.filter((c) => !isExampleText(c.name)),
    skills: d.skills.filter((s) => !isExampleSkill(s)),
    languages: (d.languages ?? []).filter((l) => !isExampleLanguage(l)),
  };
}
