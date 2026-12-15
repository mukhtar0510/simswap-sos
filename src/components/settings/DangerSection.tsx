"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { UserX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, SectionTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/input";
import { useDeleteAccount } from "@/lib/api/hooks";
import { errorText } from "@/lib/api/errors";
import { setFlash, useAuth } from "@/lib/auth";
import { isDemoMode } from "@/lib/supabase/config";
import { UnavailableInDemo } from "./Unavailable";

export function DangerSection() {
  const demo = isDemoMode();
  const router = useRouter();
  const { signOut } = useAuth();
  const del = useDeleteAccount();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [err, setErr] = useState<string | null>(null);

  function close() {
    if (del.isPending) return;
    setOpen(false);
    setTyped("");
    setErr(null);
  }

  async function confirmDelete() {
    setErr(null);
    try {
      await del.mutateAsync();
    } catch (e) {
      setErr(errorText(e));
      return;
    }
    await signOut();
    setFlash("account_deleted");
    router.replace("/");
  }

  return (
    <Card as="section" aria-labelledby="sec-danger" className="border-danger-border">
      <SectionTitle>
        <span id="sec-danger" className="text-danger">
          Danger zone
        </span>
      </SectionTitle>
      {demo ? (
        <UnavailableInDemo />
      ) : (
        <>
          <p className="mb-3 text-sm text-text-muted">
            Deleting your account removes every incident, file, your profile and your sign-in. We cannot restore any of
            it afterwards.
          </p>
          <Button variant="danger" onClick={() => setOpen(true)}>
            <UserX aria-hidden className="size-4" strokeWidth={1.75} />
            Delete my account
          </Button>
        </>
      )}

      <Dialog
        open={open}
        onClose={close}
        title="Delete your account?"
        footer={
          <>
            <Button onClick={close} disabled={del.isPending}>
              Keep my account
            </Button>
            <Button variant="danger" loading={del.isPending} disabled={typed !== "DELETE"} onClick={confirmDelete}>
              Delete my account
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p>
            This permanently deletes all your incidents, evidence files, checklists, complaint drafts, your profile and
            your sign-in. It cannot be undone.
          </p>
          <Field label="Type DELETE to confirm" error={err ?? undefined}>
            {(p) => (
              <Input
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                {...p}
              />
            )}
          </Field>
        </div>
      </Dialog>
    </Card>
  );
}
