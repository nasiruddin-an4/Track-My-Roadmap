import { ImageResponse } from "next/og";
import type { ReactNode } from "react";
import { ROADMAPS, getRoadmap } from "@/content/roadmaps";
import { DAILY_LIMIT } from "@/lib/assistant/limit";
import { dataUrl, outfit } from "@/lib/ogAssets";
import { topicCount, type Roadmap } from "@/lib/roadmap";
import { roadmapCover, type RoadmapCover } from "@/lib/roadmapCovers";
import { TOOL_GROUPS, TOOLS, type Tool } from "@/lib/tools/registry";

/*
 * The share image (1200×630 PNG) for every public page, drawn from the site's own data: /og is the home page's,
 * /og/roadmaps/frontend the Frontend roadmap's, /og/tools/merge-pdf the PDF merger's, and so on. pageMeta() points
 * each page here. Only known pages get an image, so nobody can make one say something else.
 */

const W = 1200, H = 630;
const INK = "#F1F5F9", MUTED = "#AAB8CC", FAINT = "#7E8DA5", LINE = "#3B4B68", CHIP = "#17243A";
const GREEN = "#43D399", ORANGE = "#FF7130";

type Stat = [value: string, label: string];
type Page = { kicker: string; title: string; sub: string; stats: Stat[]; art: Art };
type Art =
  | { kind: "roadmap"; rm: Roadmap }
  | { kind: "covers"; slugs: string[] }
  | { kind: "groups" }
  | { kind: "steps"; tool: Tool }
  | { kind: "calendar" }
  | { kind: "chat" }
  | { kind: "route" };

const careers = ROADMAPS.filter((r) => r.def.category === "Career path").length;
const allTopics = ROADMAPS.reduce((n, r) => n + topicCount(r), 0);
const topSlugs = ROADMAPS.slice(0, 4).map((r) => r.def.slug);
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
const fmt = (n: number) => n.toLocaleString("en-US");

function roadmapTitle(rm: Roadmap) {
  return rm.def.slug === "software-engineer" ? "Software Engineering roadmap" : `${rm.def.title} roadmap`;
}

/** What one page's image says. null: not a page with a share image. */
function pageFor(path: string[]): Page | null {
  const [a, b, ...rest] = path;
  if (rest.length) return null;

  if (!a) return {
    kicker: "Free roadmaps and habit tracker",
    title: "Know what to learn next. Show up every day.",
    sub: "Free tech career roadmaps you tick off topic by topic, a daily habit tracker, and free tools.",
    stats: [[String(ROADMAPS.length), "roadmaps"], [fmt(allTopics), "topics"], [String(TOOLS.length), "free tools"]],
    art: { kind: "covers", slugs: topSlugs },
  };

  if (a === "roadmaps" && !b) return {
    kicker: "Roadmaps",
    title: "Free tech career roadmaps",
    sub: "Career paths and skill roadmaps, phase by phase. Tick off each topic and always see what to learn next.",
    stats: [[String(careers), "career paths"], [String(ROADMAPS.length - careers), "skills"], [fmt(allTopics), "topics"]],
    art: { kind: "covers", slugs: topSlugs },
  };

  if (a === "roadmaps") {
    const rm = getRoadmap(b);
    if (!rm) return null;
    return {
      kicker: rm.def.category === "Skill" ? "Skill roadmap" : "Career path",
      title: roadmapTitle(rm) + (rm.def.years ? ` ${rm.def.years}` : ""),
      sub: rm.def.tagline,
      stats: [[String(rm.numbered.length), "phases"], [String(topicCount(rm)), "topics"], [rm.def.level, "level"]],
      art: { kind: "roadmap", rm },
    };
  }

  if (a === "tools" && !b) return {
    kicker: "Free tools",
    title: "Free tools for Bangladesh paperwork",
    sub: "Resize photos and signatures, compress images, merge PDFs, write applications and convert Bijoy to Unicode.",
    stats: [[String(TOOLS.length), "tools"], ["No", "sign-up"], ["Free", "always"]],
    art: { kind: "groups" },
  };

  if (a === "tools") {
    const tool = TOOLS.find((t) => t.slug === b);
    if (!tool) return null;
    const group = TOOL_GROUPS.find((g) => g.key === tool.group);
    return {
      kicker: group ? group.title : "Free tool",
      title: tool.heading,
      sub: tool.summary,
      stats: tool.onDevice === false ? [["Free", "with sign-in"], ["AI", "reads it"]] : [["Free", "no sign-up"], ["0", "uploads"]],
      art: { kind: "steps", tool },
    };
  }

  if (b) return null;
  switch (a) {
    case "habits": return {
      kicker: "Habit tracker",
      title: "A daily habit tracker for learners",
      sub: "Tick off today’s habits, keep your streak, see your month fill in, and track mood and motivation.",
      stats: [["Daily", "checklist"], ["Streaks", "and perfect days"]],
      art: { kind: "calendar" },
    };
    case "ai": return {
      kicker: "AI Tutor",
      title: "Ask the AI Tutor what to learn next",
      sub: `Tell it what you want to become. It picks the right one of ${ROADMAPS.length} free roadmaps and tells you where to start.`,
      stats: [[String(DAILY_LIMIT.guest), "free questions a day"], [String(DAILY_LIMIT.member), "when signed in"]],
      art: { kind: "chat" },
    };
    case "privacy": return { kicker: "Privacy", title: "Privacy policy", sub: "What Track My Roadmap collects when you sign in, how it is used and stored, and how to delete it.", stats: [], art: { kind: "route" } };
    case "terms": return { kicker: "Terms", title: "Terms of service", sub: "The terms for using Track My Roadmap: free roadmaps, progress tracking and a habit tracker.", stats: [], art: { kind: "route" } };
    case "login": return { kicker: "Log in", title: "Pick up where you left off", sub: "Log in with Google to see your roadmaps and habits on any device.", stats: [], art: { kind: "route" } };
    case "signup": return { kicker: "Sign up", title: "Save your progress, free", sub: "Create a free account with Google and keep your roadmap and habit progress on every device.", stats: [], art: { kind: "route" } };
    default: return null;
  }
}

export async function GET(request: Request, { params }: { params: Promise<{ path?: string[] }> }) {
  const page = pageFor((await params).path ?? []);
  if (!page) return new Response("Not found", { status: 404 });

  const origin = new URL(request.url).origin;
  const slugs = page.art.kind === "roadmap" ? [page.art.rm.def.slug] : page.art.kind === "covers" ? page.art.slugs : [];
  const [logo, fonts, covers] = await Promise.all([
    dataUrl(`${origin}/brand/logo-on-dark-solid.png`),
    outfit(),
    Promise.all(slugs.map((slug) => coverFor(origin, slug))),
  ]);
  const coverOf = Object.fromEntries(slugs.map((slug, i) => [slug, covers[i]]));

  const titleSize = page.title.length > 40 ? 50 : page.title.length > 28 ? 56 : 64;
  return new ImageResponse(
    <div style={{ width: W, height: H, display: "flex", flexDirection: "column", padding: "44px 64px 40px", color: INK, fontFamily: fonts.length ? "Outfit" : undefined,
      background: "radial-gradient(circle at 90% 6%, rgba(124,149,255,.26), rgba(124,149,255,0) 52%), radial-gradient(circle at 4% 100%, rgba(67,211,153,.14), rgba(67,211,153,0) 40%), linear-gradient(135deg, #111B31, #0A1020)" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", height: 60 }}>
        {logo
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={logo} width={210} height={60} alt="" />
          : <div style={{ fontSize: 26, fontWeight: 700, color: "#FF5A00", letterSpacing: 3 }}>TRACK MY ROADMAP</div>}
        <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 18px", background: CHIP, border: `1px solid ${LINE}`, borderRadius: 24 }}>
          <div style={{ width: 9, height: 9, borderRadius: 9, background: ORANGE }} />
          <div style={{ fontSize: 15, fontWeight: 700, color: "#D6DEEB", letterSpacing: 1.5 }}>{page.kicker.toUpperCase()}</div>
        </div>
      </div>

      <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "space-between", gap: 48 }}>
        <div style={{ display: "flex", flexDirection: "column", width: 560 }}>
          <div style={{ fontSize: titleSize, fontWeight: 700, lineHeight: 1.06, letterSpacing: -1.5 }}>{cut(page.title, 60)}</div>
          <div style={{ fontSize: 23, lineHeight: 1.4, color: MUTED, marginTop: 18 }}>{cut(page.sub, 130)}</div>
          {page.stats.length > 0 && (
            <div style={{ display: "flex", gap: 30, marginTop: 30 }}>
              {page.stats.map(([v, l], i) => (
                <div key={l} style={{ display: "flex", flexDirection: "column" }}>
                  <div style={{ fontSize: v.length > 8 ? 26 : 34, fontWeight: 700, lineHeight: 1, color: i === 0 ? GREEN : INK }}>{v}</div>
                  <div style={{ fontSize: 16, color: FAINT, marginTop: 6 }}>{l}</div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div style={{ display: "flex", width: 470, height: 330, flexShrink: 0, alignItems: "center" }}>{art(page.art, coverOf)}</div>
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontWeight: 600, color: FAINT }}>
        <span style={{ fontSize: 18 }}>trackmyroadmap.com</span>
        <span style={{ color: "#65758D", fontSize: 13, letterSpacing: 1.4 }}>SMALL STEPS. REAL PROGRESS.</span>
      </div>
    </div>,
    {
      width: W, height: H, fonts: fonts.length ? fonts : undefined,
      // the image only changes when the site is redeployed, and each deploy gets a fresh CDN cache
      headers: { "Cache-Control": "public, max-age=86400, s-maxage=31536000, stale-while-revalidate=86400" },
    },
  );
}

/* ---------- the picture on the right ---------- */

type Cover = { cover: RoadmapCover; src: string | null };

/** A roadmap's cover: its illustration fetched over HTTP (files on disk may be missing in a serverless function), plus its colour and logo for when there's none. */
async function coverFor(origin: string, slug: string): Promise<Cover> {
  const cover = roadmapCover(slug, getRoadmap(slug)?.def.category ?? "");
  return { cover, src: cover.image ? await dataUrl(`${origin}${cover.image}`) : null };
}

function CoverBox({ c, title, w, h, r, children }: { c?: Cover; title: string; w: number; h: number; r: number; children?: ReactNode }) {
  const [cr, cg, cb] = (c?.cover.tint ?? "124 149 255").split(" ").map(Number);
  const mark = Math.round(Math.min(w, h) * 0.4);
  return (
    <div style={{ display: "flex", position: "relative", width: w, height: h, flexShrink: 0, borderRadius: r, overflow: "hidden", alignItems: "center", justifyContent: "center",
      border: `1px solid rgba(${cr},${cg},${cb},.5)`, background: `linear-gradient(135deg, rgba(${cr},${cg},${cb},.9), #0B1226)` }}>
      {c?.src
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={c.src} width={w} height={h} style={{ position: "absolute", left: 0, top: 0, width: w, height: h, objectFit: "cover" }} alt="" />
        : c?.cover.logo
          ? <svg width={mark} height={mark} viewBox="0 0 24 24"><path d={c.cover.logo.path} fill="#fff" fillOpacity={0.92} /></svg>
          : <div style={{ fontSize: mark, fontWeight: 700, color: "#fff" }}>{title.charAt(0)}</div>}
      {children}
    </div>
  );
}

function Panel({ children, fit = false }: { children: ReactNode; fit?: boolean }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", width: 470, ...(fit ? {} : { height: 330 }), padding: 28, borderRadius: 24, background: "rgba(23,36,58,.82)", border: `1px solid ${LINE}` }}>
      {children}
    </div>
  );
}

function art(a: Art, covers: Record<string, Cover>): ReactNode {
  switch (a.kind) {
    case "roadmap": {
      const { rm } = a;
      const n = rm.numbered.length;
      const X0 = 14, X1 = 442;
      const xAt = (i: number) => (n <= 1 ? (X0 + X1) / 2 : X0 + ((X1 - X0) * i) / (n - 1));
      return (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <CoverBox c={covers[rm.def.slug]} title={rm.def.title} w={470} h={250} r={22} />
          {/* one stop per phase; the first is where you start */}
          <div style={{ display: "flex", flexDirection: "column" }}>
            <svg width="456" height="30" viewBox="0 0 456 30">
              <line x1={X0} y1="15" x2={X1} y2="15" stroke="#2B3A52" strokeWidth="5" strokeLinecap="round" />
              {rm.numbered.map((_, i) => i === 0
                ? <circle key={i} cx={xAt(i)} cy="15" r="11" fill="#0D172A" stroke={ORANGE} strokeWidth="5" />
                : <circle key={i} cx={xAt(i)} cy="15" r="7" fill="#0D172A" stroke="#55657F" strokeWidth="3" />)}
            </svg>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 15, color: FAINT, marginTop: 4 }}>
              <span>{`Start: ${cut(rm.numbered[0]?.title ?? "Phase 1", 30)}`}</span>
              <span>{`Phase ${n}`}</span>
            </div>
          </div>
        </div>
      );
    }
    case "covers":
      return (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 14, width: 470 }}>
          {a.slugs.map((slug) => {
            const title = getRoadmap(slug)?.def.title ?? slug;
            return (
              <CoverBox key={slug} c={covers[slug]} title={title} w={228} h={158} r={18}>
                <div style={{ display: "flex", position: "absolute", left: 10, bottom: 10, padding: "6px 12px", background: "rgba(11,18,38,.86)", border: "1px solid rgba(255,255,255,.14)", borderRadius: 12, fontSize: 16, fontWeight: 600 }}>
                  {cut(title, 22)}
                </div>
              </CoverBox>
            );
          })}
        </div>
      );
    case "groups":
      return (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 14, width: 470 }}>
          {TOOL_GROUPS.map((g, i) => (
            <div key={g.key} style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 228, height: 100, padding: "16px 18px", borderRadius: 18, background: "rgba(23,36,58,.82)", border: `1px solid ${LINE}` }}>
              <div style={{ width: 10, height: 10, borderRadius: 10, background: i % 2 ? ORANGE : GREEN }} />
              <div style={{ display: "flex", flexDirection: "column" }}>
                <div style={{ fontSize: 19, fontWeight: 700 }}>{g.short}</div>
                <div style={{ fontSize: 14, color: FAINT }}>{((n) => `${n} ${n === 1 ? "tool" : "tools"}`)(TOOLS.filter((t) => t.group === g.key).length)}</div>
              </div>
            </div>
          ))}
        </div>
      );
    case "steps":
      return (
        <Panel fit>
          <div style={{ fontSize: 15, fontWeight: 700, color: FAINT, letterSpacing: 1.4 }}>HOW IT WORKS</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 18, marginTop: 20 }}>
            {a.tool.steps.slice(0, 3).map((s, i) => (
              <div key={i} style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
                <div style={{ display: "flex", width: 34, height: 34, flexShrink: 0, borderRadius: 34, alignItems: "center", justifyContent: "center", fontSize: 17, fontWeight: 700,
                  background: i === 0 ? GREEN : CHIP, color: i === 0 ? "#062317" : INK, border: i === 0 ? "none" : `1px solid ${LINE}` }}>{String(i + 1)}</div>
                <div style={{ fontSize: 17, lineHeight: 1.35, color: "#D6DEEB", width: 360 }}>{cut(s.split(/(?<=\.)\s/)[0], 74)}</div>
              </div>
            ))}
          </div>
        </Panel>
      );
    case "calendar": {
      // an example month: most days ticked, a few missed, today still to do
      const missed = new Set([3, 9, 10, 16, 17]); // days 18 to 25 in a row: the 8-day streak
      const today = 26;
      return (
        <Panel>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <div style={{ fontSize: 22, fontWeight: 700 }}>This month</div>
            <div style={{ fontSize: 16, color: GREEN, fontWeight: 600 }}>8-day streak</div>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 9, marginTop: 22 }}>
            {Array.from({ length: 35 }, (_, i) => {
              const day = i + 1;
              const future = day > today;
              const bg = future ? "transparent" : day === today ? "transparent" : missed.has(day) ? "#2B3A52" : GREEN;
              const border = day === today ? `3px solid ${ORANGE}` : future ? "1px dashed #3B4B68" : "none";
              return <div key={i} style={{ width: 50, height: 32, borderRadius: 8, background: bg, border, opacity: missed.has(day) ? 0.9 : 1 }} />;
            })}
          </div>
        </Panel>
      );
    }
    case "chat":
      return (
        <Panel fit>
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <div style={{ display: "flex", maxWidth: 330, padding: "14px 18px", borderRadius: "18px 18px 4px 18px", background: "#2B3A52", fontSize: 18, lineHeight: 1.35 }}>
              I know some Python. What should I learn to work in AI?
            </div>
          </div>
          <div style={{ display: "flex", gap: 12, marginTop: 22 }}>
            <div style={{ display: "flex", width: 38, height: 38, flexShrink: 0, borderRadius: 38, alignItems: "center", justifyContent: "center", background: GREEN, color: "#062317", fontSize: 15, fontWeight: 700 }}>AI</div>
            <div style={{ display: "flex", flexDirection: "column", maxWidth: 340, padding: "14px 18px", borderRadius: "4px 18px 18px 18px", background: CHIP, border: `1px solid ${LINE}`, fontSize: 18, lineHeight: 1.35, color: "#D6DEEB" }}>
              <span>Try the AI Engineer roadmap. Since you know Python, start at its first phase and tick topics off as you go.</span>
            </div>
          </div>
        </Panel>
      );
    case "route":
      return (
        <Panel>
          <svg width="414" height="274" viewBox="0 0 414 274">
            <path d="M24 244 C 120 244, 90 150, 200 150 S 300 60, 390 40" fill="none" stroke="#2B3A52" strokeWidth="10" strokeLinecap="round" />
            <path d="M24 244 C 120 244, 90 150, 200 150" fill="none" stroke={GREEN} strokeWidth="10" strokeLinecap="round" />
            <circle cx="24" cy="244" r="13" fill={GREEN} />
            <circle cx="112" cy="200" r="13" fill={GREEN} />
            <circle cx="200" cy="150" r="16" fill="#0D172A" stroke={ORANGE} strokeWidth="6" />
            <circle cx="300" cy="88" r="12" fill="#0D172A" stroke="#55657F" strokeWidth="4" />
            <circle cx="390" cy="40" r="12" fill="#0D172A" stroke="#55657F" strokeWidth="4" />
          </svg>
        </Panel>
      );
  }
}

