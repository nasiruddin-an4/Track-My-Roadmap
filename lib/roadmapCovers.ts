import "server-only";
import { existsSync } from "node:fs";
import path from "node:path";
import {
  siAndroid, siAngular, siC, siCplusplus, siDjango, siDocker, siFlutter, siGo, siJavascript, siKotlin, siKubernetes,
  siLeetcode, siMongodb, siNextdotjs, siNodedotjs, siOpenjdk, siPhp, siPython, siRedis, siRust, siTypescript,
  type SimpleIcon,
} from "simple-icons";
import type { CoverIconKey } from "@/components/roadmap/coverIcons";

/**
 * The picture on a roadmap card's cover: the technology's logo for a skill (from Simple Icons, CC0), or a themed
 * animated icon for a career path, plus an accent colour. Colours are picked by hand so every one reads on the dark
 * theme (some brand colours, like Next.js or Rust black, would disappear). Server-only, so the logo set never ships to
 * the browser: the card gets just the path data it needs.
 */
export type RoadmapCover = {
  /** accent as "r g b", for rgb(var(--tint) / alpha) */
  tint: string;
  /** an illustration for the cover, if one is in public/covers/ (e.g. /covers/python.webp) */
  image?: string;
  logo?: { path: string; title: string };
  icon?: CoverIconKey;
};

type Entry = { tint: string; logo?: SimpleIcon; icon?: CoverIconKey };

const COVERS: Record<string, Entry> = {
  // skills with a logo
  angular: { tint: "#E23237", logo: siAngular },
  c: { tint: "#A8B9CC", logo: siC },
  cpp: { tint: "#659AD2", logo: siCplusplus },
  django: { tint: "#44B78B", logo: siDjango },
  docker: { tint: "#2496ED", logo: siDocker },
  flutter: { tint: "#54C5F8", logo: siFlutter },
  golang: { tint: "#00ADD8", logo: siGo },
  java: { tint: "#F89820", logo: siOpenjdk },
  javascript: { tint: "#F7DF1E", logo: siJavascript },
  kotlin: { tint: "#9B7BFF", logo: siKotlin },
  kubernetes: { tint: "#5B8DEF", logo: siKubernetes },
  leetcode: { tint: "#FFA116", logo: siLeetcode },
  mongodb: { tint: "#47A248", logo: siMongodb },
  nextjs: { tint: "#E2E8F0", logo: siNextdotjs },
  nodejs: { tint: "#5FA04E", logo: siNodedotjs },
  php: { tint: "#8F93D2", logo: siPhp },
  python: { tint: "#FFD43B", logo: siPython },
  redis: { tint: "#FF4438", logo: siRedis },
  rust: { tint: "#DEA584", logo: siRust },
  typescript: { tint: "#4A8FE0", logo: siTypescript },
  android: { tint: "#3DDC84", logo: siAndroid },

  // skills without a logo
  "ai-agents": { tint: "#38A9FF", icon: "bot" },
  aws: { tint: "#FF9900", icon: "cloud" },
  "cloud-computing": { tint: "#5CCFD9", icon: "cloud" },
  "datastructures-and-algorithms": { tint: "#43D399", icon: "binary" },
  "power-bi": { tint: "#F2C811", icon: "chartColumn" },
  seo: { tint: "#43D399", icon: "trendingUp" },
  "system-design": { tint: "#7C95FF", icon: "blocks" },

  // career paths
  "ai-data-scientist": { tint: "#B07CFF", icon: "chartScatter" },
  "ai-engineer": { tint: "#FF9F1C", icon: "sparkles" },
  "ai-product-builder": { tint: "#FF5FA2", icon: "rocket" },
  "bi-analyst": { tint: "#F2C811", icon: "chartBar" },
  blockchain: { tint: "#8F93D2", icon: "link" },
  "cyber-security": { tint: "#43D399", icon: "shield" },
  "data-analyst": { tint: "#5CCFD9", icon: "chartLine" },
  "data-engineer": { tint: "#7C95FF", icon: "cog" },
  "devops-beginner": { tint: "#5CCFD9", icon: "infinity" },
  devops: { tint: "#7C95FF", icon: "infinity" },
  devrel: { tint: "#FF8A4C", icon: "megaphone" },
  devsecops: { tint: "#43D399", icon: "fingerprint" },
  "engineering-manager": { tint: "#F2A462", icon: "users" },
  "forward-deployed-engineer": { tint: "#FF8A4C", icon: "compass" },
  frontend: { tint: "#2DD4BF", icon: "layout" },
  backend: { tint: "#5B8CFF", icon: "router" },
  "full-stack": { tint: "#7C95FF", icon: "layers" },
  "game-developer": { tint: "#FF6B9A", icon: "zap" },
  "inference-engineering": { tint: "#AE9BFF", icon: "gauge" },
  "machine-learning": { tint: "#AE9BFF", icon: "wand" },
  "network-engineer": { tint: "#5CCFD9", icon: "router" },
  "product-manager": { tint: "#F2C811", icon: "lightbulb" },
  "server-side-game-developer": { tint: "#FF6B9A", icon: "globe" },
  "software-architect": { tint: "#F2A462", icon: "pencilRuler" },
  "software-engineer": { tint: "#8B7BFF", icon: "terminal" },
  "ux-design": { tint: "#FF6B9A", icon: "palette" },
};

const rgb = (hex: string) => {
  const n = parseInt(hex.replace("#", ""), 16);
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
};

/** The illustration for a roadmap, if a file for it is in public/covers/. Checked once per slug at build/render time. */
function coverImage(slug: string): string | undefined {
  for (const ext of ["webp", "png", "jpg"]) {
    if (existsSync(path.join(process.cwd(), "public", "covers", `${slug}.${ext}`))) return `/covers/${slug}.${ext}`;
  }
  return undefined;
}

/** The cover for a roadmap. Unknown slugs fall back to the route (career) or terminal (skill) icon. */
export function roadmapCover(slug: string, category: string): RoadmapCover {
  const e = COVERS[slug];
  const image = coverImage(slug);
  if (!e) return { ...(category === "Skill" ? { tint: rgb("#F2A462"), icon: "terminal" as const } : { tint: rgb("#7C95FF"), icon: "route" as const }), ...(image ? { image } : {}) };
  return {
    tint: rgb(e.tint),
    ...(image ? { image } : {}),
    ...(e.logo ? { logo: { path: e.logo.path, title: e.logo.title } } : {}),
    ...(e.icon ? { icon: e.icon } : {}),
  };
}
