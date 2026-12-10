import type { Metadata } from "next";
import { RoadmapBrowser } from "@/components/roadmap/RoadmapBrowser";
import { SiteFooter } from "@/components/SiteFooter";
import { COMING_SOON, FEATURED_ROADMAP_SLUGS, ROADMAPS } from "@/content/roadmaps";
import { progressUnits, topicCount } from "@/lib/roadmap";
import { roadmapCover } from "@/lib/roadmapCovers";
import { pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta(
  "Tech Career Roadmaps",
  "Browse free, step-by-step roadmaps for tech careers like Software Engineer, AI Engineer and Frontend Developer. Track every topic, phase by phase.",
  "/roadmaps",
);

export default function RoadmapsPage() {
  return (
    <>
      <div className="wrap pt-8 sm:pt-10">
        <RoadmapBrowser
          heading={<>Find your <span className="text-highlight">roadmap</span></>}
          comingSoon={COMING_SOON}
          roadmaps={ROADMAPS.map((rm) => ({
            slug: rm.def.slug,
            title: rm.def.title,
            tagline: rm.def.tagline,
            category: rm.def.category,
            level: rm.def.level,
            years: rm.def.years,
            phases: rm.numbered.length,
            topics: topicCount(rm),
            featured: FEATURED_ROADMAP_SLUGS.includes(rm.def.slug),
            keywords: rm.phases.map((p) => p.title).join(" "),
            localKey: rm.def.localKey,
            units: progressUnits(rm),
            cover: roadmapCover(rm.def.slug, rm.def.category),
          }))}
        />
      </div>
      <SiteFooter />
    </>
  );
}
