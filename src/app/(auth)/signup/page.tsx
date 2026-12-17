import type { Metadata } from "next";
import { Suspense } from "react";
import { SignInForm } from "@/components/auth/SignInForm";

export const metadata: Metadata = { title: "Create account" };

type SignupPageProps = {
  searchParams: Promise<{ next?: string | string[] }>;
};

export default function SignupPage({ searchParams }: SignupPageProps) {
  return (
    <Suspense fallback={<p role="status" className="text-sm text-text-muted">Loading…</p>}>
      <SignupContent searchParams={searchParams} />
    </Suspense>
  );
}

async function SignupContent({ searchParams }: SignupPageProps) {
  const { next } = await searchParams;
  return <SignInForm mode="signup" next={typeof next === "string" ? next : undefined} />;
}
