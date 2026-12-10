import type { Metadata } from "next";
import { HabitsPreview } from "@/components/habits/HabitsPreview";
import { HabitsStart } from "@/components/habits/HabitsStart";
import { MonthlyProgress } from "@/components/habits/MonthlyProgress";
import { Check } from "@/components/icons";
import { SiteFooter } from "@/components/SiteFooter";
import { DEFAULT_HABITS, HABIT_SUGGESTIONS } from "@/lib/habits";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta(
  "Free Daily Habit Tracker",
  "A free daily habit tracker for learners: tick off today’s habits, keep your streak, see your month fill in, and track mood and motivation. Synced to Google.",
  "/habits",
);

/** What the tracker has, each with an icon and a colour ("r g b"). */
const FEATURES: { t: string; d: string; tint: string; icon: React.ReactNode }[] = [
  { t: "Today’s checklist", d: "Every habit for today in one list. Tick them off as you go.", tint: "67 211 153", icon: <><rect x="4" y="4" width="16" height="16" rx="3" /><path d="m8.5 12 2.5 2.5 4.5-5" /></> },
  { t: "Your month at a glance", d: "A progress ring with your goal, what’s done and what’s left this month.", tint: "124 149 255", icon: <><circle cx="12" cy="12" r="8" /><path d="M12 4a8 8 0 0 1 8 8" strokeWidth="3" /></> },
  { t: "Daily and weekly charts", d: "See which days and weeks went well, with your average and best day.", tint: "242 164 98", icon: <><path d="M5 20V11M10 20V6M15 20v-7M20 20V9" /></> },
  { t: "The full month grid", d: "Every habit against every day of the month, so streaks and gaps are easy to spot.", tint: "174 155 255", icon: <><rect x="3.5" y="5" width="17" height="15.5" rx="3" /><path d="M3.5 10h17M9 10v10.5M14.5 10v10.5" /></> },
  { t: "Mood and motivation", d: "Score each day from 0 to 10, or let it fill in from your habits, and watch the trend.", tint: "255 90 0", icon: <><circle cx="12" cy="12" r="8.5" /><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01" /></> },
  { t: "Your own habits", d: "Keep the starter routine or make your own. Add, remove and use emoji.", tint: "124 149 255", icon: <><path d="M12 5v14M5 12h14" /></> },
];

/* The starter routine, in the same groups the tracker suggests habits in (any left over go in "Other"). */
const LOOK: Record<string, { emoji: string; tint: string }> = {
  Morning: { emoji: "🌅", tint: "242 164 98" },
  "Learning & work": { emoji: "💻", tint: "124 149 255" },
  Health: { emoji: "🍎", tint: "67 211 153" },
  Faith: { emoji: "🌙", tint: "174 155 255" },
  Evening: { emoji: "🌆", tint: "67 211 153" },
};
const STARTER = (() => {
  const groups = HABIT_SUGGESTIONS.map((g) => ({ group: g.group, items: g.items.filter((h) => DEFAULT_HABITS.includes(h)) }))
    .filter((g) => g.items.length);
  const grouped = new Set(groups.flatMap((g) => g.items));
  const rest = DEFAULT_HABITS.filter((h) => !grouped.has(h));
  return rest.length ? [...groups, { group: "Other", items: rest }] : groups;
})();

const READY_POINTS = ["Free to use", "Saved to your Google account", "Works on your phone"];

/** Public overview of the habit tracker; "Start tracking" signs people in first. */
export default function HabitsPage() {
  return (
    <>
      {/* hero: the pitch, and a picture of the tracker playing a day */}
      <header className="wrap grid grid-cols-[minmax(0,1fr)] items-center gap-12 pt-12 pb-16 sm:pt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14 lg:pb-24">
        <div className="grid gap-6">
          <span className="flex w-fit items-center gap-2 rounded-full bg-done-soft px-3 py-1 text-[.8rem] font-semibold text-done">
            <span aria-hidden="true">🔥</span>
            Free habit tracker
          </span>
          <h1 className="m-0 max-w-[15ch] font-display text-[clamp(2.4rem,6vw,4.2rem)] leading-[1] font-bold tracking-[-.04em] text-balance">
            Build the daily habits that <span className="text-highlight">get you there</span>.
          </h1>
          <p className="m-0 max-w-[50ch] text-[1.12rem] leading-relaxed text-muted">
            Learning a career takes showing up every day. Tick off today’s habits, watch your month fill in,
            and keep an eye on your mood and motivation along the way.
          </p>
          <HabitsStart />
        </div>
        <HabitsPreview />
      </header>

      {/* the month: a full-width band */}
      <section aria-labelledby="monthH" className="border-y border-line bg-band py-16 sm:py-24">
        <div className="wrap">
          <Head
            eyebrow="Your month at a glance"
            id="monthH"
            title="Tick a little every day and watch your month fill in"
            sub="Each day turns greener as you complete more habits. Keep your streak alive, aim for perfect days, and see which habits are sticking."
          />
          <div className="mt-10">
            <MonthlyProgress />
          </div>
        </div>
      </section>

      {/* what's inside: a card for each part of the tracker */}
      <section aria-labelledby="insideH" className="wrap py-16 sm:py-24">
        <Head eyebrow="What’s inside" id="insideH" title="Everything you need to keep the streak going" />
        <ul className="m-0 mt-10 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <li
              key={f.t}
              style={{
                "--tint": f.tint,
                background: `linear-gradient(150deg, rgb(${f.tint} / .07), transparent 45%), rgb(30 41 59 / .4)`,
              } as React.CSSProperties}
              className="grid content-start gap-3 rounded-[20px] border border-line p-6 transition-colors duration-300 hover:border-[rgb(var(--tint)/.5)]"
            >
              <span className="grid size-11 place-items-center rounded-xl bg-[rgb(var(--tint)/.14)] text-[rgb(var(--tint))]">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{f.icon}</svg>
              </span>
              <h3 className="m-0 font-display text-[1.15rem] font-bold tracking-[-.01em]">{f.t}</h3>
              <p className="m-0 leading-relaxed text-muted">{f.d}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* the starter routine, grouped like the tracker's suggestions */}
      <section aria-labelledby="starterH" className="border-y border-line bg-band py-16 sm:py-24">
        <div className="wrap">
          <Head
            eyebrow="Starter routine"
            id="starterH"
            title="Start with a ready-made day"
            sub={`Your tracker begins with these ${DEFAULT_HABITS.length} habits. Remove any you don’t need and add your own.`}
          />
          <ul className="m-0 mt-10 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-4">
            {STARTER.map(({ group, items }) => {
              const look = LOOK[group] ?? { emoji: "✨", tint: "148 163 184" };
              return (
                <li
                  key={group}
                  style={{ "--tint": look.tint } as React.CSSProperties}
                  className="grid content-start gap-4 rounded-[20px] border border-line bg-surface/50 p-5"
                >
                  <div className="flex items-center gap-3">
                    <span aria-hidden="true" className="grid size-10 place-items-center rounded-xl bg-[rgb(var(--tint)/.14)] text-[1.2rem]">
                      {look.emoji}
                    </span>
                    <span className="grid">
                      <b className="font-display text-[1.05rem]">{group}</b>
                      <span className="text-[.8rem] text-muted">
                        {items.length} habit{items.length === 1 ? "" : "s"}
                      </span>
                    </span>
                  </div>
                  <ul className="m-0 grid list-none gap-1.5 p-0">
                    {items.map((h) => {
                      const [emoji, ...words] = h.split(" ");
                      return (
                        <li key={h} className="flex items-center gap-2.5 rounded-lg bg-bg/60 px-3 py-2 text-[.9rem] leading-snug">
                          <span aria-hidden="true" className="w-5 flex-none text-center">{emoji}</span>
                          <span className="min-w-0">{words.join(" ")}</span>
                        </li>
                      );
                    })}
                  </ul>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* ready to start: one last nudge */}
      <section aria-labelledby="readyH" className="wrap pt-16 sm:pt-24">
        <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-8 rounded-[28px] border border-done/25 bg-band bg-[linear-gradient(150deg,rgba(67,211,153,.10),transparent_50%)] px-6 py-12 sm:px-12 sm:py-14 md:grid-cols-[minmax(0,1fr)_auto] md:gap-12">
          <div className="grid gap-4">
            <h2 id="readyH" className="m-0 max-w-[16ch] font-display text-[clamp(1.9rem,4.2vw,2.8rem)] leading-[1.04] font-bold tracking-[-.035em] text-balance">
              Your streak starts <span className="text-done">today.</span>
            </h2>
            <p className="m-0 max-w-[46ch] text-[1.05rem] leading-relaxed text-muted">
              Tick your first habit in under a minute. Your month fills in from there.
            </p>
            <ul className="m-0 flex list-none flex-wrap gap-x-5 gap-y-2 p-0 text-[.9rem] text-muted">
              {READY_POINTS.map((x) => (
                <li key={x} className="flex items-center gap-2">
                  <span className="grid size-5 flex-none place-items-center rounded-full bg-done-soft text-done"><Check size={11} /></span>
                  {x}
                </li>
              ))}
            </ul>
          </div>
          <HabitsStart note={false} />
        </div>
      </section>
      <SiteFooter />
    </>
  );
}

function Head({ eyebrow, id, title, sub }: { eyebrow: string; id: string; title: string; sub?: string }) {
  return (
    <div className="grid gap-3">
      <span className="eyebrow">{eyebrow}</span>
      <h2 id={id} className="m-0 max-w-[22ch] font-display text-[clamp(1.9rem,4.4vw,2.8rem)] leading-[1.04] font-bold tracking-[-.035em] text-balance">
        {title}
      </h2>
      {sub && <p className="m-0 max-w-[58ch] leading-relaxed text-muted">{sub}</p>}
    </div>
  );
}
