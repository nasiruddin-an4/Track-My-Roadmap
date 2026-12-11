import { ImageResponse } from "next/og";
import { cardRoadmaps, decodeCard, joinedLabel, roadmapCardView, type CardData, type RoadmapCardData } from "@/lib/roadCard";
import { getRoadmap } from "@/content/roadmaps";
import { roadmapCover, type RoadmapCover } from "@/lib/roadmapCovers";

/* The Road Card as a 1200×630 PNG: the preview image social sites show for a shared card link. */

const W = 1200, H = 630;

type Font = { name: string; data: ArrayBuffer; weight: 400 | 600 | 700; style: "normal" };
let fontsOnce: Promise<Font[]> | null = null;

/** The site's font (Outfit) as TTF for the image renderer; falls back to the built-in font if Google Fonts can't be reached. */
function outfit(): Promise<Font[]> {
  fontsOnce ??= (async () => {
    // without a browser User-Agent, Google Fonts answers with TTF files (the renderer can't read WOFF2)
    const css = await (await fetch("https://fonts.googleapis.com/css2?family=Outfit:wght@400;600;700", { signal: AbortSignal.timeout(4000) })).text();
    const faces = [...css.matchAll(/font-weight:\s*(\d+);[^}]*?src:\s*url\((https:[^)]+)\)/g)];
    return Promise.all(faces.map(async ([, w, url]) => ({
      name: "Outfit", weight: Number(w) as Font["weight"], style: "normal" as const,
      data: await (await fetch(url, { signal: AbortSignal.timeout(4000) })).arrayBuffer(),
    })));
  })().catch(() => { fontsOnce = null; return []; });
  return fontsOnce;
}

async function dataUrl(url: string): Promise<string | null> {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!r.ok) return null;
    return `data:${r.headers.get("content-type") ?? "image/png"};base64,${Buffer.from(await r.arrayBuffer()).toString("base64")}`;
  } catch {
    return null;
  }
}

export async function GET(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const d = decodeCard((await params).token);
  if (!d) return new Response("Not found", { status: 404 });

  const origin = new URL(request.url).origin;
  const slugs = d.k === "r" ? [d.rm] : cardRoadmaps(d).map((r) => r.slug);
  const [logo, avatar, fonts, covers] = await Promise.all([
    dataUrl(`${origin}/brand/logo-on-dark-solid.png`), d.a ? dataUrl(d.a) : null, outfit(),
    Promise.all(slugs.map((slug) => coverFor(origin, slug))).then((list) => Object.fromEntries(slugs.map((slug, i) => [slug, list[i]]))),
  ]);
  const art = d.k === "r" ? roadmapCard(d, logo, avatar, covers) : overallCard(d, logo, avatar, covers);
  return new ImageResponse(
    <div style={{ width: W, height: H, display: "flex", flexDirection: "column", padding: "44px 64px", color: "#F1F5F9", fontFamily: fonts.length ? "Outfit" : undefined, border: "2px solid rgba(148,163,184,.2)", borderRadius: 28,
      background: "radial-gradient(circle at 90% 6%, rgba(124,149,255,.28), rgba(124,149,255,0) 52%), linear-gradient(135deg, #111B31, #0A1020)" }}>
      {art}
    </div>,
    { width: W, height: H, fonts: fonts.length ? fonts : undefined, headers: { "Cache-Control": "public, max-age=31536000, immutable" } },
  );
}

type Cover = { cover: RoadmapCover; src: string | null };

/** A roadmap's cover: its illustration, fetched over HTTP (the files on disk may not be there in a serverless function), plus its colour and logo for when there's no illustration. */
async function coverFor(origin: string, slug: string): Promise<Cover> {
  const cover = roadmapCover(slug, getRoadmap(slug)?.def.category ?? "");
  return { cover, src: await dataUrl(`${origin}${cover.image ?? `/covers/${slug}.jpg`}`) };
}

/** A roadmap's cover in a box: the illustration, else its logo (or first letter) on a wash of its colour. Keep in step with SvgCover in RoadCardView. */
function CoverBox({ c, title, w, h, r, children }: { c?: Cover; title: string; w: number; h: number; r: number; children?: React.ReactNode }) {
  const [cr, cg, cb] = (c?.cover.tint ?? "124 149 255").split(" ").map(Number);
  const mark = Math.round(Math.min(w, h) * 0.42);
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

const initialsOf = (n: string) => n.split(/\s+/).filter(Boolean).map((p, i, a) => (i === 0 || i === a.length - 1 ? p[0] : "")).join("").toUpperCase().slice(0, 2);

function Logo({ logo }: { logo: string | null }) {
  return logo
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={logo} width={210} height={60} alt="" />
    : <div style={{ fontSize: 26, fontWeight: 700, color: "#FF5A00", letterSpacing: 3 }}>TRACK MY ROADMAP</div>;
}

function Pill({ label }: { label: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "11px 18px", background: "#17243A", border: "1px solid #3B4B68", borderRadius: 24 }}>
      <div style={{ width: 9, height: 9, borderRadius: 9, background: "#FF7130" }} />
      <div style={{ fontSize: 15, fontWeight: 700, color: "#D6DEEB", letterSpacing: 1.5 }}>{label}</div>
    </div>
  );
}

function Footer() {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 16, fontWeight: 600, color: "#7E8DA5", letterSpacing: 1 }}>
      <span style={{ fontSize: 18, letterSpacing: 0 }}>trackmyroadmap.com</span>
      <span style={{ color: "#65758D", fontSize: 13, letterSpacing: 1.4 }}>SMALL STEPS. REAL PROGRESS.</span>
    </div>
  );
}

/* ---------- one roadmap ---------- */

function roadmapCard(d: RoadmapCardData, logo: string | null, avatar: string | null, covers: Record<string, Cover>) {
  const v = roadmapCardView(d);
  const since = joinedLabel(d.j);
  const finished = v.pct >= 100;
  const accent = finished ? "#43D399" : "#8EA4FF";
  const n = v.states.length;
  const X0 = 16, X1 = 1056; // transit line ends inside the 1072px content width
  const xAt = (i: number) => (n <= 1 ? (X0 + X1) / 2 : X0 + ((X1 - X0) * i) / (n - 1));
  const curIdx = v.states.findIndex((x) => x !== "done");
  const title = v.title.length > 24 ? v.title.slice(0, 23) + "…" : v.title;

  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
      {/* person left, brand right */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", height: 84 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ width: 88, height: 88, borderRadius: 999, border: "2px solid #FF7130", background: "#111A2C", display: "flex", alignItems: "center", justifyContent: "center" }}>
            {avatar
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={avatar} width={80} height={80} style={{ borderRadius: 999, objectFit: "cover" }} alt="" />
              : <div style={{ width: 80, height: 80, borderRadius: 999, background: "linear-gradient(135deg,#FF8A3D,#FF5A00)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, fontWeight: 700, color: "#fff" }}>{initialsOf(d.n) || "?"}</div>}
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 30, fontWeight: 700 }}>{d.n.length > 26 ? d.n.slice(0, 25) + "…" : d.n}</div>
            <div style={{ fontSize: 18, color: "#AAB8CC", marginTop: 4 }}>{since ? `Learning since ${since}` : "Learning on Track My Roadmap"}</div>
          </div>
        </div>
        <Logo logo={logo} />
      </div>

      <div style={{ display: "flex", flex: 1, marginTop: 18, justifyContent: "space-between" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", width: 560, height: 290 }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 13px", background: "#17243A", border: "1px solid #3B4B68", borderRadius: 14 }}>
              <div style={{ width: 8, height: 8, borderRadius: 8, background: "#FF7130" }} />
              <div style={{ fontSize: 12, fontWeight: 700, color: "#D6DEEB", letterSpacing: 1.2 }}>{v.category === "Skill" ? "SKILL" : "CAREER PATH"}</div>
            </div>
          </div>
          <div style={{ fontSize: title.length > 18 ? 40 : title.length > 14 ? 50 : 58, fontWeight: 700, lineHeight: 1.05, marginTop: 14, letterSpacing: -1 }}>{title}</div>
          <div style={{ display: "flex", fontSize: 20, marginTop: 14, color: finished ? "#43D399" : "#C5D2E2" }}>
            {finished ? "Every phase done ✓" : v.current ? `Phase ${v.current.num} of ${n} · ${v.current.title.length > 28 ? v.current.title.slice(0, 27) + "…" : v.current.title}` : ""}
          </div>
        </div>

        {/* the roadmap's cover, with how much is done on it */}
        <div style={{ display: "flex" }}>
          <CoverBox c={covers[d.rm]} title={v.title} w={480} h={290} r={22}>
            <div style={{ display: "flex", position: "absolute", left: 16, bottom: 16, alignItems: "center", gap: 10, padding: "8px 16px 8px 18px", height: 54,
              background: "rgba(11,18,38,.86)", border: "1px solid rgba(255,255,255,.14)", borderRadius: 16 }}>
              <div style={{ fontSize: 34, fontWeight: 700, color: accent, lineHeight: 1 }}>{`${v.pct}%`}</div>
              <div style={{ fontSize: 16, color: "#C5D2E2" }}>{finished ? "done" : "complete"}</div>
            </div>
          </CoverBox>
        </div>
      </div>

      {/* one stop per phase */}
      <div style={{ display: "flex", position: "relative", height: 74, marginBottom: 18 }}>
        <svg width="1072" height="40" viewBox="0 0 1072 40" style={{ position: "absolute", left: 0, top: 10 }}>
          <line x1={X0} y1="20" x2={X1} y2="20" stroke="#2B3A52" strokeWidth="6" strokeLinecap="round" />
          {v.states.map((st, i) => (i < n - 1 && st === "done"
            ? <line key={"l" + i} x1={xAt(i)} y1="20" x2={xAt(i + 1)} y2="20" stroke="#43D399" strokeWidth="6" />
            : null))}
          {v.states.map((st, i) => st === "done"
            ? <circle key={i} cx={xAt(i)} cy="20" r="11" fill="#43D399" />
            : i === curIdx
              ? <circle key={i} cx={xAt(i)} cy="20" r="13" fill="#0D172A" stroke="#FF7130" strokeWidth="5" />
              : <circle key={i} cx={xAt(i)} cy="20" r="10" fill="#0D172A" stroke={st === "started" ? "#FF9A5C" : "#475569"} strokeWidth="3" />)}
        </svg>
        <div style={{ position: "absolute", left: 0, top: 52, fontSize: 14, color: "#8292AA" }}>Phase 1</div>
        <div style={{ position: "absolute", right: 0, top: 52, fontSize: 14, color: "#8292AA" }}>{`Phase ${n}`}</div>
      </div>

      <Footer />
    </div>
  );
}

/* ---------- everything ---------- */

function overallCard(d: CardData, logo: string | null, avatar: string | null, covers: Record<string, Cover>) {
  const top = cardRoadmaps(d);
  const since = joinedLabel(d.j);
  const initials = initialsOf(d.n);
  const stats = [
    [String(d.t), "topics done"],
    [String(d.r), d.r === 1 ? "roadmap" : "roadmaps"],
    [String(d.c), "completed"],
    [`${d.s}d`, "day streak"],
  ];

  return (
      <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", height: 50 }}>
          <Logo logo={logo} />
          <Pill label="ROAD CARD" />
        </div>

        <div style={{ display: "flex", flex: 1, marginTop: 28, gap: 26 }}>
          <div style={{ display: "flex", flexDirection: "column", width: 544 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
              <div style={{ width: 116, height: 116, borderRadius: 999, border: "2px solid #FF7130", background: "#111A2C", display: "flex", alignItems: "center", justifyContent: "center" }}>
                {avatar
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={avatar} width={106} height={106} style={{ borderRadius: 999, objectFit: "cover" }} alt="" />
                  : <div style={{ width: 106, height: 106, borderRadius: 999, background: "linear-gradient(135deg,#FF8A3D,#FF5A00)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 44, fontWeight: 700, color: "#fff" }}>{initials || "?"}</div>}
              </div>
              <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
                <div style={{ fontSize: 40, fontWeight: 700, lineHeight: 1.1 }}>{d.n.length > 20 ? d.n.slice(0, 19) + "…" : d.n}</div>
                <div style={{ fontSize: 19, color: "#AAB8CC", marginTop: 8 }}>{since ? `Learning since ${since}` : "Learning on Track My Roadmap"}</div>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, alignSelf: "flex-start", padding: "7px 14px", marginTop: 20, background: "#203149", borderRadius: 18 }}>
              <div style={{ width: 8, height: 8, borderRadius: 8, background: "#43D399" }} />
              <div style={{ fontSize: 12, fontWeight: 700, color: "#C5D2E2", letterSpacing: 1 }}>LEARNING IN PUBLIC</div>
            </div>
            <div style={{ display: "flex", fontSize: 14, fontWeight: 700, color: "#AAB8CC", letterSpacing: 2, marginTop: 32, paddingBottom: 10, borderBottom: "1px solid #40506A" }}>MILESTONES</div>
            <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
              {stats.map(([n, l]) => (
                <div key={l} style={{ display: "flex", flex: 1, flexDirection: "column", justifyContent: "center", height: 98, padding: "0 12px", background: "#17243A", border: "1px solid #34445F", borderRadius: 16 }}>
                  <div style={{ width: 22, height: 3, borderRadius: 2, background: "linear-gradient(90deg,#FF8A3D,#FF5A00)", marginBottom: 12 }} />
                  <div style={{ fontSize: 33, fontWeight: 700, lineHeight: 1 }}>{n}</div>
                  <div style={{ fontSize: 13, color: "#AAB8CC", marginTop: 8 }}>{l}</div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ width: 502, height: 356, display: "flex", flexDirection: "column", alignSelf: "flex-start", background: "#151F32", border: "1px solid #40506A", borderRadius: 25, padding: "28px 32px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: 17, borderBottom: "1px solid #35435A" }}>
              <div style={{ fontSize: 17, fontWeight: 700, color: "#F1F5F9", letterSpacing: 1.5 }}>YOUR ROADMAPS</div>
              <div style={{ fontSize: 12, color: "#8292AA", letterSpacing: 1 }}>{top.length ? `${top.length} IN FOCUS` : "START YOUR JOURNEY"}</div>
            </div>
            {/* one roadmap gets the whole panel; two or three share it (keep in step with RoadCardView's preview) */}
            {top.length === 1 ? (() => {
              const s = top[0], done = s.pct >= 100, c = done ? "#43D399" : "#8EA4FF";
              return (
                <div style={{ display: "flex", flexDirection: "column", marginTop: 16 }}>
                  <CoverBox c={covers[s.slug]} title={s.title} w={438} h={178} r={14} />
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 16 }}>
                    <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: -0.3 }}>{s.title.length > 24 ? s.title.slice(0, 23) + "…" : s.title}</div>
                    <div style={{ fontSize: 30, fontWeight: 700, color: c }}>{`${s.pct}%`}</div>
                  </div>
                  <div style={{ display: "flex", height: 10, borderRadius: 5, background: "#29364B", marginTop: 12 }}>
                    <div style={{ width: `${Math.max(3, s.pct)}%`, height: 10, borderRadius: 5, background: c }} />
                  </div>
                </div>
              );
            })() : top.length ? (
              <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-around" }}>
              {top.map((s) => {
              const c = s.pct >= 100 ? "#43D399" : "#8EA4FF";
              const two = top.length === 2;
              return (
                <div key={s.slug} style={{ display: "flex", alignItems: "center", gap: 16 }}>
                  <CoverBox c={covers[s.slug]} title={s.title} w={two ? 56 : 44} h={two ? 56 : 44} r={two ? 12 : 10} />
                  <div style={{ display: "flex", flexDirection: "column", flex: 1, gap: two ? 14 : 11 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: two ? 24 : 21, fontWeight: 600 }}>
                      <span>{s.title.length > 20 ? s.title.slice(0, 19) + "…" : s.title}</span>
                      <span style={{ color: c, fontWeight: 700, fontSize: two ? 22 : 21 }}>{`${s.pct}%`}</span>
                    </div>
                    <div style={{ display: "flex", height: two ? 10 : 8, borderRadius: 5, background: "#29364B" }}>
                      <div style={{ width: `${Math.max(2, s.pct)}%`, height: two ? 10 : 8, borderRadius: 5, background: c }} />
                    </div>
                  </div>
                </div>
              );
              })}
              </div>
            ) : (
              <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 36 }}>
                <div style={{ width: 44, height: 44, borderRadius: 22, background: "#22314A", color: "#FF8A3D", fontSize: 24, display: "flex", alignItems: "center", justifyContent: "center" }}>+</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ fontSize: 19, fontWeight: 600, color: "#F1F5F9" }}>Your next chapter starts here</div>
                  <div style={{ fontSize: 14, color: "#94A3B8" }}>Choose a roadmap and build momentum.</div>
                </div>
              </div>
            )}
          </div>
        </div>

        <Footer />
      </div>
  );
}
