import Link from "next/link";
import { getRoadmap, ROADMAPS } from "@/content/roadmaps";
import { Arrow, Wordmark } from "@/components/icons";
import { TOOLS } from "@/lib/tools/registry";

/*
 * Site footer: the logo, a one-line pitch and a few numbers, then link columns (the site's parts, popular roadmaps,
 * popular tools, help), then credits. `note` adds a page-specific line (e.g. "Your habits save automatically.").
 * A server component: the roadmap and tool lists stay on the server.
 */

/** the roadmaps and tools listed, by slug (any that no longer exist are skipped) */
const POPULAR_ROADMAPS = ["software-engineer", "frontend", "backend", "ai-engineer", "python"];
const POPULAR_TOOLS = ["photo-signature-resizer", "compress-pdf", "merge-pdf", "bijoy-unicode-converter"];

type FooterItem = { href: string; label: string; more?: boolean };

const COLUMNS: { title: string; items: FooterItem[] }[] = [
  {
    title: "Learn",
    items: [
      { href: "/roadmaps", label: "Roadmaps" },
      { href: "/habits", label: "Habit tracker" },
      { href: "/ai", label: "AI Tutor" },
      { href: "/cv", label: "CV builder" },
    ],
  },
  {
    title: "Popular roadmaps",
    items: [
      ...POPULAR_ROADMAPS.flatMap((slug) => {
        const r = getRoadmap(slug);
        return r ? [{ href: `/roadmaps/${slug}`, label: r.def.title }] : [];
      }),
      { href: "/roadmaps", label: `All ${ROADMAPS.length} roadmaps`, more: true },
    ],
  },
  {
    title: "Free tools",
    items: [
      ...POPULAR_TOOLS.flatMap((slug) => {
        const t = TOOLS.find((x) => x.slug === slug);
        return t ? [{ href: `/tools/${slug}`, label: t.name }] : [];
      }),
      { href: "/tools", label: `All ${TOOLS.length} tools`, more: true },
    ],
  },
  {
    title: "Help",
    items: [
      // opens the feedback form (any "#feedback" link does)
      { href: "#feedback", label: "Send feedback" },
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
    ],
  },
];

const FACTS = [`${ROADMAPS.length} roadmaps`, `${TOOLS.length} free tools`, "Free to use"];

export function SiteFooter({ note }: { note?: string }) {
  return (
    <footer className="relative mt-20 bg-black text-[.92rem] text-white">
      {/* the top edge: a thin route line in the brand's colours */}
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,#FF5A00,#7C95FF_50%,#43D399)] opacity-70"
      />
      <div className="wrap pt-14 pb-8 sm:pt-16">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.1fr)] lg:gap-16">
          <div className="grid content-start gap-5">
            <Link href="/" aria-label="Track My Roadmap, home" className="w-fit">
              <Wordmark height={42} onDark />
            </Link>
            <p className="m-0 max-w-[36ch] leading-relaxed text-white/60">
              Clear roadmaps and simple daily habits to help you build a career, one step at a time.
            </p>
            <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
              {FACTS.map((f) => (
                <li
                  key={f}
                  className="rounded-full border border-white/10 bg-white/[.04] px-3 py-1 text-[.78rem] font-semibold text-white/70"
                >
                  {f}
                </li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4">
            {COLUMNS.map((col) => (
              <nav key={col.title} aria-label={col.title} className="grid content-start gap-4">
                <span className="font-mono text-[.72rem] font-semibold tracking-[.16em] text-white/40 uppercase">
                  {col.title}
                </span>
                <ul className="m-0 grid list-none gap-2.5 p-0">
                  {col.items.map((item) => (
                    <li key={item.href + item.label}>
                      <FooterLink {...item} />
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        {/* the credits sit on the left: the floating AI Tutor button stays bottom-right on every page, and on
            phones the right padding keeps wrapped credits out from under it */}
        <div className="mt-12 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-white/10 pt-6 pr-16 text-[.82rem] text-white/45 sm:pr-0">
          <span>© 2026 Track My Roadmap</span>
          <span aria-hidden="true" className="max-sm:hidden">·</span>
          <span>
            Made by{" "}
            <a
              href="https://www.nasiruddin.net/"
              target="_blank"
              rel="noopener"
              className="font-semibold text-white/80 underline-offset-4 transition hover:text-white hover:underline"
            >
              Nasir Uddin
            </a>
          </span>
        </div>
        {note && <p className="m-0 mt-3 text-[.78rem] text-white/40">{note}</p>}
      </div>
    </footer>
  );
}

function FooterLink({ href, label, more }: FooterItem) {
  const className =
    "group inline-flex items-center gap-1.5 leading-snug transition-colors " +
    (more ? "font-semibold text-[#FF8A4C] hover:text-[#FFB27F]" : "text-white/65 hover:text-white");
  const inner = (
    <>
      {label}
      {/* an arrow slides in on hover (always shown on the "All …" links) */}
      <span
        aria-hidden="true"
        className={
          "transition duration-200 " +
          (more
            ? "group-hover:translate-x-0.5"
            : "-translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-100")
        }
      >
        <Arrow size={13} />
      </span>
    </>
  );
  return href.startsWith("#") ? (
    <a href={href} className={className}>
      {inner}
    </a>
  ) : (
    <Link href={href} className={className}>
      {inner}
    </Link>
  );
}
