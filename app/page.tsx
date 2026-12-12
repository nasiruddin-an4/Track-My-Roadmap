import Link from "next/link";
import { CountUp } from "@/components/home/CountUp";
import { FinalArt } from "@/components/home/FinalArt";
import {
  CreatorFeatures,
  CreatorLoop,
  CreatorScene,
} from "@/components/home/CreatorScene";
import { HabitFeatures, HabitLoop, HabitScene } from "@/components/home/HabitScene";
import { HowSteps } from "@/components/home/HowSteps";
import { HeroBackdrop } from "@/components/home/HeroArt";
import { LegacyRedirect } from "@/components/home/LegacyRedirect";
import { RoadmapFinder } from "@/components/home/RoadmapFinder";
import { TryGoals, TryIt, TryItDemo } from "@/components/home/TryItDemo";
import { Arrow } from "@/components/icons";
import { SiteFooter } from "@/components/SiteFooter";
import { AnimateIcon } from "@/components/animate-ui/AnimateIcon";
import { ArrowRight } from "@/components/animate-ui/icons/arrow-right";
import { Calendar } from "@/components/animate-ui/icons/calendar";
import { Check } from "@/components/animate-ui/icons/check";
import { CloudUpload } from "@/components/animate-ui/icons/cloud-upload";
import { Compass } from "@/components/animate-ui/icons/compass";
import { FileText } from "@/components/animate-ui/icons/file-text";
import { Flame } from "@/components/animate-ui/icons/flame";
import { Megaphone } from "@/components/animate-ui/icons/megaphone";
import { PencilRuler } from "@/components/animate-ui/icons/pencil-ruler";
import { Plus } from "@/components/animate-ui/icons/plus";
import { Shrink } from "@/components/animate-ui/icons/shrink";
import { Smartphone } from "@/components/animate-ui/icons/smartphone";
import { Sparkles } from "@/components/animate-ui/icons/sparkles";
import { User } from "@/components/animate-ui/icons/user";
import {
  FEATURED_ROADMAP_SLUGS,
  getRoadmap,
  ROADMAPS,
} from "@/content/roadmaps";
import { roadmapCover } from "@/lib/roadmapCovers";
import { topicCount } from "@/lib/roadmap";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { getTool, TOOLS } from "@/lib/tools/registry";

const WEBSITE_SCHEMA = [
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: `${SITE_URL}/`,
    description:
      "Free tech career roadmaps, topic-by-topic progress tracking, and daily habit tools.",
  },
  {
    // add the site's social profiles to `sameAs` once they exist (Facebook page, LinkedIn, YouTube)
    "@context": "https://schema.org",
    "@type": "Organization",
    name: SITE_NAME,
    url: `${SITE_URL}/`,
    logo: `${SITE_URL}/brand/icon-560.png`,
  },
  {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: SITE_NAME,
    url: `${SITE_URL}/`,
    applicationCategory: "EducationalApplication",
    operatingSystem: "Web",
    description: "Free tech career roadmaps with topic-by-topic progress tracking, a daily habit tracker, certificates and an AI tutor.",
    offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
  },
];

/* The playable demo uses the first topics of the Software Engineer roadmap (with a fallback if it moves). */
const DEMO_SLUG = "software-engineer";
const demoRoadmap = getRoadmap(DEMO_SLUG);
const demoCard =
  demoRoadmap?.numbered[0]?.cards.find((c) => c.rows.length >= 5) ?? null;
const DEMO = {
  roadmap: demoRoadmap?.def.title ?? "Software Engineer",
  card: demoCard?.title ?? "Programming basics",
  topics: demoCard?.rows.slice(0, 6).map((r) => r.name) ?? [
    "Variables",
    "Data types",
    "Operators",
    "Conditions",
    "Loops",
    "Functions",
  ],
  phases: demoRoadmap?.numbered.slice(0, 4).map((p) => p.short) ?? [
    "Fundamentals",
    "CS basics",
    "Version control",
    "Web basics",
  ],
};

const TOTAL_TOPICS = ROADMAPS.reduce((n, r) => n + topicCount(r), 0);
/* The numbers band: each number counts up when it scrolls into view. */
const STATS: {
  value: number;
  suffix?: string;
  /** the small coloured label on top of the card */
  tag: string;
  label: string;
  detail: string;
  /** the card's colour, "r g b" */
  tint: string;
}[] = [
  {
    tag: "Roadmaps",
    tint: "124 149 255",
    value: ROADMAPS.length,
    label: "career and skill roadmaps",
    detail: "Frontend, backend, AI, DevOps and more.",
  },
  {
    tag: "Topics",
    tint: "67 211 153",
    value: Math.floor(TOTAL_TOPICS / 100) * 100,
    suffix: "+",
    label: "topics, in the right order",
    detail: "Tick each one off as you learn it.",
  },
  {
    tag: "Free tools",
    tint: "242 164 98",
    value: TOOLS.length,
    label: "free tools for forms and PDFs",
    detail: "Photos, PDFs, letters and Bangla text.",
  },
  {
    tag: "Cost",
    tint: "255 90 0",
    value: 100,
    suffix: "%",
    label: "free, no hidden costs",
    detail: "Every roadmap, tool and the habit tracker.",
  },
];

/* The questions, each with an icon and a colour ("r g b"). The first one starts open. */
/* the reassurance under the final call's buttons */
const FINAL_POINTS = ["Free to use", "Sign in with Google", "Works on any phone"];

const FAQ: {
  q: string;
  a: React.ReactNode;
  /** the answer as plain text, for the FAQ structured data, when `a` has links or markup */
  plain?: string;
  /** an animated icon; it plays when the question is hovered */
  Icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
  tint: string;
}[] = [
  {
    q: "Is it free?",
    a: "Yes. Every roadmap, the habit tracker and the tools are free to use.",
    Icon: Sparkles,
    tint: "255 90 0",
  },
  {
    q: "Do I need an account?",
    a: "You can read every roadmap without one. To track your progress, sign in with Google. It’s free, and your progress is then saved to your account.",
    Icon: User,
    tint: "124 149 255",
  },
  {
    q: "I’m a complete beginner. Where do I start?",
    a: (
      <>
        Start with the Software Engineer or Frontend Developer roadmap. Both
        begin from zero. Not sure which suits you?{" "}
        <Link href="/ai" className="font-semibold text-route hover:underline">
          Ask the AI Tutor
        </Link>{" "}
        and it will suggest one.
      </>
    ),
    plain: "Start with the Software Engineer or Frontend Developer roadmap. Both begin from zero. Not sure which suits you? Ask the AI Tutor and it will suggest one.",
    Icon: Compass,
    tint: "67 211 153",
  },
  {
    q: "Where is my progress saved?",
    a: "In your Google-linked account, so it’s the same on every device you sign in on. Only you can see it.",
    Icon: CloudUpload,
    tint: "174 155 255",
  },
  {
    q: "Who writes the roadmaps?",
    a: (
      <>
        The Software Engineer roadmap is based on the 2026–2030 Software
        Engineering roadmap by Ittahaduzzaman Akash. More roadmaps are on
        the way, and soon teachers will be able to publish their own.
      </>
    ),
    plain: "The Software Engineer roadmap is based on the 2026–2030 Software Engineering roadmap by Ittahaduzzaman Akash. More roadmaps are on the way, and soon teachers will be able to publish their own.",
    Icon: PencilRuler,
    tint: "242 164 98",
  },
  {
    q: "Can I use it on my phone?",
    a: "Yes. It works in any phone browser. For Google sign-in, open the link in Chrome or Safari rather than inside an app like Messenger.",
    Icon: Smartphone,
    tint: "124 149 255",
  },
];

/* The same questions as structured data, so search and AI answers can quote them. */
const FAQ_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ.map((f) => ({
    "@type": "Question",
    name: f.q,
    acceptedAnswer: { "@type": "Answer", text: typeof f.a === "string" ? f.a : f.plain ?? "" },
  })),
};

/*
 * An FAQ answer slides open (and fades in) where the browser can animate a <details> opening; elsewhere it just
 * opens. Nothing moves with reduced motion.
 */
const FAQ_OPENING =
  "[interpolate-size:allow-keywords] [&::details-content]:h-0 [&::details-content]:overflow-hidden [&::details-content]:opacity-0 open:[&::details-content]:h-auto open:[&::details-content]:opacity-100 motion-safe:[&::details-content]:transition-[height,opacity,content-visibility] motion-safe:[&::details-content]:duration-300 motion-safe:[&::details-content]:ease-out motion-safe:[&::details-content]:[transition-behavior:allow-discrete]";

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify([...WEBSITE_SCHEMA, FAQ_SCHEMA]).replace(/</g, "\\u003c"),
        }}
      />
      <LegacyRedirect />

      {/* hero */}
      <section className="relative isolate overflow-hidden">
        <HeroBackdrop />
        <div className="wrap grid grid-cols-[minmax(0,1fr)] items-center gap-14 pt-16 pb-[68vw] sm:pt-20 md:pb-24 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:pt-28 lg:pb-36">
          <div className="grid gap-7">
            <h1 className="m-0 font-display text-[clamp(2.5rem,5.2vw,4.1rem)] leading-[1.06] font-bold tracking-[-.035em]">
              <span className="block text-balance xl:whitespace-nowrap">
                Know what to learn next.
              </span>{" "}
              <span className="block text-balance text-highlight xl:whitespace-nowrap">
                Show up every day.
              </span>
            </h1>
            <p className="m-0 max-w-[46ch] text-[clamp(1.08rem,1.6vw,1.3rem)] leading-relaxed text-muted">
              Follow a step-by-step roadmap for your tech career, tick off every
              topic as you learn it, and keep the daily habits that get you
              there. Free, and saved to your Google account.
            </p>
            <div className="grid gap-3 pt-1 sm:flex sm:flex-wrap">
              {/* hover: a shine sweeps across, the button lifts and the arrow slides on (no movement with reduced motion) */}
              <Link
                href="#roadmaps"
                className="btn primary group relative overflow-hidden !min-h-14 !rounded-[14px] !px-7 !text-[1.05rem] transition duration-300 hover:shadow-[0_12px_32px_rgba(124,149,255,.4)] motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 -left-2/3 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/45 to-transparent opacity-0 group-hover:opacity-100 motion-safe:transition-transform motion-safe:duration-700 motion-safe:ease-out motion-safe:group-hover:translate-x-[320%]"
                />
                <span className="relative">Choose a roadmap</span>
                <span className="relative motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-hover:translate-x-1">
                  <Arrow size={18} />
                </span>
              </Link>
              {/* hover: the calendar rolls a little (with a bounce), the button lifts and lights up */}
              <Link
                href="/habits"
                prefetch
                className="btn group !min-h-14 !rounded-[14px] !border-muted/50 !bg-transparent !px-6 !text-[1.05rem] transition duration-300 hover:!border-ink hover:!bg-white/[.05] motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0"
              >
                <span className="grid place-items-center motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-[cubic-bezier(.34,1.56,.64,1)] motion-safe:group-hover:-rotate-12 motion-safe:group-hover:scale-115 group-hover:text-[#FF5A00]">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <rect x="3.5" y="5" width="17" height="15.5" rx="3" />
                    <path d="M3.5 10h17M8.5 3v4M15.5 3v4" />
                    <rect x="7.5" y="13" width="3" height="3" rx=".6" />
                  </svg>
                </span>
                Start the habit tracker
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* roadmaps */}
      <section
        id="roadmaps"
        aria-labelledby="mapsH"
        className="scroll-mt-16 pt-12 pb-20 sm:pt-16 sm:pb-28"
      >
        <div className="wrap">
          <SectionHead
            center
            eyebrow=""
            id="mapsH"
            title="What do you want to become?"
            sub="Pick a career path to go from zero to job-ready, or a skill roadmap to learn one tool well. Not sure? Start with a featured one."
          />
          <div className="mt-10">
            <RoadmapFinder
              roadmaps={ROADMAPS.map((roadmap) => ({
                slug: roadmap.def.slug,
                title: roadmap.def.title,
                tagline: roadmap.def.tagline,
                category: roadmap.def.category,
                level: roadmap.def.level,
                phases: roadmap.numbered.length,
                topics: topicCount(roadmap),
                featured: FEATURED_ROADMAP_SLUGS.includes(roadmap.def.slug),
                cover: roadmapCover(roadmap.def.slug, roadmap.def.category),
              }))}
            />
          </div>
        </div>
      </section>

      {/* more help: AI Tutor, CV builder, free tools, letters */}
      <section aria-labelledby="moreH" className="wrap pb-20 sm:pb-28">
        <SectionHead
          center
          wide
          eyebrow="More free help"
          id="moreH"
          title="Everything for your journey, in one place"
          sub="From choosing a path to sending your first job application."
        />
        <ul className="m-0 mt-12 grid list-none gap-4 p-0 sm:grid-cols-2 xl:grid-cols-4">
          {HELP_CARDS.map((card) => (
            <HelpCard key={card.title} {...card} />
          ))}
        </ul>
      </section>

      {/* habits: a daily routine, with a still picture of the tracker */}
      {/* a full-width band with a light green tint; the numbers band below starts where it ends */}
      <section
        aria-labelledby="habitH"
        className="border-t border-line bg-[color-mix(in_oklab,var(--done)_7%,var(--bg))] py-20 sm:py-28"
      >
        {/* the feature cards light up in step with the tracker picture, which plays on a loop */}
        <HabitLoop className="wrap grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14">
          <div className="grid content-center gap-6">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-done-soft px-3 py-1 text-[.8rem] font-semibold text-done ring-1 ring-done/30">
              <Flame size={14} strokeWidth={2.2} aria-hidden="true" />
              Habit tracker
            </span>
            <h2
              id="habitH"
              className="m-0 max-w-[15ch] font-display text-[clamp(2rem,4.2vw,3rem)] leading-[1.04] font-bold tracking-[-.035em] text-balance"
            >
              A little every day{" "}
              <span className="text-done">beats a lot once.</span>
            </h2>
            <p className="m-0 max-w-[46ch] text-[1.05rem] leading-relaxed text-muted text-pretty">
              Most people don’t quit because learning is hard. They quit because
              they skip a few days. Build the daily routine that keeps you
              going.
            </p>
            <HabitFeatures />
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              {/* a wrapper span, not asChild: asChild drops a link it receives as a not-yet-loaded server element */}
              <AnimateIcon animateOnHover className="inline-flex">
                <Link
                  href="/habits"
                  prefetch
                  className="inline-flex min-h-12 items-center gap-2 rounded-[12px] bg-done px-6 font-semibold text-bg transition hover:-translate-y-0.5"
                >
                  Start the habit tracker{" "}
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </AnimateIcon>
              <span className="text-[.9rem] text-muted">
                Free, and synced to your Google account
              </span>
            </div>
          </div>
          <HabitScene />
        </HabitLoop>
      </section>

      {/* numbers: what's here, at a glance */}
      <section
        aria-label="Track My Roadmap in numbers"
        className="bg-band"
      >
        <ul className="wrap my-0 grid list-none grid-cols-2 gap-3 py-10 sm:gap-4 sm:py-14 lg:grid-cols-4">
          {STATS.map(({ value, suffix, tag, label, detail, tint }) => (
            <li
              key={label}
              style={
                {
                  "--tint": tint,
                  background: `linear-gradient(150deg, rgb(${tint} / .09), transparent 42%), rgb(15 23 42 / .4)`,
                } as React.CSSProperties
              }
              className="relative grid content-start gap-4 rounded-[20px] border border-line p-4 transition-colors duration-300 hover:border-[rgb(var(--tint)/.55)] sm:p-6"
            >
              <span className="font-mono text-[.72rem] font-semibold tracking-[.12em] text-[rgb(var(--tint))] uppercase">
                {tag}
              </span>
              {/* the coloured mark beside the number */}
              <span className="flex items-stretch gap-3">
                <span aria-hidden="true" className="w-[3px] flex-none rounded-full bg-[rgb(var(--tint))]" />
                <b className="font-display text-[clamp(2.2rem,4.4vw,3rem)] leading-[.95] font-bold tracking-[-.04em]">
                  <CountUp
                    value={value}
                    suffix={suffix}
                    suffixClassName="ml-0.5 text-[.6em] align-[.42em] text-[rgb(var(--tint))]"
                  />
                </b>
              </span>
              <span className="grid gap-1">
                <span className="text-[.98rem] leading-snug font-semibold">
                  {label}
                </span>
                <span className="text-[.85rem] leading-snug text-muted">
                  {detail}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* how it works: three steps on a route, each with a little picture that plays in turn */}
      <section aria-labelledby="howH" className="wrap py-20 sm:py-28">
        <SectionHead
          center
          wide
          eyebrow="How it works"
          id="howH"
          title="Learning made simple, in 3 steps"
          sub="No guesswork about what to study or in which order. Just follow the route."
        />
        <HowSteps
          more={ROADMAPS.length - 3}
          phase={DEMO.card}
          topics={DEMO.topics}
        />
      </section>

      {/* try it: a playable mini tracker, and three things to try that tick themselves off as you play */}
      <section
        aria-labelledby="tryH"
        className="border-y border-line bg-band py-20 sm:py-28"
      >
        <TryIt
          topics={DEMO.topics}
          className="wrap grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-x-16"
        >
          {/* wide screens: this column on the left, the demo on the right, both from the top (so nothing jumps
              when the demo grows on finishing). Phones: one column, in the order words, things to try, the demo,
              then the button */}
          <div className="contents lg:grid lg:gap-8">
            <div className="grid gap-5">
              <span className="w-fit rounded-full bg-[rgba(255,90,0,.14)] px-3 py-1 text-[.8rem] font-semibold text-[#FF8A4C] ring-1 ring-highlight/30">
                Try it now · no sign-up
              </span>
              <h2
                id="tryH"
                className="m-0 max-w-[16ch] font-display text-[clamp(2rem,4.6vw,3.1rem)] leading-[1.04] font-bold tracking-[-.035em] text-balance"
              >
                Tick a topic.{" "}
                <span className="text-highlight">Watch your progress grow.</span>
              </h2>
              <p className="m-0 max-w-[46ch] text-[1.08rem] leading-relaxed text-muted">
                This is exactly how tracking works, with real topics from the{" "}
                {DEMO.roadmap} roadmap. Play with it and see how far you get.
              </p>
            </div>
            <TryGoals />
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3 max-lg:order-last">
              <AnimateIcon animateOnHover className="inline-flex">
                <Link
                  href={`/roadmaps/${DEMO_SLUG}`}
                  className="btn primary w-fit !min-h-12 !rounded-[12px] !px-6 !text-base"
                >
                  Open the full roadmap{" "}
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </AnimateIcon>
              <span className="text-[.88rem] text-muted">
                Free · progress saved to your Google account
              </span>
            </div>
          </div>
          <TryItDemo
            roadmap={DEMO.roadmap}
            slug={DEMO_SLUG}
            card={DEMO.card}
            phases={DEMO.phases}
          />
        </TryIt>
      </section>

      {/* creators (coming soon): what's planned, beside a little picture of the creator's side that plays it */}
      <section aria-labelledby="creatorH" className="wrap py-20 sm:py-28">
        <CreatorLoop className="grid grid-cols-[minmax(0,1fr)] items-center gap-10 rounded-[28px] border border-warm/25 bg-surface/35 bg-[linear-gradient(150deg,rgba(242,164,98,.08),transparent_45%)] p-5 sm:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14 lg:p-12">
          <div className="grid content-start gap-6">
            <span className="flex w-fit items-center gap-2 rounded-full bg-[rgba(242,164,98,.14)] px-3 py-1 text-[.8rem] font-semibold text-warm">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-warm" />
              Coming soon · For teachers and creators
            </span>
            <h2
              id="creatorH"
              className="m-0 max-w-[20ch] font-display text-[clamp(1.9rem,3.8vw,2.7rem)] leading-[1.06] font-bold tracking-[-.035em] text-balance"
            >
              Turn your course into a roadmap{" "}
              <span className="text-warm">your students can follow</span>
            </h2>
            <p className="m-0 max-w-[46ch] text-[1.05rem] leading-relaxed text-muted">
              Teach a class, a course or a YouTube series? Soon you can give
              your students a clear route, step by step, and see how they’re
              doing.
            </p>
            <CreatorFeatures />
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              {/* opens the feedback form (any "#feedback" link does) */}
              <AnimateIcon animateOnHover className="inline-flex">
                <a
                  href="#feedback"
                  className="inline-flex min-h-12 items-center gap-2 rounded-[12px] bg-warm px-6 text-base font-semibold text-bg transition hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-warm"
                >
                  Tell us what you teach
                  <ArrowRight size={16} aria-hidden="true" />
                </a>
              </AnimateIcon>
              <span className="text-[.88rem] text-muted">
                Help shape it before it launches
              </span>
            </div>
          </div>
          <CreatorScene />
        </CreatorLoop>
      </section>

      {/* faq: question cards (one open at a time), and beside them a way to ask something else */}
      <section
        aria-labelledby="faqH"
        className="wrap grid gap-10 pb-20 sm:pb-28 lg:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)] lg:gap-16"
      >
        {/* wide screens: the heading and the "still have a question" box stay in view on the left. Phones: the
            heading, the questions, then the box */}
        <div className="contents lg:sticky lg:top-24 lg:grid lg:content-start lg:gap-8 lg:self-start">
          <SectionHead
            eyebrow="Questions"
            id="faqH"
            title="Good to know"
            sub="Short answers to what people ask us most."
          />
          <div className="grid gap-4 rounded-[20px] border border-line bg-surface/40 p-5 max-lg:order-last sm:p-6">
            <div className="grid gap-1.5">
              <b className="font-display text-[1.1rem]">
                Still have a question?
              </b>
              <p className="m-0 text-[.95rem] leading-relaxed text-muted">
                Ask the AI Tutor about what to learn, or send us a message.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <AnimateIcon animateOnHover className="inline-flex">
                <Link
                  href="/ai"
                  className="inline-flex min-h-11 items-center gap-2 rounded-[12px] bg-route-soft px-4 text-[.95rem] font-semibold text-route transition-colors hover:bg-route hover:text-bg"
                >
                  <Sparkles size={16} aria-hidden="true" />
                  Ask the AI Tutor
                </Link>
              </AnimateIcon>
              <AnimateIcon animateOnHover className="inline-flex">
                {/* opens the feedback form (any "#feedback" link does) */}
                <a
                  href="#feedback"
                  className="inline-flex min-h-11 items-center gap-2 rounded-[12px] border border-line px-4 text-[.95rem] font-semibold text-muted transition-colors hover:border-muted hover:text-ink"
                >
                  <Megaphone size={16} aria-hidden="true" />
                  Send us a message
                </a>
              </AnimateIcon>
            </div>
          </div>
        </div>
        <div className="grid content-start gap-3">
          {FAQ.map(({ q, a, Icon, tint }, i) => (
            <details
              key={q}
              name="faq"
              open={i === 0}
              style={{ "--tint": tint } as React.CSSProperties}
              className={
                "group rounded-[18px] border border-line bg-surface/40 transition-colors duration-300 hover:border-muted/40 open:border-[rgb(var(--tint)/.5)] open:bg-[rgb(var(--tint)/.05)] " +
                FAQ_OPENING
              }
            >
              <AnimateIcon animateOnHover asChild>
                <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3.5 rounded-[18px] px-4 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--tint))] sm:gap-4 sm:px-5 [&::-webkit-details-marker]:hidden">
                  <span
                    aria-hidden="true"
                    className="grid size-10 flex-none place-items-center rounded-[12px] bg-[rgb(var(--tint)/.14)] text-[rgb(var(--tint))]"
                  >
                    <Icon size={18} strokeWidth={2} />
                  </span>
                  <span className="min-w-0 flex-1 font-display text-[1.05rem] leading-snug font-semibold sm:text-[1.1rem]">
                    {q}
                  </span>
                  <span
                    aria-hidden="true"
                    className="grid size-8 flex-none place-items-center rounded-full bg-sunk text-muted transition duration-300 group-open:rotate-45 group-open:bg-[rgb(var(--tint))] group-open:text-bg"
                  >
                    <Plus size={14} strokeWidth={2.6} />
                  </span>
                </summary>
              </AnimateIcon>
              {/* lined up under the question, past its icon */}
              <p className="m-0 max-w-[62ch] pr-5 pb-5 pl-4 leading-relaxed text-muted sm:pl-[4.75rem]">
                {a}
              </p>
            </details>
          ))}
        </div>
      </section>

      {/* final call: one last nudge to start, beside a picture of the ticks you'll collect */}
      <section aria-labelledby="finalH" className="wrap">
        <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-10 rounded-[28px] border border-highlight/25 bg-band bg-[linear-gradient(150deg,rgba(255,90,0,.10),transparent_50%)] px-6 py-12 sm:px-12 sm:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,.85fr)] lg:gap-12">
          <div className="grid gap-5">
            <h2
              id="finalH"
              className="m-0 max-w-[16ch] font-display text-[clamp(2rem,4.6vw,3.2rem)] leading-[1.04] font-bold tracking-[-.035em] text-balance"
            >
              Your next step is{" "}
              <span className="text-highlight">one tick away.</span>
            </h2>
            <p className="m-0 max-w-[50ch] text-[1.08rem] leading-relaxed text-muted">
              Pick a roadmap and mark what you already know, or start today’s
              habits. It takes less than a minute to begin.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <AnimateIcon animateOnHover asChild>
                <Link
                  href="/roadmaps"
                  prefetch
                  className="btn primary !min-h-12 !rounded-[12px] !px-6 !text-base"
                >
                  Choose a roadmap <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </AnimateIcon>
              <AnimateIcon animateOnHover asChild>
                <Link
                  href="/habits"
                  prefetch
                  className="btn !min-h-12 !rounded-[12px] !border-muted/50 !bg-transparent !px-5 !text-base hover:!border-ink"
                >
                  <Calendar size={18} aria-hidden="true" />
                  Start the habit tracker
                </Link>
              </AnimateIcon>
            </div>
            <ul className="m-0 flex list-none flex-wrap gap-x-5 gap-y-2 p-0 pt-1 text-[.9rem] text-muted">
              {FINAL_POINTS.map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <span className="grid size-5 flex-none place-items-center rounded-full bg-done-soft text-done">
                    <Check size={11} strokeWidth={3.4} aria-hidden="true" />
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </div>
          {/* the picture: below the words on tablets, beside them on wide screens; not on phones */}
          <div className="max-sm:hidden">
            <FinalArt />
          </div>
        </div>
      </section>

      <SiteFooter />
    </>
  );
}

function SectionHead({
  eyebrow,
  title,
  id,
  sub,
  center,
  wide,
}: {
  eyebrow: string;
  title: string;
  id: string;
  sub?: string;
  center?: boolean;
  /** keep the title on one line from tablet width up */
  wide?: boolean;
}) {
  return (
    <div
      className={
        "grid content-start gap-3 " +
        (center ? "justify-items-center text-center" : "")
      }
    >
      <span className="eyebrow">{eyebrow}</span>
      <h2
        id={id}
        className={
          "m-0 font-display text-[clamp(1.9rem,4.4vw,2.9rem)] leading-[1.04] font-bold tracking-[-.035em] text-balance " +
          (wide ? "md:whitespace-nowrap" : "max-w-[20ch]")
        }
      >
        {title}
      </h2>
      {sub && (
        <p className="m-0 max-w-[56ch] text-[1.05rem] leading-relaxed text-muted text-pretty">
          {sub}
        </p>
      )}
    </div>
  );
}

type HelpLink = { href: string; label: string };

/** The "more free help" cards: what each one offers, three direct links, and its main page. `tint` is "r g b". */
const HELP_CARDS: {
  tint: string;
  /* typed as the plainest icon, so any animated icon fits */
  Icon: typeof FileText;
  title: string;
  text: string;
  links: HelpLink[];
  cta: HelpLink;
}[] = [
  {
    tint: "255 90 0",
    Icon: Sparkles,
    title: "AI Tutor",
    text: "Tell it your goal. Get the right roadmap and your first step.",
    links: [
      "Which roadmap suits me?",
      "I want to become a web developer",
      "How do I get into data science?",
    ].map((q) => ({ href: `/ai?q=${encodeURIComponent(q)}`, label: q })),
    cta: { href: "/ai", label: "Ask the AI Tutor" },
  },
  {
    tint: "124 149 255",
    Icon: FileText,
    title: "CV builder",
    text: "An ATS-friendly CV in English or Bangla, with AI help to write it.",
    links: toolLinks(["cover-letter", "image-to-pdf", "compress-pdf"]),
    cta: { href: "/cv", label: "Build your CV" },
  },
  {
    tint: "67 211 153",
    Icon: Shrink,
    title: "Photo & PDF tools",
    text: "Resize, shrink and merge files for any form. No sign-up.",
    links: toolLinks(["photo-signature-resizer", "compress-image", "merge-pdf"]),
    cta: { href: "/tools", label: `See all ${TOOLS.length} tools` },
  },
  {
    tint: "242 164 98",
    Icon: PencilRuler,
    title: "Letters & documents",
    text: "Ready-to-print letters and pages, in English or Bangla.",
    links: toolLinks([
      "leave-application",
      "testimonial-application",
      "assignment-cover-page",
    ]),
    cta: { href: "/tools", label: "Browse all templates" },
  },
];

function toolLinks(slugs: string[]): HelpLink[] {
  return slugs.map((slug) => ({ href: `/tools/${slug}`, label: getTool(slug).name }));
}

/** One "more free help" card: icon, a one-line title, a line of text, three direct links and its main link. Its icon animates on hover. */
function HelpCard({
  tint,
  Icon,
  title,
  text,
  links,
  cta,
}: (typeof HELP_CARDS)[number]) {
  return (
    <AnimateIcon animateOnHover asChild>
      <li
        style={
          {
            "--tint": tint,
            background: `radial-gradient(120% 70% at 0% 0%, rgb(${tint} / .1), transparent 60%), var(--surface)`,
          } as React.CSSProperties
        }
        className="row-span-3 grid min-w-0 grid-cols-[minmax(0,1fr)] grid-rows-subgrid gap-5 rounded-[22px] border border-line p-5 transition hover:border-[rgb(var(--tint)/.45)] sm:p-6"
      >
        <div className="grid gap-2.5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-10 flex-none place-items-center rounded-[12px] bg-[rgb(var(--tint)/.15)] text-[rgb(var(--tint))]">
              <Icon size={20} strokeWidth={1.9} aria-hidden="true" />
            </span>
            <h3 className="m-0 min-w-0 truncate font-display text-[1.25rem] leading-tight font-bold tracking-[-.02em]">
              {title}
            </h3>
          </div>
          <p className="m-0 text-[.92rem] leading-snug text-muted text-pretty">
            {text}
          </p>
        </div>
        <ul className="m-0 grid list-none grid-cols-[minmax(0,1fr)] content-start gap-2 p-0">
          {links.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className="group/link flex min-h-11 items-center gap-2 rounded-[12px] border border-line bg-bg/60 px-3 text-[.9rem] font-medium transition hover:border-[rgb(var(--tint)/.6)]"
              >
                <span className="min-w-0 flex-1 truncate">{l.label}</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="flex-none text-muted transition group-hover/link:translate-x-0.5 group-hover/link:text-[rgb(var(--tint))]">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </Link>
            </li>
          ))}
        </ul>
        <Link
          href={cta.href}
          className="inline-flex items-center gap-1.5 justify-self-start font-semibold text-[rgb(var(--tint))] hover:underline"
        >
          {cta.label} <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </li>
    </AnimateIcon>
  );
}

