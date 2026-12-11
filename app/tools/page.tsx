import type { Metadata } from "next";
import Link from "next/link";
import { Megaphone } from "@/components/animate-ui/icons/megaphone";
import { PencilRuler } from "@/components/animate-ui/icons/pencil-ruler";
import { Plus } from "@/components/animate-ui/icons/plus";
import { ShieldCheck } from "@/components/animate-ui/icons/shield-check";
import { Smartphone } from "@/components/animate-ui/icons/smartphone";
import { Sparkles } from "@/components/animate-ui/icons/sparkles";
import { Arrow } from "@/components/icons";
import { SiteFooter } from "@/components/SiteFooter";
import { ToolsExplorer, type ExplorerTool } from "@/components/tools/ToolsExplorer";
import { pageMeta } from "@/lib/site";
import { AnimateIcon } from "@/components/animate-ui/AnimateIcon";
import { POPULAR_TOOLS, TOOL_GROUPS, TOOLS } from "@/lib/tools/registry";

export const metadata: Metadata = {
  ...pageMeta(
    "Free Online Tools: Photo Resizer, PDF Tools, Letters and Bijoy to Unicode",
    "Free tools for everyday paperwork in Bangladesh: resize photos and signatures for job and admission forms, compress images to 100 KB, merge, split and compress PDFs, write applications and cover letters, and convert Bijoy to Unicode. No sign-up, and files stay on your device.",
    "/tools",
  ),
  keywords: ["free online tools", "photo resizer", "signature resizer", "compress image to 100kb", "merge pdf", "compress pdf", "leave application", "cover letter", "bijoy to unicode", "ছবি রিসাইজ", "পিডিএফ টুল", "বিজয় থেকে ইউনিকোড"],
};

// tools from the registry, plus the CV builder, which people look for here too
const LIST: ExplorerTool[] = [
  ...TOOLS.map((t) => ({
    slug: t.slug, name: t.name, summary: t.summary, bn: t.bn, group: t.group,
    badge: t.onDevice === false ? "AI · sign-in" : undefined,
  })),
  {
    slug: "cv-builder", href: "/cv", name: "CV builder", group: "templates", badge: "Sign-in",
    summary: "An ATS-friendly CV in English or Bangla, as PDF or Word.", bn: "বাংলা বা ইংরেজিতে সিভি তৈরি করুন",
  },
];

/* The questions, each with an icon and a colour ("r g b"). The first one starts open. */
const FAQ: { q: string; a: React.ReactNode; Icon: React.ComponentType<{ size?: number; strokeWidth?: number }>; tint: string }[] = [
  {
    q: "Are these tools really free?",
    a: "Yes. There’s no sign-up, no watermark and no limit on how often you use them. Signing in (free) only lets you work on more than 10 files at once, and turns on the AI note reader and the CV builder.",
    Icon: Sparkles, tint: "255 90 0",
  },
  {
    q: "Are my files uploaded anywhere?",
    a: "No. Every tool except the AI note reader works inside your browser, on your own phone or computer, so photos, certificates and PDFs never reach our server. That also makes them fast on slow connections.",
    Icon: ShieldCheck, tint: "67 211 153",
  },
  {
    q: "Do they work on a phone?",
    a: "Yes. Open them in Chrome or Safari on your phone. You can pick photos from your gallery or take one with the camera.",
    Icon: Smartphone, tint: "124 149 255",
  },
  {
    q: "Which photo size does my form need?",
    a: <>Most government job forms on Teletalk want a 300 × 300 photo under 100 KB and a 300 × 80 signature under 60 KB. Check your circular, then use the <Link href="/tools/photo-signature-resizer" className="font-semibold text-route hover:underline">photo and signature resizer</Link>; it has the common sizes built in and a custom size for the rest.</>,
    Icon: PencilRuler, tint: "242 164 98",
  },
];

/*
 * An answer slides open (and fades in) where the browser can animate a <details> opening; elsewhere it just
 * opens. Nothing moves with reduced motion. The same as the home page's questions.
 */
const FAQ_OPENING =
  "[interpolate-size:allow-keywords] [&::details-content]:h-0 [&::details-content]:overflow-hidden [&::details-content]:opacity-0 open:[&::details-content]:h-auto open:[&::details-content]:opacity-100 motion-safe:[&::details-content]:transition-[height,opacity,content-visibility] motion-safe:[&::details-content]:duration-300 motion-safe:[&::details-content]:ease-out motion-safe:[&::details-content]:[transition-behavior:allow-discrete]";

/** Every free tool: a search box first, then the tools by what they're for. Public; no sign-in. */
export default function ToolsPage() {
  return (
    <>
      <div className="wrap">
        <header className="grid justify-items-center pt-12 pb-10 text-center sm:pt-16 sm:pb-14">
          <h1 className="my-0 font-display text-[clamp(2.1rem,5.2vw,3.8rem)] leading-[1.05] font-bold tracking-[-.035em] text-balance">
            Free tools for <span className="text-highlight">everyday paperwork</span>
          </h1>
        </header>

        <ToolsExplorer tools={LIST} groups={TOOL_GROUPS} popular={POPULAR_TOOLS} />

        {/* questions (one open at a time), and beside them a way to ask for a tool we don't have */}
        <section aria-labelledby="faqH" className="mt-24 grid gap-10 lg:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)] lg:gap-16">
          <div className="contents lg:sticky lg:top-28 lg:grid lg:content-start lg:gap-8 lg:self-start">
            <div className="grid gap-3">
              <span className="eyebrow">Questions</span>
              <h2 id="faqH" className="my-0 font-display text-[clamp(1.8rem,3.6vw,2.4rem)] leading-[1.08] font-bold tracking-[-.03em]">Good to know</h2>
              <p className="my-0 max-w-[40ch] text-[1.02rem] leading-relaxed text-muted">What people ask before they trust a tool with their files.</p>
            </div>
            <div className="grid gap-4 rounded-[20px] border border-line bg-surface/40 p-5 max-lg:order-last sm:p-6">
              <div className="grid gap-1.5">
                <b className="font-display text-[1.1rem]">Missing a tool?</b>
                <p className="m-0 text-[.95rem] leading-relaxed text-muted">Tell us what you need to get done, and we’ll look at adding it.</p>
              </div>
              <AnimateIcon animateOnHover className="inline-flex">
                {/* opens the feedback form (any "#feedback" link does) */}
                <a href="#feedback" className="inline-flex min-h-11 w-fit items-center gap-2 rounded-[12px] bg-route-soft px-4 text-[.95rem] font-semibold text-route transition-colors hover:bg-route hover:text-bg">
                  <Megaphone size={16} aria-hidden="true" />
                  Suggest a tool
                </a>
              </AnimateIcon>
            </div>
          </div>
          <div className="grid content-start gap-3">
            {FAQ.map(({ q, a, Icon, tint }, i) => (
              <details key={q} name="tools-faq" open={i === 0} style={{ "--tint": tint } as React.CSSProperties}
                className={"group rounded-[18px] border border-line bg-surface/40 transition-colors duration-300 hover:border-muted/40 open:border-[rgb(var(--tint)/.5)] open:bg-[rgb(var(--tint)/.05)] " + FAQ_OPENING}>
                <AnimateIcon animateOnHover asChild>
                  <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3.5 rounded-[18px] px-4 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--tint))] sm:gap-4 sm:px-5 [&::-webkit-details-marker]:hidden">
                    <span aria-hidden="true" className="grid size-10 flex-none place-items-center rounded-[12px] bg-[rgb(var(--tint)/.14)] text-[rgb(var(--tint))]">
                      <Icon size={18} strokeWidth={2} />
                    </span>
                    <span className="min-w-0 flex-1 font-display text-[1.05rem] leading-snug font-semibold sm:text-[1.1rem]">{q}</span>
                    <span aria-hidden="true" className="grid size-8 flex-none place-items-center rounded-full bg-sunk text-muted transition duration-300 group-open:rotate-45 group-open:bg-[rgb(var(--tint))] group-open:text-bg">
                      <Plus size={14} strokeWidth={2.6} />
                    </span>
                  </summary>
                </AnimateIcon>
                {/* lined up under the question, past its icon */}
                <p className="m-0 max-w-[62ch] pr-5 pb-5 pl-4 leading-relaxed text-muted sm:pl-[4.75rem]">{a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* a way on to the roadmaps, for anyone here who's also learning */}
        <section aria-labelledby="learnH"
          className="mt-20 grid grid-cols-[minmax(0,1fr)] items-center gap-5 rounded-[24px] border border-route/25 bg-band bg-[linear-gradient(150deg,rgba(124,149,255,.10),transparent_55%)] p-6 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-6 sm:p-8">
          <span aria-hidden="true" className="grid size-12 place-items-center rounded-[14px] bg-route-soft text-route">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="6" cy="19" r="3" /><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15" /><circle cx="18" cy="5" r="3" /></svg>
          </span>
          <div className="grid gap-1">
            <h2 id="learnH" className="my-0 font-display text-[1.35rem] font-bold tracking-[-.02em]">Learning a tech skill too?</h2>
            <p className="m-0 text-muted">Follow a free, step-by-step roadmap and tick off each topic as you learn it.</p>
          </div>
          <Link href="/roadmaps" className="btn primary w-fit">Browse roadmaps <Arrow /></Link>
        </section>
      </div>
      <SiteFooter />
    </>
  );
}
