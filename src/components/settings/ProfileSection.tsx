"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, SectionTitle } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { useProfile, useUpdateProfile } from "@/lib/api/hooks";
import { errorText } from "@/lib/api/errors";

function ProfileForm({ initial }: { initial: string }) {
  const update = useUpdateProfile();
  const [name, setName] = useState(initial);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setMsg(null);
    try {
      await update.mutateAsync({ display_name: name.trim() || null });
      setMsg("Saved.");
    } catch (x) {
      setErr(errorText(x));
    }
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-3">
      <Field label="Display name" optional hint="What we call you. Shown only to you." error={err ?? undefined}>
        {(p) => <Input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} autoComplete="nickname" {...p} />}
      </Field>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" variant="primary" loading={update.isPending}>
          Save name
        </Button>
        <span role="status" className="text-sm text-success">
          {msg}
        </span>
      </div>
    </form>
  );
}

export function ProfileSection() {
  const profile = useProfile();
  return (
    <Card as="section" aria-labelledby="sec-profile">
      <SectionTitle>
        <span id="sec-profile">Profile</span>
      </SectionTitle>
      {profile.isLoading ? (
        <p role="status" className="text-sm text-text-muted">Loading…</p>
      ) : (
        <ProfileForm key={profile.data?.display_name ?? ""} initial={profile.data?.display_name ?? ""} />
      )}
      {profile.isError && (
        <p role="alert" className="mt-3 text-sm text-danger">
          We could not load your profile. {errorText(profile.error)}
        </p>
      )}
    </Card>
  );
}
