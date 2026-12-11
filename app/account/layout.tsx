import type { Metadata } from "next";
import { AccountShell } from "@/components/account/AccountShell";
import { SiteFooter } from "@/components/SiteFooter";
import { CATALOG } from "@/lib/catalog";
import { roadmapCover } from "@/lib/roadmapCovers";

// each roadmap's cover picture, for the cards on the account pages (the logos add about 20 KB in all)
const ACCOUNT_CATALOG = CATALOG.map((c) => ({ ...c, cover: roadmapCover(c.slug, c.category) }));

export const metadata: Metadata = {
  title: { default: "Your account", template: "%s | Track My Roadmap" },
  robots: { index: false, follow: false },
};

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AccountShell catalog={ACCOUNT_CATALOG}>{children}</AccountShell>
      <SiteFooter />
    </>
  );
}
