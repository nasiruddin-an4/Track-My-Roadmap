import { Suspense } from "react";
import { AdminGate } from "@/components/admin/AdminGate";
import { IconCheck, IconMap, IconPulse, IconUsers, PageHead, Stat, pct } from "@/components/admin/ui";
import { UsersTable } from "@/components/admin/UsersTable";
import { adminInsights } from "@/lib/adminInsights";
import { checkAdmin } from "@/lib/supabase/admin";

export const metadata = { title: "Users" };

/** Every account: who they are, when they joined, when they last ticked something, and their progress. */
export default function AdminUsersPage() {
  return (
    <Suspense fallback={<div className="py-24 text-center text-muted" aria-busy="true">Loading…</div>}>
      <Users />
    </Suspense>
  );
}

async function Users() {
  const check = await checkAdmin();
  if (!check.ok) return <AdminGate check={check} />;
  const res = await adminInsights();
  if (!res.ok) {
    return (
      <div className="grid max-w-[640px] gap-2 rounded-2xl border border-line bg-surface p-6">
        <h1 className="m-0 text-[1.2rem] font-bold">Users aren&rsquo;t available yet</h1>
        <p className="m-0 text-muted">
          {res.reason === "no-secret-key"
            ? "Add SUPABASE_SECRET_KEY (see the Overview page for the steps), then reload."
            : res.message || "Supabase didn’t answer. Try again in a moment."}
        </p>
      </div>
    );
  }
  const { users, generatedAt, totals } = res.data;
  const notStarted = users.filter((u) => !u.lastActive).length;
  return (
    <div className="grid gap-6">
      <PageHead title="Users">Everyone with an account, newest activity first. Visible to admins only.</PageHead>
      <dl className="m-0 grid grid-cols-[repeat(auto-fit,minmax(min(100%,200px),1fr))] gap-3">
        <Stat lead label="Accounts" value={totals.users} icon={<IconUsers />} note={`+${totals.new7} this week · +${totals.new1} today`} />
        <Stat label="Active this week" value={totals.active7} icon={<IconPulse />} note={`${pct(totals.active7, totals.users)}% of accounts`} />
        <Stat label="Not started yet" value={notStarted} icon={<IconMap />} tone="highlight" note="signed up, never ticked a topic or habit" />
        <Stat label="Use the habit tracker" value={totals.habitUsers} icon={<IconCheck />} note={`${pct(totals.habitUsers, totals.users)}% of accounts`} />
      </dl>
      <UsersTable users={users} now={generatedAt} />
    </div>
  );
}
