/*
 * Themed groups of roadmaps, nine each (three full rows of cards on desktop). The roadmaps page shows "Career paths"
 * and "Skills" group by group; a roadmap's page suggests others from its own group.
 */
export type RoadmapGroup = { title: string; slugs: string[] };

export const CAREER_GROUPS: RoadmapGroup[] = [
  { title: "Software, web & design", slugs: ["software-engineer", "frontend", "backend", "full-stack", "android", "software-architect", "game-developer", "server-side-game-developer", "ux-design"] },
  { title: "AI & data", slugs: ["ai-engineer", "ai-data-scientist", "ai-product-builder", "machine-learning", "inference-engineering", "forward-deployed-engineer", "data-analyst", "data-engineer", "bi-analyst"] },
  { title: "DevOps, security & leadership", slugs: ["devops-beginner", "devops", "devsecops", "cyber-security", "network-engineer", "blockchain", "product-manager", "engineering-manager", "devrel"] },
];

export const SKILL_GROUPS: RoadmapGroup[] = [
  { title: "Programming languages", slugs: ["python", "javascript", "typescript", "java", "c", "cpp", "golang", "rust", "kotlin"] },
  { title: "Web, mobile & data", slugs: ["nextjs", "nodejs", "angular", "django", "flutter", "php", "mongodb", "power-bi", "seo"] },
  { title: "Cloud, systems & CS fundamentals", slugs: ["aws", "cloud-computing", "docker", "kubernetes", "redis", "ai-agents", "system-design", "datastructures-and-algorithms", "leetcode"] },
];

/** The group a roadmap is in, and up to `n` others from it: the ones listed right after it first, wrapping round. */
export function relatedRoadmaps(slug: string, n = 3): { group: string; slugs: string[] } | null {
  const g = [...CAREER_GROUPS, ...SKILL_GROUPS].find((x) => x.slugs.includes(slug));
  if (!g) return null;
  const i = g.slugs.indexOf(slug);
  const order = [...g.slugs.slice(i + 1), ...g.slugs.slice(0, i)];
  return { group: g.title, slugs: order.slice(0, n) };
}
