import Link from "next/link";
import { Arrow } from "@/components/icons";
import type { ToolGroup } from "@/lib/tools/registry";
import type { CardTool } from "./ToolCard";
import { GROUP_TINT, GroupIcon, ToolIcon } from "./ToolIcon";

export type ExplorerTool = CardTool;
type Group = { key: ToolGroup; short: string };

const hrefOf = (t: CardTool) => t.href ?? `/tools/${t.slug}`;
/** sets `--tint` to a category's colour, for rgb(var(--tint) / .1) */
const tintOf = (rgb: string) => ({ "--tint": rgb }) as React.CSSProperties;
const GRID = "m-0 grid list-none grid-cols-2 gap-3 p-0 lg:grid-cols-4";

/** The /tools list: the tools used most, then every tool, both as cards four to a row (two on phones). */
export function ToolsExplorer({ tools, groups, popular }: { tools: ExplorerTool[]; groups: Group[]; popular: string[] }) {
  const label = (g: ToolGroup) => groups.find((x) => x.key === g)?.short ?? "";
  // every tool, a group at a time in the groups' order, so tools that do similar things sit together
  const all = groups.flatMap((g) => tools.filter((t) => t.group === g.key));
  return (
    <div className="grid gap-14">
      <section aria-labelledby="popularH" className="grid gap-5">
        <SectionTitle id="popularH" title="Most used" text="Start here: the tools people open most." />
        <ul className={GRID}>
          {popular.map((slug) => tools.find((t) => t.slug === slug)).filter((t): t is ExplorerTool => !!t).map((t) => (
            <li key={t.slug}><ToolTile tool={t} group={label(t.group)} /></li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="allH" className="grid gap-5">
        <SectionTitle id="allH" title="All tools" text={`Every one of the ${tools.length}, free to use.`} />
        <ul className={GRID}>
          {all.map((t) => <li key={t.slug}><ToolTile tool={t} group={label(t.group)} /></li>)}
        </ul>
      </section>
    </div>
  );
}

function SectionTitle({ id, title, text }: { id: string; title: string; text: string }) {
  return (
    <div className="grid gap-1">
      <h2 id={id} className="my-0 font-display text-[clamp(1.4rem,2.6vw,1.75rem)] font-bold tracking-[-.025em]">{title}</h2>
      <p className="m-0 text-[.95rem] text-muted">{text}</p>
    </div>
  );
}

/**
 * A tool as a card, tinted with its group's colour: icon, group, name, what it does in English and Bengali, and
 * "Open". Phones show the icon, group and name only, two to a row.
 */
function ToolTile({ tool, group }: { tool: ExplorerTool; group: string }) {
  return (
    <Link href={hrefOf(tool)} style={tintOf(GROUP_TINT[tool.group])}
      className="group flex h-full flex-col gap-1.5 rounded-[22px] border border-line bg-surface bg-[linear-gradient(155deg,rgb(var(--tint)/.13),transparent_62%)] p-4 transition duration-200 hover:-translate-y-0.5 hover:border-[rgb(var(--tint)/.7)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[rgb(var(--tint))] sm:p-5">
      <span className="mb-3 flex items-start justify-between gap-2 sm:mb-4">
        <ToolIcon slug={tool.slug} group={tool.group} size={48} />
        {tool.badge && <span className="rounded-full bg-sunk px-2 py-0.5 text-[.68rem] font-semibold whitespace-nowrap text-muted">{tool.badge}</span>}
      </span>
      <span className="inline-flex items-center gap-1.5 text-[.74rem] font-semibold tracking-[.04em] text-[rgb(var(--tint))] uppercase">
        <GroupIcon group={tool.group} size={13} />
        {group}
      </span>
      {/* titles line up across the row; "Open" sits at the bottom whatever the summary's length */}
      <b className="font-display text-[1.08rem] leading-tight tracking-[-.015em] sm:text-[1.2rem]">{tool.name}</b>
      <span className="hidden text-[.9rem] leading-snug text-muted sm:block">{tool.summary}</span>
      <span lang="bn" className="hidden text-[.84rem] leading-snug text-muted/75 sm:block">{tool.bn}</span>
      <span className="mt-auto inline-flex items-center gap-1.5 pt-3 text-[.9rem] font-semibold text-[rgb(var(--tint))]">
        Open <span className="transition-transform group-hover:translate-x-0.5"><Arrow size={14} /></span>
      </span>
    </Link>
  );
}
