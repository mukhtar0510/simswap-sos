"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getOfficeSession } from "@/lib/office/session";

/** Sends staff to the portal if signed in, or to the office login page. */
export default function OfficeIndexPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace(getOfficeSession() ? "/office/dashboard" : "/office/login");
  }, [router]);
  return (
    <div className="flex min-h-screen items-center justify-center px-4" role="status">
      <p className="glass-strong rounded-card px-4 py-3 text-sm text-text-muted">Opening office portal…</p>
    </div>
  );
}
