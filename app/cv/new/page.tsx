import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CvStart } from "@/components/cv/CvStart";
import { SignInGate } from "@/components/SignInGate";
import { SiteFooter } from "@/components/SiteFooter";
import { isSignedIn } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "New CV", robots: { index: false, follow: false } };

/** A new CV: choose a design (filled with example text to replace, or blank), or import a file. */
export default function NewCvPage() {
  return (
    <Suspense fallback={<div className="wrap py-24 text-center text-muted" aria-busy="true">Loading templates…</div>}>
      <Gate />
    </Suspense>
  );
}

async function Gate() {
  if (!(await isSignedIn())) {
    return <SignInGate title="your CV" heading="Sign in to build your CV" backHref="/cv" backLabel="Back to the CV Builder" />;
  }
  return (
    <>
      <div className="wrap py-6 sm:py-10">
        <Link href="/cv" className="mb-3 inline-block text-[.9rem] font-semibold text-muted hover:text-ink">← Your CVs</Link>
        {/* the heading is CvStart's. An existing CV is uploaded in the editor's first step */}
        <CvStart />
      </div>
      <SiteFooter note="Your CVs are private to your account." />
    </>
  );
}
