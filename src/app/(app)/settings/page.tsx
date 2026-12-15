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
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <h1 className="text-xl font-semibold text-text">Settings</h1>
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
