import type { Metadata } from "next";
import { AiChat } from "@/components/ai/AiChat";
import { faqSchema, type Faq } from "@/components/roadmap/RoadmapFaq";
import { ROADMAPS } from "@/content/roadmaps";
import { DAILY_LIMIT } from "@/lib/assistant/limit";
import { guideRoadmaps } from "@/lib/guideRoadmaps";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta(
  "AI Tutor",
  "Tell the AI Tutor what you want to become. It recommends the right free tech career roadmap and tells you where to start.",
  "/ai",
);

/* Below the chat (out of its way): what the tutor does and the questions people ask, also as structured data. */
const FAQS: Faq[] = [
  {
    q: "What does the AI Tutor do?",
    a: `It asks what you want to become and what you already know, then recommends the right roadmap from Track My Roadmap's ${ROADMAPS.length} free tech career roadmaps and tells you where to start.`,
  },
  {
    q: "Is the AI Tutor free?",
    a: `Yes. You get ${DAILY_LIMIT.guest} free messages a day without an account, and ${DAILY_LIMIT.member} a day when you sign in with Google, which is also free.`,
  },
  {
    q: "Does it know my progress?",
    a: "If you're signed in, the tutor can see which topics you've ticked, so it suggests what to learn next instead of starting from zero.",
  },
  {
    q: "Is my chat saved?",
    a: "The conversation is kept in this browser tab while you use it. Start a new chat any time.",
  },
];

/** The AI Tutor, full page. Linked from the navbar and the floating "Ask AI Tutor" button. */
export default function AiPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema(FAQS)).replace(/</g, "\\u003c") }} />
      <AiChat roadmaps={guideRoadmaps()} />
      <section aria-labelledby="aiAboutH" className="mx-auto w-full max-w-[820px] px-4 pt-16 pb-20 sm:px-6">
        <h2 id="aiAboutH" className="m-0 font-display text-[1.6rem] leading-tight font-bold tracking-[-.02em]">About the AI Tutor</h2>
        <p className="m-0 mt-3 max-w-[62ch] leading-relaxed text-muted">
          Not sure which tech career fits you? Describe your goal, your background and how much time you have. The AI Tutor
          matches you with a free, step-by-step roadmap, from software engineering and frontend to AI, data and cloud.
        </p>
        <dl className="m-0 mt-8 grid gap-5 sm:grid-cols-2">
          {FAQS.map((f) => (
            <div key={f.q} className="grid content-start gap-1.5 rounded-[18px] border border-line bg-surface/40 p-5">
              <dt className="font-semibold">{f.q}</dt>
              <dd className="m-0 leading-relaxed text-muted">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
