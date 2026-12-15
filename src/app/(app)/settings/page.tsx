"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DangerSection } from "@/components/settings/DangerSection";
import { EmailSection } from "@/components/settings/EmailSection";
import { PasswordSection } from "@/components/settings/PasswordSection";
import { PrivacySection } from "@/components/settings/PrivacySection";
import { ProfileSection } from "@/components/settings/ProfileSection";
import { useAuth } from "@/lib/auth";

export default function SettingsPage() {
  const { session, signOut } = useAuth();
  const router = useRouter();

  async function out() {
    await signOut();
    router.replace("/");
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5">
      <div className="glass relative animate-rise overflow-hidden rounded-sheet p-5 sm:p-6">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-20 size-52 rounded-full bg-accent/15 blur-3xl" />
        <div className="relative">
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-accent-strong">Your account</p>
          <h1 className="mt-1.5 text-xl font-semibold tracking-tight text-text sm:text-2xl">Settings</h1>
        </div>
      </div>
      <ProfileSection />
      <EmailSection />
      <PasswordSection />
      <PrivacySection />
      <DangerSection />
      <div>
        <Button onClick={out}>
          <LogOut aria-hidden className="size-4" strokeWidth={1.75} />
          {session?.demo ? "Leave demo" : "Sign out"}
        </Button>
      </div>
    </div>
  );
}
