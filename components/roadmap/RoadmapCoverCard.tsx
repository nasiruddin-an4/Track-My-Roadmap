"use client";

import { AnimateIcon } from "@animate-ui/react/icons";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "@/components/animate-ui/icons/arrow-right";
import { BookOpen } from "@/components/animate-ui/icons/book-open";
import { ChartColumnIncreasing } from "@/components/animate-ui/icons/chart-column-increasing";
import { Layers } from "@/components/animate-ui/icons/layers";
import { Star } from "@/components/animate-ui/icons/star";
import { levelLabel } from "@/lib/roadmap";
import type { RoadmapCover } from "@/lib/roadmapCovers";
import { COVER_ICONS } from "./coverIcons";

export type CoverCardRoadmap = {
  slug: string;
  title: string;
  tagline: string;
  category: string;
  level: string;
  phases: number;
  topics: number;
  featured: boolean;
  cover: RoadmapCover;
};


/**
 * A roadmap card with a big picture on top: the roadmap's illustration (public/covers/<slug>.*) when there is one,
 * otherwise a drawn scene in its colour with its logo or icon. The whole card is tinted in that colour. Hovering lifts
 * it, zooms the picture, plays the animated icons and brings in the arrow (always shown on touch screens).
 */
export function RoadmapCoverCard({ rm, pct }: { rm: CoverCardRoadmap; /** Percent done on this device; omit when nothing is ticked. */ pct?: number | null }) {
  return (
    <AnimateIcon animateOnHover asChild>
      <Link
        href={`/roadmaps/${rm.slug}`}
        style={{
          "--tint": rm.cover.tint,
          background: "linear-gradient(180deg, rgb(var(--tint) / .26), rgb(var(--tint) / .10) 60%, rgb(var(--tint) / .06)), #111a30",
        } as React.CSSProperties}
        className="group relative isolate flex h-full flex-col overflow-hidden rounded-md border-[1.5px] border-[rgb(var(--tint)/.55)] transition duration-300 hover:-translate-y-1 hover:border-[rgb(var(--tint)/.95)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--tint))] motion-reduce:hover:translate-y-0"
      >
        {/* picture */}
        <div className="relative aspect-video overflow-hidden">
          <RoadmapCoverArt cover={rm.cover} sizes="(min-width: 1024px) 420px, (min-width: 640px) 50vw, 100vw" />
          <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#111a30]/70 to-transparent" />
          {pct != null && (
            <>
              <span className="absolute top-3.5 left-3.5 inline-flex items-center gap-1 rounded-full bg-[#0B1226]/80 px-2.5 py-1 font-mono text-[.72rem] font-semibold text-done ring-1 ring-done/40 backdrop-blur">
                {pct === 100 ? "Done" : `${pct}% done`}
              </span>
              <span className="absolute inset-x-0 bottom-0 h-1 bg-black/40" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Your progress">
                <i className="block h-full bg-done" style={{ width: Math.max(pct, 3) + "%" }} />
              </span>
            </>
          )}
          {rm.featured && (
            <span className="absolute top-3.5 right-3.5 inline-flex items-center gap-1 rounded-full bg-[#FFC53D] px-2.5 py-1 text-[.72rem] font-bold text-[#2A1C00] shadow-[0_6px_16px_rgba(0,0,0,.35)]">
              <Star size={11} fill="currentColor" aria-hidden="true" /> Featured
            </span>
          )}
        </div>

        {/* text */}
        <div className="flex flex-1 flex-col gap-1 px-5 pt-3.5 pb-5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="m-0 font-display text-[1.32rem] leading-tight font-bold tracking-[-.02em]">{rm.title}</h3>
            <span aria-hidden="true" className="grid size-9 flex-none place-items-center rounded-full bg-[rgb(var(--tint))] text-[#0F172A] opacity-0 -translate-x-2 transition duration-300 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100 motion-reduce:translate-x-0 motion-reduce:transition-none [@media(hover:none)]:translate-x-0 [@media(hover:none)]:opacity-100">
              <ArrowRight size={17} strokeWidth={2.4} />
            </span>
          </div>
          <p className="m-0 line-clamp-2 text-[.9rem] leading-relaxed text-ink/75">{rm.tagline}</p>
          <ul className="m-0 mt-auto flex list-none flex-wrap gap-1.5 p-0 pt-3.5 text-[.74rem] font-medium whitespace-nowrap">
            <Pill icon={<Layers size={14} aria-hidden="true" />}>{rm.phases} phases</Pill>
            <Pill icon={<BookOpen size={14} aria-hidden="true" />}>{rm.topics} topics</Pill>
            <Pill icon={<ChartColumnIncreasing size={14} aria-hidden="true" />}>{levelLabel(rm.level)}</Pill>
          </ul>
        </div>
      </Link>
    </AnimateIcon>
  );
}

function Pill({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="inline-flex items-center gap-1 rounded-full bg-black/20 px-2.5 py-1.5 ring-1 ring-[rgb(var(--tint)/.28)]">
      <span className="text-[rgb(var(--tint))]">{icon}</span>
      {children}
    </li>
  );
}

/**
 * A roadmap's cover picture, filling its (position: relative) box: the illustration if there is one, else the drawn
 * scene. Set --tint on a parent. Used by the cards and the big picture on a roadmap's own page.
 */
export function RoadmapCoverArt({ cover, sizes, priority = false }: { cover: RoadmapCover; sizes: string; priority?: boolean }) {
  return cover.image
    ? <Image src={cover.image} alt="" fill sizes={sizes} priority={priority}
        className="object-cover transition duration-700 group-hover:scale-[1.06] motion-reduce:transition-none" />
    : <CoverScene cover={cover} />;
}

/**
 * The drawn picture for roadmaps without an illustration: a bright wash in the roadmap's colour with soft light, a dot
 * grid, a dashed route and two glass panels, the front one holding the glowing logo or icon.
 */
function CoverScene({ cover }: { cover: RoadmapCover }) {
  return (
    <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(90%_120%_at_68%_20%,rgb(var(--tint)/.85),rgb(var(--tint)/.32)_45%,transparent_75%),linear-gradient(135deg,rgb(var(--tint)/.5),#0B1226_85%)]">
      <span className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/.16)_1px,transparent_1px)] [background-size:16px_16px] [mask-image:radial-gradient(70%_90%_at_60%_40%,#000,transparent)]" />
      {/* soft lights */}
      <span className="absolute -top-10 left-[12%] size-28 rounded-full bg-white/20 blur-2xl" />
      <span className="absolute -bottom-12 right-[8%] size-32 rounded-full bg-[rgb(var(--tint))] opacity-40 blur-3xl" />
      {/* route with a flag at the end */}
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 400 156" preserveAspectRatio="xMidYMid slice" fill="none">
        <path d="M-10 140 C 60 140, 70 96, 130 100 S 230 120, 290 70 S 360 26, 410 30" stroke="rgb(255 255 255 / .35)" strokeWidth="2.5" strokeDasharray="4 7" strokeLinecap="round" />
        <circle cx="130" cy="100" r="5" fill="rgb(255 255 255 / .8)" />
        <circle cx="290" cy="70" r="5" fill="rgb(255 255 255 / .55)" />
        <path d="M352 40V18l14 5-14 5" stroke="rgb(255 255 255 / .8)" strokeWidth="2" strokeLinejoin="round" fill="rgb(255 255 255 / .5)" />
      </svg>
      {/* glass panels */}
      <span className="absolute top-[calc(50%-42px)] left-1/2 h-[92px] w-[132px] -translate-x-[30%] rotate-[9deg] rounded-[18px] border border-white/20 bg-white/[.07] backdrop-blur-sm transition-transform duration-500 group-hover:rotate-[14deg] motion-reduce:transition-none" />
      <span className="absolute top-[calc(50%-49px)] left-1/2 grid h-[98px] w-[138px] -translate-x-1/2 -rotate-[5deg] place-items-center rounded-[20px] border border-white/30 bg-white/[.12] text-white shadow-[0_16px_40px_-10px_rgba(0,0,0,.5)] backdrop-blur-md transition-transform duration-500 group-hover:rotate-0 group-hover:scale-105 motion-reduce:transition-none">
        <span className="[filter:drop-shadow(0_0_14px_rgb(var(--tint)))_drop-shadow(0_2px_4px_rgba(0,0,0,.3))]">
          <CoverMark cover={cover} size={52} />
        </span>
      </span>
    </div>
  );
}

/**
 * A small square version of a roadmap's cover, for lists: the illustration if there is one, else the logo or icon on
 * a wash of the roadmap's colour. Fills its (position: relative) box; set --tint on a parent.
 */
export function RoadmapCoverThumb({ cover, size }: { cover: RoadmapCover; size: number }) {
  return cover.image
    ? <Image src={cover.image} alt="" fill sizes={`${size * 2}px`} className="object-cover" />
    : (
      <span aria-hidden="true" className="absolute inset-0 grid place-items-center bg-[radial-gradient(100%_100%_at_70%_15%,rgb(var(--tint)/.8),rgb(var(--tint)/.3)_55%,#0B1226)] text-white">
        <CoverMark cover={cover} size={Math.round(size * 0.46)} />
      </span>
    );
}

/** The roadmap's logo (filled brand mark) or its animated icon. */
function CoverMark({ cover, size }: { cover: RoadmapCover; size: number }) {
  if (cover.logo) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d={cover.logo.path} />
      </svg>
    );
  }
  const Icon = COVER_ICONS[cover.icon ?? "route"];
  return <Icon size={size} strokeWidth={1.7} aria-hidden="true" />;
}
