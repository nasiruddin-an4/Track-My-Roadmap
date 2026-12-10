"use client";

import { Binary } from "@/components/animate-ui/icons/binary";
import { Blocks } from "@/components/animate-ui/icons/blocks";
import { Bot } from "@/components/animate-ui/icons/bot";
import { ChartBar } from "@/components/animate-ui/icons/chart-bar";
import { ChartColumn } from "@/components/animate-ui/icons/chart-column";
import { ChartLine } from "@/components/animate-ui/icons/chart-line";
import { ChartScatter } from "@/components/animate-ui/icons/chart-scatter";
import { CloudUpload } from "@/components/animate-ui/icons/cloud-upload";
import { Cog } from "@/components/animate-ui/icons/cog";
import { Compass } from "@/components/animate-ui/icons/compass";
import { Fingerprint } from "@/components/animate-ui/icons/fingerprint";
import { Gauge } from "@/components/animate-ui/icons/gauge";
import { Globe } from "@/components/animate-ui/icons/globe";
import { InfinityIcon } from "@/components/animate-ui/icons/infinity";
import { Layers } from "@/components/animate-ui/icons/layers";
import { LayoutTemplate } from "@/components/animate-ui/icons/layout-template";
import { Lightbulb } from "@/components/animate-ui/icons/lightbulb";
import { Link as LinkIcon } from "@/components/animate-ui/icons/link";
import { Megaphone } from "@/components/animate-ui/icons/megaphone";
import { Palette } from "@/components/animate-ui/icons/palette";
import { PencilRuler } from "@/components/animate-ui/icons/pencil-ruler";
import { Rocket } from "@/components/animate-ui/icons/rocket";
import { Route } from "@/components/animate-ui/icons/route";
import { Router } from "@/components/animate-ui/icons/router";
import { ShieldCheck } from "@/components/animate-ui/icons/shield-check";
import { Sparkles } from "@/components/animate-ui/icons/sparkles";
import { Terminal } from "@/components/animate-ui/icons/terminal";
import { TrendingUp } from "@/components/animate-ui/icons/trending-up";
import { Users } from "@/components/animate-ui/icons/users";
import { WandSparkles } from "@/components/animate-ui/icons/wand-sparkles";
import { Zap } from "@/components/animate-ui/icons/zap";

/** Animated icons used on roadmap card covers, by key (lib/roadmapCovers.ts picks the key for each roadmap). */
export const COVER_ICONS = {
  binary: Binary,
  blocks: Blocks,
  bot: Bot,
  chartBar: ChartBar,
  chartColumn: ChartColumn,
  chartLine: ChartLine,
  chartScatter: ChartScatter,
  cloud: CloudUpload,
  cog: Cog,
  compass: Compass,
  fingerprint: Fingerprint,
  gauge: Gauge,
  globe: Globe,
  infinity: InfinityIcon,
  layers: Layers,
  layout: LayoutTemplate,
  lightbulb: Lightbulb,
  link: LinkIcon,
  megaphone: Megaphone,
  palette: Palette,
  pencilRuler: PencilRuler,
  rocket: Rocket,
  route: Route,
  router: Router,
  shield: ShieldCheck,
  sparkles: Sparkles,
  terminal: Terminal,
  trendingUp: TrendingUp,
  users: Users,
  wand: WandSparkles,
  zap: Zap,
} as const;

export type CoverIconKey = keyof typeof COVER_ICONS;
