"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useAccount, type RoadmapStat } from "@/components/account/AccountData";
import { btnPrimary, Empty, Loading, PageHead, PhaseSegs } from "@/components/account/ui";
import { clip, downloadSvgAsPng, fileSlug, toDataUrl } from "@/components/account/svgExport";
import { Arrow } from "@/components/icons";
import { RoadmapCoverThumb } from "@/components/roadmap/RoadmapCoverCard";

const LOGO_SRC = "/brand/logo.png"; // 504×144, for light backgrounds

/** Certificates you've earned, and a look at the next one: what it will be and how far you are from it. */
export function CertificatesView() {
  const a = useAccount();
  // the logo goes into the certificate as a data: URL so the downloaded PNG includes it
  const [logo, setLogo] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    toDataUrl(LOGO_SRC).then((u) => { if (live) setLogo(u); }, () => { if (live) setLogo(LOGO_SRC); });
    return () => { live = false; };
  }, []);
  if (a.status === "loading") return <Loading />;

  const earned = a.completed;
  // furthest along first; on a tie, the one worked on most recently
  const closest = [...a.inProgress].sort((x, y) => y.pct - x.pct || y.updatedAt - x.updatedAt);
  const hero = earned.length ? null : closest[0];
  const rest = closest.filter((s) => s !== hero).slice(0, 4);

  return (
    <>
      <PageHead title="Certificates" lead="Finish every phase of a roadmap to earn its certificate. Download it as an image or add it to your LinkedIn profile." />

      {earned.length > 0 && (
        <section aria-labelledby="earnedH" className="grid gap-4">
          <SectionTitle id="earnedH" title="Earned" count={earned.length} />
          <ul className="m-0 grid list-none gap-5 p-0 xl:grid-cols-2">
            {earned.map((s) => <EarnedCard key={s.slug} s={s} name={a.profile.name} logo={logo} />)}
          </ul>
        </section>
      )}

      {hero && <NextCertificate s={hero} name={a.profile.name} logo={logo} />}

      {rest.length > 0 && (
        <section aria-labelledby="nextH" className="mt-10 grid gap-4">
          <SectionTitle id="nextH" title={earned.length ? "Up next" : "Also on the way"} />
          <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">
            {rest.map((s) => <OnTheWay key={s.slug} s={s} />)}
          </ul>
        </section>
      )}

      {!earned.length && !closest.length && (
        <Empty title="No certificates yet" icon={<BadgeIcon size={30} />}
          action={<Link href="/roadmaps" className={btnPrimary}>Browse roadmaps <Arrow size={15} /></Link>}>
          Start a roadmap and finish every phase. Its certificate will appear here, ready to download.
        </Empty>
      )}
    </>
  );
}

function SectionTitle({ id, title, count }: { id: string; title: string; count?: number }) {
  return (
    <h2 id={id} className="m-0 flex items-center gap-2.5 font-display text-[1.3rem] font-bold tracking-[-.02em]">
      {title}
      {count != null && <span className="grid min-w-6 place-items-center rounded-full bg-done-soft px-2 py-0.5 font-mono text-[.78rem] text-done">{count}</span>}
    </h2>
  );
}

const dateOf = (s: RoadmapStat) => {
  const when = s.completedAt || s.updatedAt; // completion date; older progress without one falls back to the last edit
  return when ? new Date(when) : null;
};
const longDate = (d: Date | null) => (d ? d.toLocaleDateString("en", { day: "numeric", month: "long", year: "numeric" }) : "");

/** LinkedIn's "add a certification" form, filled in. */
function linkedInUrl(s: RoadmapStat, d: Date | null) {
  const q = new URLSearchParams({ startTask: "CERTIFICATION_NAME", name: `${s.title} Roadmap`, organizationName: "Track My Roadmap" });
  if (d) { q.set("issueYear", String(d.getFullYear())); q.set("issueMonth", String(d.getMonth() + 1)); }
  return `https://www.linkedin.com/profile/add?${q}`;
}

/** An earned certificate: the certificate itself, then how to use it. */
function EarnedCard({ s, name, logo }: { s: RoadmapStat; name: string; logo: string | null }) {
  const svg = useRef<SVGSVGElement>(null);
  const [state, setState] = useState<"idle" | "busy" | "error">("idle");
  const d = dateOf(s);

  async function save() {
    if (!svg.current) return;
    setState("busy");
    try { await downloadSvgAsPng(svg.current, `certificate-${fileSlug(s.title)}.png`); setState("idle"); }
    catch { setState("error"); }
  }

  return (
    <li className="grid overflow-hidden rounded-[22px] border border-done/35 bg-surface">
      <div className="bg-sunk p-3 sm:p-4">
        <div className="overflow-hidden rounded-xl">
          <CertificateSvg ref={svg} s={s} name={name} date={longDate(d)} logo={logo} />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line p-4">
        <div className="grid min-w-0 gap-0.5">
          <b className="truncate font-display text-[1.05rem]">{s.title}</b>
          <span className="text-[.84rem] text-done">{d ? `Completed ${longDate(d)}` : "Completed"}</span>
        </div>
        <div className="flex flex-wrap gap-2 max-sm:w-full">
          <a href={linkedInUrl(s, d)} target="_blank" rel="noopener noreferrer"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-line px-3.5 text-[.9rem] font-semibold whitespace-nowrap transition hover:border-muted max-sm:flex-1">
            <span className="grid size-5 place-items-center rounded bg-[#0A66C2] text-white" aria-hidden="true">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M6.9 8.6H3.4V20h3.5V8.6ZM5.2 3a2 2 0 1 0 0 4.1A2 2 0 0 0 5.2 3Zm14.9 10c0-3-1.6-4.7-4.2-4.7-1.7 0-2.6.9-3.1 1.6V8.6H9.4V20h3.4v-5.8c0-1.5.3-3 2.2-3 1.8 0 1.8 1.7 1.8 3.1V20h3.4v-7Z" /></svg>
            </span>
            Add to LinkedIn
          </a>
          <button type="button" onClick={save} disabled={state === "busy" || !logo}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-route px-4 text-[.9rem] font-semibold whitespace-nowrap text-route-ink transition hover:brightness-110 disabled:opacity-60 max-sm:flex-1">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4v11m-5-5 5 5 5-5M5 20h14" /></svg>
            {state === "busy" ? "Preparing…" : state === "error" ? "Try again" : "Download PNG"}
          </button>
        </div>
      </div>
    </li>
  );
}

/** Before the first certificate: what it will look like (locked), and how far there is to go. */
function NextCertificate({ s, name, logo }: { s: RoadmapStat; name: string; logo: string | null }) {
  const left = Math.max(0, s.total - s.done);
  return (
    <section aria-labelledby="firstH" style={{ "--tint": s.cover?.tint ?? "124 149 255" } as React.CSSProperties}
      className="grid overflow-hidden rounded-[22px] border border-line bg-surface lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="bg-sunk p-3 sm:p-4">
        <div className="relative overflow-hidden rounded-xl">
          <div aria-hidden="true" className="opacity-55 blur-[1.5px] grayscale-[.35]">
            <CertificateSvg s={s} name={name} date="" logo={logo} />
          </div>
          <span className="absolute inset-0 grid place-items-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#0B1226]/85 px-4 py-2 text-[.88rem] font-semibold text-white ring-1 ring-white/10 backdrop-blur-md">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="2" /><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" /></svg>
              Unlocks at 100%
            </span>
          </span>
        </div>
      </div>

      <div className="grid content-center gap-4 p-5 sm:p-6 lg:p-7">
        <div className="grid gap-1.5">
          <span className="eyebrow text-[rgb(var(--tint))]">Your first certificate</span>
          <h2 id="firstH" className="m-0 font-display text-[clamp(1.4rem,2.4vw,1.75rem)] leading-tight font-bold tracking-[-.02em]">{s.title}</h2>
          <p className="m-0 text-[.92rem] text-muted">Finish all {s.phaseCount} phases to unlock it. {left} {left === 1 ? "topic" : "topics"} to go.</p>
        </div>
        <div className="grid gap-2">
          <div className="flex items-baseline justify-between gap-3">
            <b className="font-display text-[2rem] leading-none tabular-nums">{s.pct}%</b>
            <span className="text-[.84rem] text-muted">{s.phasesDone} of {s.phaseCount} phases</span>
          </div>
          <PhaseSegs s={s} />
        </div>
        <Link href={`/roadmaps/${s.slug}/track`} className={btnPrimary + " h-11 w-fit px-5 max-sm:w-full"}>
          Keep going <Arrow size={15} />
        </Link>
      </div>
    </section>
  );
}

/** A roadmap still in progress: how close its certificate is. */
function OnTheWay({ s }: { s: RoadmapStat }) {
  const left = Math.max(0, s.total - s.done);
  return (
    <li style={{ "--tint": s.cover?.tint ?? "124 149 255" } as React.CSSProperties}>
      <Link href={`/roadmaps/${s.slug}/track`} className="group grid h-full gap-3 rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-muted">
        <span className="flex items-center gap-3">
          <span className="relative size-11 flex-none overflow-hidden rounded-xl bg-[#111a30] ring-1 ring-white/10">
            {s.cover && <RoadmapCoverThumb cover={s.cover} size={44} />}
          </span>
          <span className="grid min-w-0 flex-1">
            <b className="truncate font-display text-[1.02rem] group-hover:text-route">{s.title}</b>
            <span className="text-[.82rem] text-muted">{left} {left === 1 ? "topic" : "topics"} to go</span>
          </span>
          <b className="font-mono text-[.9rem] font-semibold">{s.pct}%</b>
        </span>
        <PhaseSegs s={s} />
      </Link>
    </li>
  );
}

function BadgeIcon({ size = 20 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="9" r="5.5" /><path d="m8.5 13.5-1.5 7 5-2.5 5 2.5-1.5-7" /></svg>;
}

/* ---------- the certificate (1414 × 1000, A4 landscape) ---------- */

function CertificateSvg({ s, name, date, logo, ref }: { s: RoadmapStat; name: string; date: string; logo: string | null; ref?: React.Ref<SVGSVGElement> }) {
  const W = 1414, H = 1000, cx = W / 2;
  const title = clip(s.title, 30);
  const corner = (x: number, y: number, sx: number, sy: number) =>
    <path d={`M${x} ${y + sy * 70}V${y}H${x + sx * 70}`} fill="none" stroke="#FF5A00" strokeWidth="5" strokeLinecap="round" />;

  return (
    <svg ref={ref} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Certificate: ${name} completed the ${s.title} roadmap`} className="block h-auto w-full"
      style={{ fontFamily: "var(--display), system-ui, sans-serif" }}>
      <defs>
        <linearGradient id="cert-paper" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFFDF8" /><stop offset="1" stopColor="#FBF6EC" />
        </linearGradient>
        <clipPath id="cert-inner"><rect x="58" y="58" width={W - 116} height={H - 116} rx="4" /></clipPath>
      </defs>
      <rect width={W} height={H} fill="url(#cert-paper)" />
      {/* a faint road across the page, like the logo's, kept inside the frame */}
      <g clipPath="url(#cert-inner)">
        <path d="M-20 900C260 880 330 700 600 720S1000 860 1180 640 1360 300 1440 260" fill="none" stroke="#FF5A00" strokeOpacity=".055" strokeWidth="46" strokeLinecap="round" />
        <path d="M-20 900C260 880 330 700 600 720S1000 860 1180 640 1360 300 1440 260" fill="none" stroke="#FF5A00" strokeOpacity=".13" strokeWidth="3" strokeDasharray="18 22" strokeLinecap="round" />
      </g>

      {/* frame */}
      <rect x="40" y="40" width={W - 80} height={H - 80} rx="6" fill="none" stroke="#0F172A" strokeOpacity=".85" strokeWidth="2.5" />
      <rect x="58" y="58" width={W - 116} height={H - 116} rx="4" fill="none" stroke="#0F172A" strokeOpacity=".18" strokeWidth="1.5" />
      {corner(40, 40, 1, 1)}{corner(W - 40, 40, -1, 1)}{corner(40, H - 40, 1, -1)}{corner(W - 40, H - 40, -1, -1)}

      {/* brand */}
      {logo
        ? <image href={logo} x={cx - 147} y="104" width="294" height="84" preserveAspectRatio="xMidYMid meet" />
        : <text x={cx} y="160" fill="#FF5A00" fontSize="28" fontWeight="700" textAnchor="middle" letterSpacing="5">TRACK MY ROADMAP</text>}

      <text x={cx} y="262" fill="#0F172A" fontSize="30" fontWeight="700" textAnchor="middle" letterSpacing="10">CERTIFICATE OF COMPLETION</text>
      <path d={`M${cx - 60} 290h120`} stroke="#FF5A00" strokeWidth="3" strokeLinecap="round" />

      <text x={cx} y="358" fill="#64748B" fontSize="26" textAnchor="middle">This certifies that</text>
      <text x={cx} y="456" fill="#0F172A" fontSize={name.length > 22 ? 64 : 80} fontWeight="700" textAnchor="middle" letterSpacing="-1">{clip(name, 30)}</text>
      <line x1={cx - 340} y1="494" x2={cx + 340} y2="494" stroke="#CBD5E1" strokeWidth="2" />
      <text x={cx} y="560" fill="#64748B" fontSize="26" textAnchor="middle">has completed every phase of the</text>
      <text x={cx} y="636" fill="#1E2A55" fontSize={title.length > 22 ? 46 : 54} fontWeight="700" textAnchor="middle">{title} Roadmap</text>
      <text x={cx} y="690" fill="#64748B" fontSize="22" textAnchor="middle" letterSpacing="1">{`${s.phaseCount} PHASES  ·  ${s.total} TOPICS`}</text>

      {/* date, seal, issuer */}
      <g transform={`translate(290 ${H - 176})`}>
        <text x="0" y="0" fill="#0F172A" fontSize="27" fontWeight="600" textAnchor="middle">{date || "—"}</text>
        <line x1="-150" y1="20" x2="150" y2="20" stroke="#94A3B8" strokeWidth="1.5" />
        <text x="0" y="54" fill="#64748B" fontSize="20" textAnchor="middle" letterSpacing="2">DATE</text>
      </g>
      <g transform={`translate(${cx} ${H - 168})`}>
        <circle r="70" fill="#FF5A00" fillOpacity=".12" />
        <circle r="58" fill="#FF5A00" />
        <circle r="48" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="2" strokeDasharray="3 6" />
        <path d="M-20 2l13 13 28-30" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <g transform={`translate(${W - 290} ${H - 176})`}>
        <text x="0" y="0" fill="#0F172A" fontSize="27" fontWeight="600" textAnchor="middle">trackmyroadmap.com</text>
        <line x1="-150" y1="20" x2="150" y2="20" stroke="#94A3B8" strokeWidth="1.5" />
        <text x="0" y="54" fill="#64748B" fontSize="20" textAnchor="middle" letterSpacing="2">ISSUED BY</text>
      </g>
    </svg>
  );
}
