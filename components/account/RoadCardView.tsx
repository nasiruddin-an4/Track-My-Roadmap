"use client";

import { useEffect, useRef, useState } from "react";
import { useAccount, type AccountData, type RoadmapStat } from "@/components/account/AccountData";
import { Loading, PageHead } from "@/components/account/ui";
import { clip, downloadBlob, fileSlug, svgToPngBlob, toDataUrl } from "@/components/account/svgExport";
import { RoadmapCoverThumb } from "@/components/roadmap/RoadmapCoverCard";
import type { RoadmapCover } from "@/lib/roadmapCovers";
import { NETWORKS, type Network } from "@/components/account/shareNetworks";
import { SITE_URL } from "@/lib/site";
import { copyDialog } from "@/components/dialog";

const LOGO_SRC = "/brand/logo-on-dark-solid.png"; // 504×144: white "Track My" text; the icon's white band, lane markings and red flag are solid (not see-through) so they show on the dark card

/** Google serves profile photos at 96px by default; ask for a sharper one. */
const sharpAvatar = (url: string) => url.replace(/=s\d+(-c)?$/, "=s256-c");

type Assets = { logo: string; avatar: string | null };
/** "overall" or a roadmap slug */
type CardKey = string;
type Link = { url: string | null; error?: string };

export function RoadCardView() {
  const a = useAccount();
  const svg = useRef<SVGSVGElement>(null);
  const [assets, setAssets] = useState<Assets | null>(null);
  /** each started roadmap's cover illustration as a data: URL (so the downloaded PNG includes it); null if it couldn't load */
  const [covers, setCovers] = useState<Record<string, string | null>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [canShareFiles, setCanShareFiles] = useState(false);
  /** signed link to this card's public page; social sites show the card image as its preview */
  const [selected, setSelected] = useState<CardKey>("overall");
  /** share links per card, keyed by card + a progress fingerprint so a new link is made when progress changes */
  const [links, setLinks] = useState<Record<string, Link>>({});
  const avatarUrl = a.profile.avatar;
  const ready0 = a.status === "ready";
  const stat: RoadmapStat | undefined = selected === "overall" ? undefined : a.roadmaps.find((r) => r.slug === selected);
  /** a roadmap that isn't started (e.g. from an old link) shows the overall card */
  const current: CardKey = stat ? stat.slug : "overall";
  const linkKey = stat ? `${stat.slug}:${stat.done}` : `overall:${a.topicsDone}:${a.roadmaps.length}:${a.completed.length}:${a.habits.streak}`;
  const link = links[linkKey] ?? null;

  // Open a specific roadmap's card when linked as /account/card?roadmap=<slug>.
  useEffect(() => {
    const want = new URLSearchParams(window.location.search).get("roadmap");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- read the URL once on arrival
    if (want) setSelected(want);
  }, []);

  // Ask the server for this card's share link (built from the progress saved to the account).
  useEffect(() => {
    if (!ready0 || links[linkKey]) return;
    let live = true;
    const q = new URLSearchParams({ tz: String(new Date().getTimezoneOffset()) });
    if (current !== "overall") q.set("roadmap", current);
    fetch(`/api/road-card?${q}`)
      .then(async (r) => {
        const j = (await r.json().catch(() => ({}))) as { url?: string; error?: string };
        if (live) setLinks((m) => ({ ...m, [linkKey]: r.ok && j.url ? { url: j.url } : { url: null, error: j.error } }));
      })
      .catch(() => { if (live) setLinks((m) => ({ ...m, [linkKey]: { url: null, error: "You seem to be offline." } })); });
    return () => { live = false; };
  }, [ready0, linkKey, current, links]);

  // Images go into the card as data: URLs so the downloaded PNG includes them.
  useEffect(() => {
    let live = true;
    Promise.all([
      toDataUrl(LOGO_SRC).catch(() => LOGO_SRC),
      avatarUrl
        ? toDataUrl(sharpAvatar(avatarUrl))
          .catch(() => toDataUrl(`/api/avatar?u=${encodeURIComponent(sharpAvatar(avatarUrl))}`)) // same-site copy if Google refuses the browser
          .catch(() => toDataUrl(avatarUrl))
          .catch(() => null) // initials
        : Promise.resolve(null),
    ]).then(([logo, avatar]) => { if (live) setAssets({ logo, avatar }); });
    return () => { live = false; };
  }, [avatarUrl]);

  // Roadmap covers, also as data: URLs. Roadmaps without an illustration show their logo instead.
  const coverList = a.roadmaps.flatMap((r) => (r.cover?.image ? [[r.slug, r.cover.image] as const] : []));
  const coverKey = coverList.map(([slug]) => slug).join(",");
  useEffect(() => {
    const want = coverKey ? coverKey.split(",") : [];
    const missing = coverList.filter(([slug]) => want.includes(slug) && !(slug in covers));
    if (!missing.length) return;
    let live = true;
    Promise.all(missing.map(([slug, src]) => toDataUrl(src).then((u) => [slug, u] as const, () => [slug, null] as const)))
      .then((got) => { if (live) setCovers((m) => ({ ...m, ...Object.fromEntries(got) })); });
    return () => { live = false; };
    // coverKey stands for coverList
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [coverKey, covers]);

  // Phones (and some desktop browsers) can hand the image itself to LinkedIn, WhatsApp… through the share sheet.
  useEffect(() => {
    try {
      const probe = new File([new Blob(["x"], { type: "image/png" })], "probe.png", { type: "image/png" });
      // eslint-disable-next-line react-hooks/set-state-in-effect -- browser feature check, once
      setCanShareFiles(!!navigator.canShare?.({ files: [probe] }));
    } catch { /* file sharing is not supported */ }
  }, []);

  if (a.status === "loading") return <Loading />;

  /** the post text the share buttons use, written from your progress */
  const text = stat ? roadmapCaption(stat) : defaultCaption(a);
  const fileName = `road-card-${fileSlug(a.profile.name)}${stat ? "-" + stat.slug : ""}.png`;
  const choose = (k: CardKey) => { setSelected(k); setNotice(null); };
  const shown = stat ? [stat] : topOf(a);
  const ready = !!assets && shown.every((r) => !r.cover?.image || r.slug in covers);
  const shareUrl = link?.url ?? null;

  async function png(): Promise<Blob> {
    if (!svg.current) throw new Error("no card");
    return svgToPngBlob(svg.current);
  }

  async function download() {
    setBusy("download"); setNotice(null);
    try { downloadBlob(await png(), fileName); setNotice({ tone: "ok", text: "Your Road Card was downloaded." }); }
    catch { setNotice({ tone: "error", text: "Couldn’t create the image in this browser. Try another browser, or take a screenshot of the card." }); }
    finally { setBusy(null); }
  }

  async function nativeShare() {
    setBusy("share"); setNotice(null);
    try {
      const file = new File([await png()], fileName, { type: "image/png" });
      await navigator.share({ files: [file], title: "My Road Card", text: `${text}\n${shareUrl ?? SITE_URL}` });
    } catch (e) {
      if ((e as Error)?.name !== "AbortError") setNotice({ tone: "error", text: "Sharing didn’t work here. Use Download and attach the image to your post." });
    } finally { setBusy(null); }
  }

  async function shareLink() {
    if (!shareUrl) return;
    if (!navigator.share) {
      await copyLink();
      return;
    }
    setBusy("link"); setNotice(null);
    try {
      await navigator.share({ title: "My Road Card", text, url: shareUrl });
    } catch (e) {
      if ((e as Error)?.name !== "AbortError")
        setNotice({ tone: "error", text: "Couldn’t open the share sheet. Copy your card link or choose a network below." });
    } finally { setBusy(null); }
  }

  /** Opens the network with the card's link: its preview is the card image, so nothing needs downloading. */
  async function shareTo(n: Network) {
    if (!shareUrl) return;
    setNotice(null);
    const popup = window.open(n.url(text, shareUrl), "_blank", "width=680,height=720");
    if (!popup) {
      setNotice({ tone: "error", text: "Your browser blocked the share window. Allow pop-ups and try again, or copy your card link." });
      return;
    }
    popup.opener = null;
    if (!n.prefill) {
      try {
        await navigator.clipboard.writeText(text);
        setNotice({ tone: "ok", text: `${n.label} opened with your Road Card preview. A short post about your progress is copied, so you can paste it in.` });
      } catch {
        setNotice({ tone: "ok", text: `${n.label} opened with your Road Card preview.` });
      }
    } else {
      setNotice({ tone: "ok", text: `${n.label} opened with your Road Card link and preview.` });
    }
  }

  async function copyLink() {
    if (!shareUrl) return;
    try { await navigator.clipboard.writeText(shareUrl); setNotice({ tone: "ok", text: "Card link copied. Paste it into a post or message to show your Road Card preview." }); }
    catch { void copyDialog("Copy your Road Card link", shareUrl); }
  }

  const busyOrNoLink = !shareUrl || !!busy;

  return (
    <>
      <PageHead title="Road Card" lead="Your learning journey as a card. Share the link for a rich preview on social sites, or download the image for your portfolio." />

      <CardPicker a={a} selected={current} onChoose={choose} />

      {/* the card, with the ways to share it right underneath */}
      <section aria-label="Road Card" className="overflow-hidden rounded-[24px] border border-line bg-surface">
        <div className="p-2 sm:p-3">
          <div className="overflow-hidden rounded-[16px] bg-[#0B1222]">
            {stat
              ? <RoadmapCardSvg a={a} s={stat} assets={assets} covers={covers} ref={svg} />
              : <RoadCardSvg a={a} assets={assets} covers={covers} ref={svg} />}
          </div>
        </div>

        <div className="grid gap-3 border-t border-line p-3 sm:p-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-line bg-bg py-1.5 pr-1.5 pl-3">
            <span className="text-route" aria-hidden="true"><LinkIcon /></span>
            <span className="min-w-0 flex-1 truncate font-mono text-[.8rem] text-ink" title={shareUrl ?? undefined}>
              {shareUrl ?? <span className="text-muted">{link ? link.error ?? "Sharing links aren’t available right now." : "Creating your share link…"}</span>}
            </span>
            <button type="button" onClick={copyLink} disabled={!shareUrl}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-[.85rem] font-semibold text-muted transition hover:bg-surface hover:text-ink disabled:opacity-50">
              <CopyIcon /> Copy
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={shareLink} disabled={busyOrNoLink}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-route px-5 text-[.92rem] font-semibold whitespace-nowrap text-route-ink transition hover:brightness-110 disabled:opacity-60 sm:flex-none">
              <ShareIcon /> {busy === "link" ? "Opening…" : "Share link"}
            </button>
            {canShareFiles && (
              <button type="button" onClick={nativeShare} disabled={!ready || !!busy} aria-label="Share Road Card image"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-line px-4 text-[.9rem] font-semibold whitespace-nowrap transition hover:border-muted disabled:opacity-60">
                {busy === "share" ? "Preparing…" : "Share image"}
              </button>
            )}
            <button type="button" onClick={download} disabled={!ready || !!busy}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-line px-4 text-[.9rem] font-semibold whitespace-nowrap transition hover:border-muted disabled:opacity-60">
              <DownloadIcon /> {busy === "download" ? "Preparing…" : "Download PNG"}
            </button>
          </div>
          {notice && (
            <p role="status" className={"m-0 rounded-xl border px-3.5 py-2.5 text-[.88rem] lg:col-span-2 " +
              (notice.tone === "ok" ? "border-done/30 bg-done-soft text-done" : "border-danger/40 bg-danger/10 text-danger")}>
              {notice.text}
            </p>
          )}
        </div>
      </section>
      <p className="m-0 mt-2.5 flex flex-wrap justify-between gap-x-4 gap-y-1 px-1 text-[.8rem] text-muted">
        <span>Live preview · updates as your progress changes</span>
        <span>1200 × 630 · the size social sites use</span>
      </p>

      <section aria-labelledby="netH" className="mt-8 grid gap-4 rounded-[22px] border border-line bg-surface p-5 sm:p-6">
        <div className="grid gap-1">
          <h2 id="netH" className="m-0 font-display text-[1.15rem] font-bold tracking-[-.015em]">Post it</h2>
          <p className="m-0 text-[.86rem] leading-relaxed text-muted">
            Opens the site with your card link, which shows the card as the post’s preview. The link is a snapshot of today’s progress, so share again later for an updated card.
          </p>
        </div>
        <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
          {NETWORKS.map((n) => (
            <li key={n.id}>
              <button type="button" onClick={() => shareTo(n)} disabled={busyOrNoLink}
                className="inline-flex h-11 items-center gap-2.5 rounded-full border border-line bg-bg py-1 pr-4 pl-1.5 text-[.9rem] font-semibold transition hover:border-muted disabled:opacity-60">
                <span className="grid size-8 place-items-center rounded-full text-white" style={{ background: n.color }}>{n.icon}</span>
                {n.label}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function defaultCaption(a: AccountData): string {
  const current = a.inProgress[0]?.title;
  const finished = a.completed.map((s) => s.title);
  if (!a.roadmaps.length) return "I just started my learning journey with Track My Roadmap 🚀 Step-by-step roadmaps for a career in tech.";
  const parts = [`I’ve completed ${a.topicsDone} topics across ${a.roadmaps.length} ${a.roadmaps.length === 1 ? "roadmap" : "roadmaps"} on Track My Roadmap 🚀`];
  if (finished.length) parts.push(`Finished: ${finished.slice(0, 2).join(" and ")}${finished.length > 2 ? ` and ${finished.length - 2} more` : ""} ✅`);
  if (current) parts.push(`Currently learning ${current}.`);
  if (a.habits.streak >= 3) parts.push(`${a.habits.streak}-day habit streak 🔥`);
  return parts.join(" ") + " #learning #techcareer";
}

function roadmapCaption(s: RoadmapStat): string {
  if (s.pct >= 100) return `I just completed the ${s.title} roadmap on Track My Roadmap ✅ All ${s.total} topics across ${s.phaseCount} phases. On to the next one! #learning #techcareer`;
  const now = s.current ? ` Now on Phase ${s.current.num}: ${s.current.title}.` : "";
  return `I’m ${s.pct}% through the ${s.title} roadmap on Track My Roadmap 🚀 ${s.done} of ${s.total} topics done.${now} #learning #techcareer`;
}

/* ---------- card picker ---------- */

function CardPicker({ a, selected, onChoose }: { a: AccountData; selected: CardKey; onChoose: (k: CardKey) => void }) {
  const items = [{ key: "overall", title: "All roadmaps", s: undefined as RoadmapStat | undefined }, ...a.roadmaps.map((r) => ({ key: r.slug, title: r.title, s: r }))];
  return (
    <div className="mb-4">
      <p className="m-0 mb-2 text-[.84rem] font-semibold text-muted">Choose a card</p>
      <ul role="tablist" aria-label="Road Cards"
        className="-mx-4 m-0 flex list-none gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:flex-wrap sm:px-0 [&::-webkit-scrollbar]:hidden">
        {items.map((it) => {
          const on = it.key === selected;
          return (
            <li key={it.key} className="shrink-0">
              <button type="button" role="tab" aria-selected={on} onClick={() => onChoose(it.key)}
                style={it.s?.cover ? ({ "--tint": it.s.cover.tint } as React.CSSProperties) : undefined}
                className={"inline-flex h-11 items-center gap-2.5 rounded-xl border py-1 pr-4 pl-1.5 text-[.92rem] font-semibold whitespace-nowrap transition-colors " +
                  (on ? "border-route bg-route-soft/60 text-ink" : "border-line bg-surface text-muted hover:border-muted hover:text-ink")}>
                <span aria-hidden="true" className={"relative grid size-8 flex-none place-items-center overflow-hidden rounded-lg " + (it.s ? "bg-[#111a30]" : on ? "bg-route text-route-ink" : "bg-sunk")}>
                  {it.s?.cover ? <RoadmapCoverThumb cover={it.s.cover} size={32} /> : "★"}
                </span>
                {it.title}
                {it.s && <span className="font-mono text-[.74rem] font-medium text-muted">{it.s.pct}%</span>}
              </button>
            </li>
          );
        })}
      </ul>
      {a.roadmaps.length === 0 && <p className="m-0 text-[.84rem] text-muted">Start a roadmap to get a card for it here too.</p>}
    </div>
  );
}

function ShareIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 15V3m-4 4 4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /></svg>;
}
function DownloadIcon() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4v11m-5-5 5 5 5-5M5 20h14" /></svg>;
}
function LinkIcon() {
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.07 0l3-3A5 5 0 0 0 13 2.93l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.07 0l-3 3A5 5 0 0 0 11 21.07l1.71-1.71" /></svg>;
}
function CopyIcon() {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" /></svg>;
}

/* ---------- the card ---------- */

/** The roadmaps the overall card lists: the three furthest along. */
function topOf(a: AccountData): RoadmapStat[] {
  return [...a.inProgress, ...a.completed].sort((x, y) => y.pct - x.pct || y.updatedAt - x.updatedAt).slice(0, 3);
}

/**
 * A roadmap's cover inside a card: its illustration, else its logo (or first letter) on a wash of its colour.
 * Keep in step with CoverBox in app/card/[token]/image.
 */
function SvgCover({ id, x, y, w, h, r, s, src }: { id: string; x: number; y: number; w: number; h: number; r: number; s: RoadmapStat; src?: string | null }) {
  const cover: RoadmapCover | undefined = s.cover;
  const tint = `rgb(${(cover?.tint ?? "124 149 255").split(" ").join(",")})`;
  const mark = Math.round(Math.min(w, h) * 0.42);
  return (
    <g>
      <defs>
        <clipPath id={`${id}-clip`}><rect x={x} y={y} width={w} height={h} rx={r} /></clipPath>
        <linearGradient id={`${id}-wash`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={tint} stopOpacity=".9" /><stop offset="1" stopColor="#0B1226" />
        </linearGradient>
      </defs>
      {src ? (
        <image href={src} x={x} y={y} width={w} height={h} preserveAspectRatio="xMidYMid slice" clipPath={`url(#${id}-clip)`} />
      ) : (
        <g clipPath={`url(#${id}-clip)`}>
          <rect x={x} y={y} width={w} height={h} fill={`url(#${id}-wash)`} />
          {cover?.logo
            ? <svg x={x + (w - mark) / 2} y={y + (h - mark) / 2} width={mark} height={mark} viewBox="0 0 24 24"><path d={cover.logo.path} fill="#fff" fillOpacity=".92" /></svg>
            : <text x={x + w / 2} y={y + h / 2 + mark * 0.35} fill="#fff" fontSize={mark} fontWeight="700" textAnchor="middle">{s.title.charAt(0)}</text>}
        </g>
      )}
      <rect x={x + 0.5} y={y + 0.5} width={w - 1} height={h - 1} rx={r} fill="none" stroke={tint} strokeOpacity=".5" />
    </g>
  );
}

function RoadCardSvg({ a, assets, covers, ref }: { a: AccountData; assets: Assets | null; covers: Record<string, string | null>; ref: React.Ref<SVGSVGElement> }) {
  const W = 1200, H = 630;
  const top = topOf(a);
  const since = a.profile.joined ? new Date(a.profile.joined).toLocaleDateString("en", { month: "short", year: "numeric" }) : "";
  const stats = [
    { n: String(a.topicsDone), l: "topics done" },
    { n: String(a.roadmaps.length), l: a.roadmaps.length === 1 ? "roadmap" : "roadmaps" },
    { n: String(a.completed.length), l: "completed" },
    { n: `${a.habits.streak}d`, l: "day streak" },
  ];
  const AV = { cx: 124, cy: 210, r: 52 };

  return (
    <svg ref={ref} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Road Card for ${a.profile.name}`} className="block h-auto w-full"
      style={{ fontFamily: "var(--display), system-ui, sans-serif" }}>
      <defs>
        <linearGradient id="rc-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#111B31" /><stop offset=".55" stopColor="#0D172A" /><stop offset="1" stopColor="#0A1020" />
        </linearGradient>
        <radialGradient id="rc-glow" cx=".9" cy=".06" r=".72">
          <stop offset="0" stopColor="#7C95FF" stopOpacity=".28" /><stop offset="1" stopColor="#7C95FF" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="rc-av" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FF8A3D" /><stop offset="1" stopColor="#FF5A00" />
        </linearGradient>
        <linearGradient id="rc-accent" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#FF8A3D" /><stop offset="1" stopColor="#FF5A00" />
        </linearGradient>
        <clipPath id="rc-avclip"><circle cx={AV.cx} cy={AV.cy} r={AV.r} /></clipPath>
        <pattern id="rc-dots" width="24" height="24" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1" fill="#94A3B8" fillOpacity=".14" />
        </pattern>
      </defs>
      <rect width={W} height={H} fill="url(#rc-bg)" />
      <rect width={W} height={H} fill="url(#rc-glow)" />
      <path d="M840 0h360v310H840z" fill="url(#rc-dots)" opacity=".55" />
      <rect x="1.5" y="1.5" width={W - 3} height={H - 3} rx="28" fill="none" stroke="#94A3B8" strokeOpacity=".2" strokeWidth="3" />

      {/* brand */}
      {assets
        ? <image href={assets.logo} x="60" y="44" width="210" height="60" preserveAspectRatio="xMinYMid meet" />
        : <text x="64" y="84" fill="#FF5A00" fontSize="22" fontWeight="700" letterSpacing="3">TRACK MY ROADMAP</text>}
      <rect x="975" y="50" width="161" height="42" rx="21" fill="#17243A" stroke="#3B4B68" />
      <circle cx="998" cy="71" r="5" fill="#FF7130" />
      <text x="1013" y="77" fill="#D6DEEB" fontSize="15" fontWeight="700" letterSpacing="1.5">ROAD CARD</text>

      {/* person */}
      <circle cx={AV.cx} cy={AV.cy} r={AV.r + 7} fill="#111A2C" stroke="#FF7130" strokeOpacity=".8" strokeWidth="2" />
      {assets?.avatar ? (
        <image href={assets.avatar} x={AV.cx - AV.r} y={AV.cy - AV.r} width={AV.r * 2} height={AV.r * 2} clipPath="url(#rc-avclip)" preserveAspectRatio="xMidYMid slice" />
      ) : (
        <>
          <circle cx={AV.cx} cy={AV.cy} r={AV.r} fill="url(#rc-av)" />
          <text x={AV.cx} y={AV.cy + 17} fill="#fff" fontSize="46" fontWeight="700" textAnchor="middle">{a.profile.initials || "?"}</text>
        </>
      )}
      <text x="202" y="198" fill="#F8FAFC" fontSize="42" fontWeight="700" letterSpacing="-1">{clip(a.profile.name, 20)}</text>
      <text x="202" y="237" fill="#AAB8CC" fontSize="20">{since ? `Learning since ${since}` : "Learning on Track My Roadmap"}</text>
      <rect x="202" y="258" width="176" height="30" rx="15" fill="#203149" />
      <circle cx="220" cy="273" r="4" fill="#43D399" />
      <text x="232" y="278" fill="#C5D2E2" fontSize="12" fontWeight="700" letterSpacing="1.1">LEARNING IN PUBLIC</text>

      {/* stats */}
      <text x="64" y="333" fill="#AAB8CC" fontSize="14" fontWeight="700" letterSpacing="2">MILESTONES</text>
      <path d="M64 345h530" stroke="#40506A" strokeOpacity=".65" />
      {stats.map((s, i) => (
        <g key={s.l} transform={`translate(${64 + i * 136} 362)`}>
          <rect width="124" height="98" rx="16" fill="#17243A" stroke="#34445F" />
          <rect x="14" y="14" width="22" height="3" rx="1.5" fill="url(#rc-accent)" />
          <text x="14" y="57" fill="#F8FAFC" fontSize="34" fontWeight="700">{s.n}</text>
          <text x="14" y="81" fill="#AAB8CC" fontSize="14">{s.l}</text>
        </g>
      ))}

      {/* roadmaps */}
      <rect x="634" y="130" width="502" height="376" rx="25" fill="#151F32" stroke="#40506A" />
      <path d="M660 131h450" stroke="#FF7130" strokeOpacity=".7" strokeWidth="2" />
      <text x="666" y="176" fill="#F1F5F9" fontSize="17" fontWeight="700" letterSpacing="1.5">YOUR ROADMAPS</text>
      <text x="1104" y="176" fill="#8292AA" fontSize="13" textAnchor="end">{top.length ? `${top.length} IN FOCUS` : "START YOUR JOURNEY"}</text>
      <path d="M666 194h438" stroke="#35435A" />
      {/* one roadmap gets the whole panel; two or three share it (keep in step with app/card/[token]/image) */}
      {top.length === 1 ? (() => {
        const s = top[0], done = s.pct >= 100, color = done ? "#43D399" : "#8EA4FF";
        return (
          <g>
            <SvgCover id="rc-c0" x={666} y={210} w={438} h={196} r={14} s={s} src={covers[s.slug]} />
            <text x="666" y="444" fill="#F1F5F9" fontSize="26" fontWeight="700" letterSpacing="-.3">{clip(s.title, 24)}</text>
            <text x="1104" y="445" fill={color} fontSize="30" fontWeight="700" textAnchor="end">{s.pct}%</text>
            <rect x="666" y="462" width="438" height="10" rx="5" fill="#29364B" />
            <rect x="666" y="462" width={Math.max(10, 4.38 * s.pct)} height="10" rx="5" fill={color} />
          </g>
        );
      })() : top.length ? top.map((s, i) => {
        const two = top.length === 2;
        const y = (two ? 274 : 248) + i * (two ? 112 : 86); // spread evenly down the panel
        const color = s.pct >= 100 ? "#43D399" : "#8EA4FF";
        const th = two ? 56 : 44, tx = 666 + th + 16, bw = 1104 - tx;
        return (
          <g key={s.slug}>
            <SvgCover id={`rc-c${i}`} x={666} y={y - (two ? 22 : 18)} w={th} h={th} r={two ? 12 : 10} s={s} src={covers[s.slug]} />
            <text x={tx} y={y} fill="#F1F5F9" fontSize={two ? 24 : 21} fontWeight="600">{clip(s.title, 20)}</text>
            <text x="1104" y={y} fill={color} fontSize={two ? 22 : 19} fontWeight="700" textAnchor="end">{s.pct}%</text>
            <rect x={tx} y={y + (two ? 20 : 17)} width={bw} height={two ? 10 : 8} rx={two ? 5 : 4} fill="#29364B" />
            <rect x={tx} y={y + (two ? 20 : 17)} width={Math.max(8, (bw / 100) * s.pct)} height={two ? 10 : 8} rx={two ? 5 : 4} fill={color} />
          </g>
        );
      }) : (
        <>
          <circle cx="696" cy="252" r="22" fill="#22314A" />
          <path d="M691 252h10m-5-5v10" stroke="#FF8A3D" strokeWidth="2" strokeLinecap="round" />
          <text x="732" y="248" fill="#F1F5F9" fontSize="20" fontWeight="600">Your next chapter starts here</text>
          <text x="732" y="275" fill="#94A3B8" fontSize="15">Choose a roadmap and build momentum.</text>
        </>
      )}

      <text x="64" y="570" fill="#7E8DA5" fontSize="18" fontWeight="600">trackmyroadmap.com</text>
      <text x={W - 64} y="570" fill="#65758D" fontSize="14" textAnchor="end" letterSpacing="1.4">SMALL STEPS. REAL PROGRESS.</text>
    </svg>
  );
}

/* ---------- one roadmap's card (same layout as the shared image in app/card/[token]/image) ---------- */

function RoadmapCardSvg({ a, s, assets, covers, ref }: { a: AccountData; s: RoadmapStat; assets: Assets | null; covers: Record<string, string | null>; ref: React.Ref<SVGSVGElement> }) {
  const W = 1200, H = 630;
  const since = a.profile.joined ? new Date(a.profile.joined).toLocaleDateString("en", { month: "short", year: "numeric" }) : "";
  const finished = s.pct >= 100;
  const accent = finished ? "#43D399" : "#8EA4FF";
  const states = s.phaseStates.split("");
  const n = states.length;
  const X0 = 80, X1 = 1120, LY = 500;
  const xAt = (i: number) => (n <= 1 ? (X0 + X1) / 2 : X0 + ((X1 - X0) * i) / (n - 1));
  const curIdx = states.findIndex((x) => x !== "d");
  const title = clip(s.title, 24);
  const pill = s.category === "Skill" ? "SKILL" : "CAREER PATH";
  const pillW = 30 + pill.length * 8.9; // 12px bold, 1.2px letter spacing
  const AV = { cx: 104, cy: 84, r: 40 };
  const IMG = { x: 656, y: 146, w: 480, h: 290 }; // the roadmap's cover, right of the title
  const pctText = `${s.pct}%`, pctW = pctText.length * 20.5, chipW = 18 + pctW + 10 + (finished ? 52 : 68) + 16;

  return (
    <svg ref={ref} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${s.title} Road Card for ${a.profile.name}: ${s.pct}% complete`} className="block h-auto w-full"
      style={{ fontFamily: "var(--display), system-ui, sans-serif" }}>
      <defs>
        <linearGradient id="rm-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#111B31" /><stop offset=".55" stopColor="#0D172A" /><stop offset="1" stopColor="#0A1020" />
        </linearGradient>
        <radialGradient id="rm-glow" cx=".9" cy=".06" r=".72">
          <stop offset="0" stopColor="#7C95FF" stopOpacity=".28" /><stop offset="1" stopColor="#7C95FF" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="rm-av" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FF8A3D" /><stop offset="1" stopColor="#FF5A00" />
        </linearGradient>
        <clipPath id="rm-avclip"><circle cx={AV.cx} cy={AV.cy} r={AV.r} /></clipPath>
      </defs>
      <rect width={W} height={H} fill="url(#rm-bg)" />
      <rect width={W} height={H} fill="url(#rm-glow)" />
      <rect x="1.5" y="1.5" width={W - 3} height={H - 3} rx="28" fill="none" stroke="#94A3B8" strokeOpacity=".2" strokeWidth="3" />

      {/* brand, top right */}
      {assets
        ? <image href={assets.logo} x={1136 - 210} y="54" width="210" height="60" preserveAspectRatio="xMaxYMid meet" />
        : <text x="1136" y="94" fill="#FF5A00" fontSize="22" fontWeight="700" letterSpacing="3" textAnchor="end">TRACK MY ROADMAP</text>}

      {/* person, top left */}
      <circle cx={AV.cx} cy={AV.cy} r={AV.r + 4} fill="#111A2C" stroke="#FF7130" strokeWidth="2" />
      {assets?.avatar ? (
        <image href={assets.avatar} x={AV.cx - AV.r} y={AV.cy - AV.r} width={AV.r * 2} height={AV.r * 2} clipPath="url(#rm-avclip)" preserveAspectRatio="xMidYMid slice" />
      ) : (
        <>
          <circle cx={AV.cx} cy={AV.cy} r={AV.r} fill="url(#rm-av)" />
          <text x={AV.cx} y={AV.cy + 11} fill="#fff" fontSize="32" fontWeight="700" textAnchor="middle">{a.profile.initials || "?"}</text>
        </>
      )}
      <text x="164" y="78" fill="#F1F5F9" fontSize="30" fontWeight="700">{clip(a.profile.name, 26)}</text>
      <text x="164" y="108" fill="#AAB8CC" fontSize="18">{since ? `Learning since ${since}` : "Learning on Track My Roadmap"}</text>

      {/* roadmap */}
      <rect x="64" y="222" width={pillW} height="28" rx="14" fill="#17243A" stroke="#3B4B68" />
      <circle cx="79" cy="236" r="4" fill="#FF7130" />
      <text x="89" y="241" fill="#D6DEEB" fontSize="12" fontWeight="700" letterSpacing="1.2">{pill}</text>
      <text x="64" y="312" fill="#F1F5F9" fontSize={title.length > 18 ? 40 : title.length > 14 ? 50 : 58} fontWeight="700" letterSpacing="-1">{title}</text>
      <text x="64" y="356" fill={finished ? "#43D399" : "#C5D2E2"} fontSize="20">
        {finished ? "Every phase done ✓" : s.current ? `Phase ${s.current.num} of ${n} · ${clip(s.current.title, 28)}` : ""}
      </text>

      {/* the roadmap's cover, with how much is done on it */}
      <SvgCover id="rm-cover" x={IMG.x} y={IMG.y} w={IMG.w} h={IMG.h} r={22} s={s} src={covers[s.slug]} />
      <rect x={IMG.x + 16} y={IMG.y + IMG.h - 70} width={chipW} height="54" rx="16" fill="#0B1226" fillOpacity=".86" stroke="#FFFFFF" strokeOpacity=".14" />
      <text x={IMG.x + 34} y={IMG.y + IMG.h - 31} fill={accent} fontSize="34" fontWeight="700">{pctText}</text>
      <text x={IMG.x + 34 + pctW + 10} y={IMG.y + IMG.h - 34} fill="#C5D2E2" fontSize="16">{finished ? "done" : "complete"}</text>

      {/* one stop per phase */}
      <line x1={X0} y1={LY} x2={X1} y2={LY} stroke="#2B3A52" strokeWidth="6" strokeLinecap="round" />
      {states.map((st, i) => (i < n - 1 && st === "d" ? <line key={"l" + i} x1={xAt(i)} y1={LY} x2={xAt(i + 1)} y2={LY} stroke="#43D399" strokeWidth="6" /> : null))}
      {states.map((st, i) => st === "d"
        ? <circle key={i} cx={xAt(i)} cy={LY} r="11" fill="#43D399" />
        : i === curIdx
          ? <circle key={i} cx={xAt(i)} cy={LY} r="13" fill="#0D172A" stroke="#FF7130" strokeWidth="5" />
          : <circle key={i} cx={xAt(i)} cy={LY} r="10" fill="#0D172A" stroke={st === "s" ? "#FF9A5C" : "#475569"} strokeWidth="3" />)}
      <text x="64" y="538" fill="#8292AA" fontSize="14">Phase 1</text>
      <text x={W - 64} y="538" fill="#8292AA" fontSize="14" textAnchor="end">{`Phase ${n}`}</text>

      <text x="64" y="582" fill="#7E8DA5" fontSize="18" fontWeight="600">trackmyroadmap.com</text>
      <text x={W - 64} y="582" fill="#65758D" fontSize="13" textAnchor="end" letterSpacing="1.4">SMALL STEPS. REAL PROGRESS.</text>
    </svg>
  );
}
