import type { Metadata } from "next";
import { AiChat } from "@/components/ai/AiChat";
import { guideRoadmaps } from "@/lib/guideRoadmaps";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta(
  "AI Tutor",
  "Tell the AI Tutor what you want to become. It recommends the right free tech career roadmap and tells you where to start.",
  "/ai",
);

/** The AI Tutor, full page. Linked from the navbar and the floating "Ask AI Tutor" button. */
export default function AiPage() {
  return <AiChat roadmaps={guideRoadmaps()} />;
}
