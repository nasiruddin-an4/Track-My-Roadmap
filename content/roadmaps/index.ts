/*
 * The roadmap catalogue. To add a roadmap: create a JSON file in data/
 * (same shape as software-engineer.json), then run scripts/gen-roadmap-index.mjs.
 */
import { buildRoadmap, type Roadmap } from "@/lib/roadmap";
import { ROADMAP_DEFS } from "./data";

export const FEATURED_ROADMAP_SLUGS = ["ai-engineer", "software-engineer", "frontend"];

/**
 * Every list of roadmaps (home, /roadmaps "Recommended", llms.txt) follows this order: what people most want to learn
 * now first, led by AI. Reorder here when demand shifts; a roadmap left out goes to the end, A to Z.
 */
export const DEMAND_ORDER = [
  "ai-engineer", "ai-agents", "software-engineer", "machine-learning", "full-stack", "python", "ai-data-scientist",
  "ai-product-builder", "data-engineer", "cyber-security", "backend", "frontend", "devops", "inference-engineering",
  "forward-deployed-engineer", "system-design", "data-analyst", "typescript", "nextjs", "aws", "cloud-computing", "docker",
  "kubernetes", "devsecops", "datastructures-and-algorithms", "javascript", "nodejs", "golang", "rust", "product-manager",
  "android", "flutter", "java", "kotlin", "software-architect", "ux-design", "bi-analyst", "power-bi", "django", "leetcode",
  "devops-beginner", "engineering-manager", "network-engineer", "redis", "mongodb", "seo", "cpp", "c", "game-developer",
  "server-side-game-developer", "devrel", "blockchain", "angular", "php",
];

const rank = (slug: string) => {
  const i = DEMAND_ORDER.indexOf(slug);
  return i === -1 ? DEMAND_ORDER.length : i;
};

export const ROADMAPS = ROADMAP_DEFS
  .map(buildRoadmap)
  .sort((a, b) => rank(a.def.slug) - rank(b.def.slug) || a.def.title.localeCompare(b.def.title));

export function getRoadmap(slug: string): Roadmap | undefined {
  return ROADMAPS.find((r) => r.def.slug === slug);
}

/** Planned roadmaps shown on the home page as "Coming soon". */
export const COMING_SOON: { title: string; tagline: string; category: string }[] = [];
