/*
 * Themed groups of roadmaps, nine each (three full rows of cards on desktop). The roadmaps page shows "Career paths"
 * and "Skills" group by group; a roadmap's page suggests others from its own group.
 */
export type RoadmapGroup = { title: string; slugs: string[] };

export const CAREER_GROUPS: RoadmapGroup[] = [
  { title: "AI & data", slugs: ["ai-engineer", "machine-learning", "ai-data-scientist", "ai-product-builder", "data-engineer", "inference-engineering", "forward-deployed-engineer", "data-analyst", "bi-analyst"] },
  { title: "Software, web & design", slugs: ["software-engineer", "full-stack", "backend", "frontend", "android", "software-architect", "ux-design", "game-developer", "server-side-game-developer"] },
  { title: "DevOps, security & leadership", slugs: ["cyber-security", "devops", "devsecops", "product-manager", "devops-beginner", "engineering-manager", "network-engineer", "devrel", "blockchain"] },
];

export const SKILL_GROUPS: RoadmapGroup[] = [
  { title: "AI, cloud & CS fundamentals", slugs: ["ai-agents", "system-design", "aws", "cloud-computing", "docker", "kubernetes", "datastructures-and-algorithms", "leetcode", "redis"] },
  { title: "Programming languages", slugs: ["python", "typescript", "javascript", "golang", "rust", "java", "kotlin", "cpp", "c"] },
  { title: "Web, mobile & data", slugs: ["nextjs", "nodejs", "flutter", "power-bi", "django", "mongodb", "seo", "angular", "php"] },
];

/** The group a roadmap is in, and up to `n` others from it: the ones listed right after it first, wrapping round. */
export function relatedRoadmaps(slug: string, n = 3): { group: string; slugs: string[] } | null {
  const g = [...CAREER_GROUPS, ...SKILL_GROUPS].find((x) => x.slugs.includes(slug));
  if (!g) return null;
  const i = g.slugs.indexOf(slug);
  const order = [...g.slugs.slice(i + 1), ...g.slugs.slice(0, i)];
  return { group: g.title, slugs: order.slice(0, n) };
}
