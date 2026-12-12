import { Suspense } from "react";
import { AdminGate } from "@/components/admin/AdminGate";
import { OverviewView } from "@/components/admin/Overview";
import { adminInsights } from "@/lib/adminInsights";
import { checkAdmin } from "@/lib/supabase/admin";

export const metadata = { title: "Overview" };

/** Admin home: who is signing up, who is active, which roadmaps are used, and where learners need videos. */
export default function AdminOverviewPage() {
  return (
    <Suspense fallback={<div className="py-24 text-center text-muted" aria-busy="true">Loading…</div>}>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  const check = await checkAdmin();
  if (!check.ok) return <AdminGate check={check} />;
  const res = await adminInsights();
  if (!res.ok) return res.reason === "no-secret-key" ? <SecretKeySetup /> : <LoadError message={res.message} />;
  return <OverviewView data={res.data} />;
}

function SecretKeySetup() {
  return (
    <div className="grid max-w-[640px] gap-4 rounded-2xl border border-line bg-surface p-6">
      <h1 className="m-0 font-display text-[1.5rem] font-bold">One step to turn on the overview</h1>
      <p className="m-0 text-muted">User numbers come from Supabase&rsquo;s protected user list, which the site reads on the server with a secret key.</p>
      <ol className="m-0 grid gap-2 pl-5 text-[.94rem]">
        <li>Supabase → <b>Project Settings → API Keys</b> → <b>Secret keys</b> → create one (name it &ldquo;server&rdquo;) and copy it.</li>
        <li>Add it to <code className="font-mono text-[.85em]">.env</code> as <code className="font-mono text-[.85em]">SUPABASE_SECRET_KEY=sb_secret_…</code> and restart <code className="font-mono text-[.85em]">npm run dev</code>.</li>
        <li>Add the same variable in <b>Vercel → Settings → Environment Variables</b>, then redeploy.</li>
      </ol>
      <p className="m-0 text-[.85rem] text-muted">Never name it with <code className="font-mono">NEXT_PUBLIC_</code>: that would send it to every visitor&rsquo;s browser.</p>
    </div>
  );
}

function LoadError({ message }: { message?: string }) {
  return (
    <div className="grid max-w-[640px] gap-2 rounded-2xl border border-danger/40 bg-surface p-6">
      <h1 className="m-0 text-[1.2rem] font-bold">Couldn&rsquo;t load the numbers</h1>
      <p className="m-0 text-muted">{message || "Supabase didn’t answer. Try again in a moment."}</p>
    </div>
  );
}

