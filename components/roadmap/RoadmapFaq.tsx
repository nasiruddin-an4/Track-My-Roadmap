/*
 * Common questions about one roadmap, answered from its own data (phases, topics, level), shown on its overview
 * page and given to search engines and AI answers as FAQPage structured data. Nothing here is a guess: there is
 * no "how long does it take" because the roadmaps don't record study time.
 */
import { levelLabel, type Roadmap } from "@/lib/roadmap";

export type Faq = { q: string; a: string };

export function roadmapFaqs(rm: Roadmap, name: string, topics: number): Faq[] {
  const ph = rm.numbered;
  const first = ph[0], last = ph[ph.length - 1];
  const beginner = /^beginner/i.test(rm.def.level);
  return [
    {
      q: `Is the ${name} roadmap free?`,
      a: `Yes. The whole ${name} roadmap is free. You can read every phase without an account; sign in with Google, also free, to tick off topics and save your progress.`,
    },
    {
      q: `What does the ${name} roadmap cover?`,
      a: `${ph.length} phases and ${topics} topics${first && last && first !== last ? `, from ${first.title} to ${last.title}` : ""}. The phases are: ${ph.map((p, i) => `${i + 1}. ${p.title}`).join("; ")}.`,
    },
    {
      q: `Who is the ${name} roadmap for?`,
      a: `Its level is ${levelLabel(rm.def.level)}.${beginner ? " It starts from the basics, so you can begin with no experience." : ""} ${rm.def.tagline}`,
    },
    ...(first ? [{
      q: `Where do I start?`,
      a: `With phase 1, ${first.title}. Each phase builds on the one before, and the tracker always shows the next topic to learn.`,
    }] : []),
    {
      q: "Do I get a certificate?",
      a: `Yes. When you finish every required topic of the ${name} roadmap, you earn a certificate for it, saved in your account.`,
    },
    {
      q: "How do I track my progress?",
      a: "Press Start progress, then tick each topic as you learn it. Your progress is saved to your Google account, so it's the same on every device, and a daily habit tracker helps you keep going.",
    },
  ];
}

export function faqSchema(faqs: Faq[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
}

export function RoadmapFaq({ faqs, name }: { faqs: Faq[]; name: string }) {
  return (
    <section aria-labelledby="faqH" className="wrap pt-20">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)] lg:gap-14">
        <div className="grid content-start gap-2">
          <span className="eyebrow">Questions</span>
          <h2 id="faqH" className="m-0 font-display text-[clamp(1.5rem,3vw,1.9rem)] leading-tight font-bold tracking-[-.02em]">About the {name} roadmap</h2>
        </div>
        <div className="grid content-start gap-3">
          {faqs.map((f, i) => (
            <details key={f.q} name="roadmap-faq" open={i === 0}
              className="group rounded-[18px] border border-line bg-surface/40 transition-colors open:border-[rgb(var(--tint)/.5)] open:bg-[rgb(var(--tint)/.05)]">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-[18px] px-5 py-3 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--tint))] [&::-webkit-details-marker]:hidden">
                <h3 className="m-0 text-[1.02rem] font-semibold">{f.q}</h3>
                <span aria-hidden="true" className="text-muted transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="m-0 px-5 pb-4 leading-relaxed text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
