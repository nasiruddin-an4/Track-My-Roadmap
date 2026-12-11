"use client";

/*
 * THE floating "Ask AI Tutor" button: the only floating AI button in the app. The root layout renders it once, so
 * it's on every page; never render it again in a page, or make a page-specific copy (see
 * .claude/skills/track-my-roadmap-ui/SKILL.md).
 *
 * Click: opens the AI Tutor page (/ai). Not shown on that page itself or in the admin area, nor while the habit
 * setup's sticky "Start tracking" bar is on screen, where it would sit on top of that bar's button. Likewise in the CV
 * editor on wide screens (.cv-editor), where it would sit on the preview's page counter and zoom.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AI_PAGE, Sparkle } from "@/components/ai/shared";

const HIDDEN_ON = [AI_PAGE, "/admin"];

export function AiTutorButton() {
  const path = usePathname();
  if (HIDDEN_ON.some((p) => path === p || path.startsWith(p + "/"))) return null;
  return (
    <Link href={AI_PAGE}
      className="group fixed right-4 bottom-[max(16px,env(safe-area-inset-bottom))] z-30 inline-flex h-12 items-center gap-2 overflow-hidden rounded-full bg-route pr-5 pl-3.5 font-semibold text-route-ink shadow-[0_10px_30px_rgba(124,149,255,.35)] transition duration-300 hover:brightness-110 hover:shadow-[0_14px_40px_rgba(124,149,255,.55)] focus-visible:shadow-[0_14px_40px_rgba(124,149,255,.55)] motion-safe:hover:scale-105 motion-safe:active:scale-95 print:hidden max-sm:size-14 max-sm:justify-center max-sm:p-0 [body:has(.setup-f)_&]:hidden lg:[body:has(.cv-editor)_&]:hidden">
      {/* hover: a soft shine sweeps across once */}
      <span aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 -left-2/3 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/45 to-transparent opacity-0 group-hover:opacity-100 motion-safe:group-hover:translate-x-[320%] motion-safe:transition-transform motion-safe:duration-700 motion-safe:ease-out" />
      {/* hover: the sparkle rolls half a turn and grows a little */}
      <span className="relative grid place-items-center motion-safe:transition-transform motion-safe:duration-500 motion-safe:ease-[cubic-bezier(.34,1.56,.64,1)] motion-safe:group-hover:scale-125 motion-safe:group-hover:rotate-180 motion-safe:group-focus-visible:rotate-180">
        <Sparkle size={20} />
      </span>
      <span className="relative max-sm:sr-only">Ask AI Tutor</span>
    </Link>
  );
}
