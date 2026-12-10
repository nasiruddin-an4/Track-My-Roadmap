import Image from "next/image";
import Link from "next/link";
import { HabitsPreview } from "@/components/habits/HabitsPreview";
import { AiTutorButton } from "@/components/home/AiTutorButton";
import { HeroBackdrop } from "@/components/home/HeroArt";
import { LegacyRedirect } from "@/components/home/LegacyRedirect";
import { RoadmapFinder } from "@/components/home/RoadmapFinder";
import { TryItDemo } from "@/components/home/TryItDemo";
import { Arrow } from "@/components/icons";
import { SiteFooter } from "@/components/SiteFooter";
import { GROUP_TONE } from "@/components/tools/ToolIcon";
import { AnimateIcon } from "@animate-ui/react/icons";
import { ArrowRight } from "@/components/animate-ui/icons/arrow-right";
import { Calendar } from "@/components/animate-ui/icons/calendar";
import { Check } from "@/components/animate-ui/icons/check";
import { FileText } from "@/components/animate-ui/icons/file-text";
import { Flame } from "@/components/animate-ui/icons/flame";
import { Layers } from "@/components/animate-ui/icons/layers";
import { Plus } from "@/components/animate-ui/icons/plus";
import { Shrink } from "@/components/animate-ui/icons/shrink";
import { Sparkles } from "@/components/animate-ui/icons/sparkles";
import { Type } from "@/components/animate-ui/icons/type";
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

/* The four tools shown on the home page, each with an animated icon that plays when its card is hovered. */
const HOME_TOOLS: [string, typeof User][] = [
  ["photo-signature-resizer", User],
  ["compress-image", Shrink],
  ["merge-pdf", Layers],
  ["bijoy-unicode-converter", Type],
];

const WEBSITE_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE_NAME,
  url: `${SITE_URL}/`,
  description:
    "Free tech career roadmaps, topic-by-topic progress tracking, and daily habit tools.",
};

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
const STATS: [string, string][] = [
  [String(ROADMAPS.length), "career and skill roadmaps"],
  [
    `${(Math.floor(TOTAL_TOPICS / 100) * 100).toLocaleString("en-US")}+`,
    "topics, in the right order",
  ],
  [String(TOOLS.length), "free tools for forms and PDFs"],
  ["100%", "free, no hidden costs"],
];

const DEMO_POINTS = [
  { t: "Up next", d: "always shows where you left off" },
  { t: "Finished phases turn green", d: "so you can see how far you’ve come" },
  { t: "Saved to your Google account", d: "the same on your phone and laptop" },
];

const HABIT_POINTS = [
  "Pick from ready-made habits, or add your own",
  "Tick them off each day in a few seconds",
  "Watch your streak and monthly progress grow",
];

const CREATOR = [
  "Build a roadmap for your course or class",
  "Draft it in minutes with AI, then edit it",
  "Share it free, or charge for it",
  "See how your students progress",
];

const FAQ: [string, React.ReactNode][] = [
  [
    "Is it free?",
    "Yes. Every roadmap, the habit tracker and the tools are free to use.",
  ],
  [
    "Do I need an account?",
    "You can read every roadmap without one. To track your progress, sign in with Google. It’s free, and your progress is then saved to your account.",
  ],
  [
    "I’m a complete beginner. Where do I start?",
    <>
      Start with the Software Engineer or Frontend Developer roadmap. Both begin
      from zero. Not sure which suits you?{" "}
      <Link href="/ai" className="font-semibold text-route hover:underline">
        Ask the AI Tutor
      </Link>{" "}
      and it will suggest one.
    </>,
  ],
  [
    "Where is my progress saved?",
    "In your Google-linked account, so it’s the same on every device you sign in on. Only you can see it.",
  ],
  [
    "Who writes the roadmaps?",
    <>
      The Software Engineer roadmap is based on the 2026–2030 Software
      Engineering roadmap by Ittahaduzzaman Akash on roadmap.sh. More roadmaps
      are on the way, and soon teachers will be able to publish their own.
    </>,
  ],
  [
    "Can I use it on my phone?",
    "Yes. It works in any phone browser. For Google sign-in, open the link in Chrome or Safari rather than inside an app like Messenger.",
  ],
];

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(WEBSITE_SCHEMA).replace(/</g, "\\u003c"),
        }}
      />
      <LegacyRedirect />

      {/* hero */}
      <section className="relative isolate overflow-hidden">
        <HeroBackdrop />
        <AiTutorButton />
        <div className="wrap grid grid-cols-[minmax(0,1fr)] items-center gap-14 pt-16 pb-[68vw] sm:pt-20 md:pb-24 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:pt-28 lg:pb-36">
          <div className="grid gap-7">
            <span className="flex items-center gap-3 font-mono text-[.8rem] font-medium tracking-[.18em] text-ink uppercase">
              <svg
                width="26"
                height="20"
                viewBox="0 0 26 20"
                fill="none"
                stroke="#FF5A00"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M7 4 2 10l5 6M19 4l5 6-5 6M15 2l-4 16" />
              </svg>
              Career roadmaps &amp; habit tracker
            </span>
            <h1 className="m-0 font-display text-[clamp(2.5rem,5.2vw,4.1rem)] leading-[1.06] font-bold tracking-[-.035em]">
              <span className="block text-balance xl:whitespace-nowrap">
                Know what to learn next.
              </span>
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

      {/* numbers: what's here, at a glance */}
      <section
        aria-label="Track My Roadmap in numbers"
        className="border-y border-line bg-band"
      >
        <dl className="wrap my-0 grid grid-cols-2 gap-x-6 gap-y-8 py-10 sm:py-12 lg:grid-cols-4">
          {STATS.map(([n, l]) => (
            <div
              key={l}
              className="grid content-start gap-1 lg:border-l lg:border-line lg:pl-6 lg:first:border-l-0 lg:first:pl-0"
            >
              <dt className="order-2 text-[.95rem] text-muted">{l}</dt>
              <dd className="order-1 m-0 font-display text-[clamp(2rem,4vw,2.8rem)] leading-none font-bold tracking-[-.03em]">
                {n}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* how it works: three steps, each with a little picture */}
      <section aria-labelledby="howH" className="wrap py-20 sm:py-28">
        <SectionHead
          center
          eyebrow="How it works"
          id="howH"
          title="Learning made simple, in 3 steps"
          sub="No guesswork about what to study or in which order. Just follow the route."
        />
        <ol className="relative m-0 mt-14 grid list-none gap-14 p-0 md:grid-cols-3 md:gap-5">
          {/* the dashed route that joins the steps on wide screens */}
          <span
            aria-hidden="true"
            className="absolute top-[30px] right-[16%] left-[16%] hidden h-0.5 bg-[repeating-linear-gradient(90deg,var(--line)_0_6px,transparent_6px_12px)] md:block"
          />
          <Step
            n={1}
            tone="bg-highlight"
            title="Pick your path"
            text="Choose what you want to become. Each roadmap goes from the basics to job-ready."
          >
            <div className="flex flex-wrap justify-center gap-2">
              {[
                "Frontend",
                "AI Engineer",
                "Android",
                `+${ROADMAPS.length - 3} more`,
              ].map((c, i) => (
                <span
                  key={c}
                  className={
                    "rounded-full px-3 py-1.5 text-[.82rem] font-semibold " +
                    (i === 1
                      ? "bg-route text-bg shadow-[0_0_0_4px_var(--route-soft)]"
                      : "bg-sunk text-muted")
                  }
                >
                  {c}
                </span>
              ))}
            </div>
          </Step>
          <Step
            n={2}
            tone="bg-route"
            title="Tick what you learn"
            text="Learn a topic, tick it off. Your progress fills in, phase by phase."
          >
            <div className="grid w-full max-w-[220px] gap-2 text-left text-[.88rem]">
              {[
                ["Variables", true],
                ["Loops", true],
                ["Functions", false],
              ].map(([t, on]) => (
                <span
                  key={t as string}
                  className={
                    "flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 " +
                    (on
                      ? "text-muted line-through"
                      : "bg-[rgba(255,90,0,.10)] font-medium")
                  }
                >
                  <span
                    className={
                      "grid size-[18px] flex-none place-items-center rounded-[5px] " +
                      (on
                        ? "bg-done text-bg"
                        : "border-[1.5px] border-muted/70")
                    }
                  >
                    {on && (
                      <Check
                        size={10}
                        strokeWidth={3.4}
                        animateOnView
                        aria-hidden="true"
                      />
                    )}
                  </span>
                  {t}
                  {!on && (
                    <span className="ml-auto font-mono text-[.62rem] tracking-wide text-[#FF8A00] uppercase no-underline">
                      Up next
                    </span>
                  )}
                </span>
              ))}
            </div>
          </Step>
          <Step
            n={3}
            tone="bg-done"
            title="Show up every day"
            text="Small daily habits add up. See your streak grow and your roadmap fill up."
          >
            <div className="grid w-full max-w-[220px] gap-3">
              <div className="flex justify-between gap-1.5">
                {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
                  <span key={i} className="grid justify-items-center gap-1">
                    <span
                      className={
                        "grid size-6 place-items-center rounded-md " +
                        (i < 5
                          ? "bg-done text-bg"
                          : "border-[1.5px] border-dashed border-line")
                      }
                    >
                      {i < 5 && (
                        <Check
                          size={10}
                          strokeWidth={3.4}
                          animateOnView
                          delay={i * 120}
                          aria-hidden="true"
                        />
                      )}
                    </span>
                    <span className="font-mono text-[.62rem] text-muted">
                      {d}
                    </span>
                  </span>
                ))}
              </div>
              <span className="inline-flex items-center justify-center gap-1.5 text-[.82rem] font-semibold text-done">
                <Flame size={15} animateOnView aria-hidden="true" /> 5-day
                streak
              </span>
            </div>
          </Step>
        </ol>
      </section>

      {/* try it: a playable mini tracker */}
      <section
        aria-labelledby="tryH"
        className="relative isolate overflow-hidden border-y border-line bg-band py-20 sm:py-28"
      >
        <div
          aria-hidden="true"
          className="absolute -top-40 -left-40 -z-10 size-[520px] rounded-full bg-[radial-gradient(closest-side,rgba(255,90,0,.12),transparent)] blur-2xl"
        />
        <div className="wrap grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
          <div className="grid content-start gap-6">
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
              This is exactly how tracking works. Go ahead and tick the topics
              in the {DEMO.roadmap} roadmap on the right.
            </p>
            <ul className="m-0 grid list-none gap-3 p-0">
              {DEMO_POINTS.map((p) => (
                <li key={p.t} className="flex items-start gap-3">
                  <span className="mt-0.5 grid size-6 flex-none place-items-center rounded-full bg-done-soft text-done">
                    <Check
                      size={12}
                      strokeWidth={3.4}
                      animateOnView
                      aria-hidden="true"
                    />
                  </span>
                  <span>
                    <b className="font-semibold">{p.t}</b>{" "}
                    <span className="text-muted">{p.d}</span>
                  </span>
                </li>
              ))}
            </ul>
            <AnimateIcon animateOnHover asChild>
              <Link
                href={`/roadmaps/${DEMO_SLUG}`}
                className="btn primary w-fit !min-h-12 !rounded-[12px] !px-6 !text-base"
              >
                Open the full roadmap{" "}
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </AnimateIcon>
          </div>
          <TryItDemo
            roadmap={DEMO.roadmap}
            slug={DEMO_SLUG}
            card={DEMO.card}
            topics={DEMO.topics}
            phases={DEMO.phases}
          />
        </div>
      </section>

      {/* habits */}
      <section
        aria-labelledby="habitH"
        className="border-y border-line bg-band py-20 sm:py-28"
      >
        <div className="wrap grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-16">
          <div className="grid content-start gap-6">
            <span className="w-fit rounded-full bg-done-soft px-3 py-1 text-[.8rem] font-semibold text-done ring-1 ring-done/30">
              Habit tracker
            </span>
            <h2
              id="habitH"
              className="m-0 max-w-[15ch] font-display text-[clamp(2rem,4.6vw,3.1rem)] leading-[1.04] font-bold tracking-[-.035em] text-balance"
            >
              A little every day{" "}
              <span className="text-done">beats a lot once.</span>
            </h2>
            <p className="m-0 max-w-[46ch] text-[1.08rem] leading-relaxed text-muted">
              Most people don’t quit because learning is hard. They quit because
              they skip a few days. Build the daily routine that keeps you
              going.
            </p>
            <ul className="m-0 grid list-none gap-3 p-0">
              {HABIT_POINTS.map((h) => (
                <li key={h} className="flex items-center gap-3">
                  <span className="grid size-6 flex-none place-items-center rounded-full bg-done text-bg">
                    <Check
                      size={12}
                      strokeWidth={3.4}
                      animateOnView
                      aria-hidden="true"
                    />
                  </span>
                  <span className="font-medium">{h}</span>
                </li>
              ))}
            </ul>
            <AnimateIcon animateOnHover asChild>
              <Link
                href="/habits"
                prefetch
                className="btn w-fit !min-h-12 !rounded-[12px] !border-done/50 !bg-done-soft !px-6 !text-base !text-done hover:!border-done"
              >
                Start the habit tracker{" "}
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </AnimateIcon>
          </div>
          <HabitsPreview />
        </div>
      </section>

      {/* more help: AI Tutor, CV builder, free tools */}
      <section aria-labelledby="moreH" className="wrap py-20 sm:py-28">
        <SectionHead
          center
          eyebrow="More free help"
          id="moreH"
          title="Everything for your journey, in one place"
          sub="From choosing a path to sending your first job application."
        />
        <div className="mt-12 grid gap-4 md:grid-cols-2">
          <HelpCard
            href="/ai"
            tone="rgba(255,90,0"
            label="Not sure where to start?"
            title="Ask the AI Tutor"
            text="Tell it what you want to become. It suggests the right roadmap and your very first step."
            cta="Ask the AI Tutor"
            icon={<Sparkles size={24} strokeWidth={1.9} aria-hidden="true" />}
          />
          <HelpCard
            href="/cv"
            tone="rgba(124,149,255"
            label="Ready to apply?"
            title="Build your CV"
            text="Make a clean, ATS-friendly CV in English or Bangla, with AI help to write it. Free."
            cta="Build your CV"
            icon={<FileText size={24} strokeWidth={1.9} aria-hidden="true" />}
          />
          <div className="grid gap-5 rounded-[24px] border border-line bg-surface p-6 sm:p-8 md:col-span-2">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="grid gap-1.5">
                <span className="text-[.85rem] font-semibold text-muted">
                  Filling in a job or admission form?
                </span>
                <h3 className="m-0 font-display text-[1.5rem] font-bold tracking-[-.02em]">
                  Free tools for photos, PDFs and paperwork
                </h3>
                <p className="m-0 max-w-[60ch] text-[.95rem] text-muted">
                  No sign-up, and your files never leave your device.
                </p>
              </div>
              <AnimateIcon animateOnHover asChild>
                <Link
                  href="/tools"
                  className="inline-flex items-center gap-1.5 text-[.95rem] font-semibold text-route hover:underline"
                >
                  See all {TOOLS.length} tools{" "}
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </AnimateIcon>
            </div>
            <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-4">
              {HOME_TOOLS.map(([slug, Icon]) => {
                const tool = getTool(slug);
                return (
                  <li key={slug}>
                    <AnimateIcon animateOnHover asChild>
                      <Link
                        href={`/tools/${slug}`}
                        className="group flex h-full items-center gap-3 rounded-2xl border border-line bg-bg p-3.5 transition hover:border-route"
                      >
                        <span
                          className={
                            "grid size-10 flex-none place-items-center rounded-xl " +
                            GROUP_TONE[tool.group]
                          }
                        >
                          <Icon
                            size={20}
                            strokeWidth={1.9}
                            aria-hidden="true"
                          />
                        </span>
                        <span className="grid min-w-0">
                          <b className="truncate font-display text-[.98rem] leading-tight">
                            {tool.name}
                          </b>
                          <span className="truncate text-[.8rem] text-muted">
                            {tool.summary}
                          </span>
                        </span>
                      </Link>
                    </AnimateIcon>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </section>

      {/* creators */}
      <section aria-labelledby="creatorH" className="wrap pb-20 sm:pb-28">
        <div className="grid gap-8 rounded-[24px] border border-dashed border-warm/40 bg-[rgba(242,164,98,.05)] p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center">
          <div className="grid gap-3">
            <span className="w-fit rounded-full bg-[rgba(242,164,98,.14)] px-3 py-1 text-[.8rem] font-semibold text-warm">
              Coming soon · For teachers and creators
            </span>
            <h2
              id="creatorH"
              className="m-0 font-display text-[clamp(1.6rem,3.4vw,2.2rem)] leading-[1.08] font-bold tracking-[-.03em] text-balance"
            >
              Turn your course into a roadmap your students can follow
            </h2>
          </div>
          <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">
            {CREATOR.map((c) => (
              <li key={c} className="flex items-start gap-3 text-[.95rem]">
                <span className="mt-0.5 grid size-6 flex-none place-items-center rounded-full bg-[rgba(242,164,98,.16)] text-warm">
                  <Check
                    size={12}
                    strokeWidth={3.4}
                    animateOnView
                    aria-hidden="true"
                  />
                </span>
                <span className="font-medium">{c}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* faq */}
      <section
        aria-labelledby="faqH"
        className="wrap grid gap-10 pb-20 sm:pb-28 lg:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)]"
      >
        <div className="lg:sticky lg:top-24 lg:self-start">
          <SectionHead eyebrow="Questions" id="faqH" title="Good to know" />
        </div>
        <div className="grid">
          {FAQ.map(([q, a]) => (
            <details
              key={q}
              className="group border-b border-line py-1 first:border-t"
            >
              <AnimateIcon animateOnHover asChild>
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 font-display text-[1.1rem] font-semibold [&::-webkit-details-marker]:hidden">
                  {q}
                  <span
                    className="grid size-8 flex-none place-items-center rounded-full bg-sunk text-muted transition-transform group-open:rotate-45"
                    aria-hidden="true"
                  >
                    <Plus size={14} strokeWidth={2.6} />
                  </span>
                </summary>
              </AnimateIcon>
              <p className="m-0 max-w-[62ch] pb-5 text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* final call */}
      <section className="wrap">
        <div className="relative isolate grid items-center gap-10 overflow-hidden rounded-[28px] border border-line bg-band px-6 py-14 sm:px-12 sm:py-16 lg:grid-cols-[minmax(0,1fr)_auto]">
          <div
            aria-hidden="true"
            className="absolute -top-24 -right-16 -z-10 size-[420px] rounded-full bg-[radial-gradient(closest-side,rgba(255,138,0,.28),transparent)] blur-2xl"
          />
          <div className="grid gap-5">
            <span className="eyebrow">Free · Sign in with Google</span>
            <h2 className="m-0 max-w-[16ch] font-display text-[clamp(2rem,4.6vw,3.2rem)] leading-[1.04] font-bold tracking-[-.035em] text-balance">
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
          </div>
          <Image
            src="/brand/icon-560.png"
            alt=""
            width={560}
            height={560}
            sizes="200px"
            aria-hidden="true"
            className="hidden size-[200px] drop-shadow-[0_20px_40px_rgba(255,90,0,.35)] lg:block"
          />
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
}: {
  eyebrow: string;
  title: string;
  id: string;
  sub?: string;
  center?: boolean;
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
        className="m-0 max-w-[20ch] font-display text-[clamp(1.9rem,4.4vw,2.9rem)] leading-[1.04] font-bold tracking-[-.035em] text-balance"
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

/** One of the three "how it works" steps: a numbered badge on the route, a small picture, a title and one line. */
function Step({
  n,
  tone,
  title,
  text,
  children,
}: {
  n: number;
  tone: string;
  title: string;
  text: string;
  children: React.ReactNode;
}) {
  return (
    <li className="relative grid content-start justify-items-center gap-4 text-center">
      <span
        className={
          "relative z-10 grid size-[60px] place-items-center rounded-full font-display text-[1.5rem] font-bold text-bg ring-8 ring-bg " +
          tone
        }
      >
        {n}
      </span>
      <div className="grid h-[156px] w-full place-items-center rounded-[20px] border border-line bg-surface p-5">
        {children}
      </div>
      <h3 className="m-0 font-display text-[1.35rem] font-bold tracking-[-.02em]">
        {title}
      </h3>
      <p className="m-0 max-w-[32ch] text-muted">{text}</p>
    </li>
  );
}

/** A large link card in the "more free help" grid, tinted with `tone` (an "rgba(r,g,b" prefix). Its icons animate on hover. */
function HelpCard({
  href,
  tone,
  label,
  title,
  text,
  cta,
  icon,
}: {
  href: string;
  tone: string;
  label: string;
  title: string;
  text: string;
  cta: string;
  icon: React.ReactNode;
}) {
  return (
    <AnimateIcon animateOnHover asChild>
      <Link
        href={href}
        style={{
          background: `radial-gradient(120% 90% at 0% 0%, ${tone},.14), transparent 60%), var(--surface)`,
        }}
        className="group grid content-between gap-8 rounded-[24px] border border-line p-6 transition duration-300 hover:-translate-y-0.5 hover:border-muted sm:p-8"
      >
        <div className="grid gap-4">
          <span
            className="grid size-12 place-items-center rounded-2xl"
            style={{ background: `${tone},.16)`, color: `${tone},1)` }}
          >
            {icon}
          </span>
          <div className="grid gap-1.5">
            <span className="text-[.85rem] font-semibold text-muted">
              {label}
            </span>
            <h3 className="m-0 font-display text-[1.5rem] font-bold tracking-[-.02em]">
              {title}
            </h3>
            <p className="m-0 max-w-[40ch] text-muted">{text}</p>
          </div>
        </div>
        <span
          className="inline-flex items-center gap-1.5 font-semibold"
          style={{ color: `${tone},1)` }}
        >
          {cta} <ArrowRight size={16} aria-hidden="true" />
        </span>
      </Link>
    </AnimateIcon>
  );
}
