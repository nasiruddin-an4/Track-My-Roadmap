import type { GuideRoadmap } from "@/components/ai/AiChat";
import { ROADMAPS } from "@/content/roadmaps";
import { roadmapCover } from "@/lib/roadmapCovers";
import { topicCount } from "@/lib/roadmap";

/** The roadmap facts the AI Tutor's cards need (server only: it reads every roadmap). */
export function guideRoadmaps(): GuideRoadmap[] {
  return ROADMAPS.map((rm) => {
    const cover = roadmapCover(rm.def.slug, rm.def.category);
    return {
    slug: rm.def.slug,
    title: rm.def.title,
    tagline: rm.def.tagline,
    category: rm.def.category,
    level: rm.def.level,
    phaseTitles: rm.numbered.map((ph) => ph.title),
    localKey: rm.def.localKey,
    phases: rm.numbered.length,
    topics: topicCount(rm),
    tint: cover.tint,
    ...(cover.image ? { image: cover.image } : {}),
    ...(cover.logo ? { logo: cover.logo.path } : {}),
  };
  });
}
