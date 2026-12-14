"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { LogOut, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, SectionTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/input";
import { deleteAllData } from "@/lib/api/client";
import { errorText } from "@/lib/api/errors";
import { qk } from "@/lib/api/hooks";
import { updateDisplayName, useAuth } from "@/lib/auth";

function ProfileForm({ initial }: { initial: string }) {
  const qc = useQueryClient();
  const [name, setName] = useState(initial);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setMsg(null);
    try {
      await updateDisplayName(name.trim());
      await qc.invalidateQueries({ queryKey: qk.session });
      setMsg("Saved.");
    } catch (x) {
      setErr(errorText(x));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-3">
      <Field label="Display name" optional hint="Shown only to you." error={err ?? undefined}>
        {(p) => <Input value={name} maxLength={60} onChange={(e) => setName(e.target.value)} {...p} />}
      </Field>
      <div className="flex items-center gap-3">
        <Button type="submit" loading={busy}>
          Save name
        </Button>
        <span role="status" className="text-sm text-success-400">
          {msg}
        </span>
      </div>
    </form>
  );
}

export default function SettingsPage() {
  const { session, signOut } = useAuth();
  const qc = useQueryClient();
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [deleted, setDeleted] = useState(false);

  async function wipe() {
    setBusy(true);
    setErr(null);
    try {
      await deleteAllData();
      await qc.invalidateQueries({ queryKey: qk.incidents });
      qc.removeQueries({ queryKey: ["incident"] });
      setDeleted(true);
      setConfirm(false);
    } catch (e) {
      setErr(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  async function out() {
    await signOut();
    router.replace("/");
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-8">
      <h1 className="text-xl font-semibold text-ink-50">Settings</h1>

      <Card as="section" aria-labelledby="prof">
        <SectionTitle>
          <span id="prof">Profile</span>
        </SectionTitle>
        {session?.email && <p className="mb-3 text-sm text-ink-300">Signed in as {session.email}</p>}
        {session && <ProfileForm key={session.displayName ?? ""} initial={session.displayName ?? ""} />}
      </Card>

      <Card as="section" aria-labelledby="priv">
        <SectionTitle>
          <span id="priv">Privacy</span>
        </SectionTitle>
        <ul className="flex list-disc flex-col gap-2 pl-5 text-sm text-ink-200">
          <li>Your incident records are private to your account.</li>
          <li>
            SIMSwap SOS never asks for passwords, PINs, one-time codes, BVN, full card numbers or bank logins. If you add
            any by mistake, remove that evidence.
          </li>
          <li>It does not contact your provider, bank or regulator. You submit anything yourself.</li>
          <li>AI-assisted information may be incomplete. Review extracted details and check the cited official source.</li>
          {session?.demo && <li>Demo mode: everything here is fictional and stored only in this browser.</li>}
        </ul>
      </Card>

      <Card as="section" aria-labelledby="del" className="border-danger-500/40">
        <SectionTitle>
          <span id="del">Delete your data</span>
        </SectionTitle>
        <p className="mb-3 text-sm text-ink-200">
          Permanently deletes all your incidents, evidence, timeline entries, checklists and complaint drafts
          {session?.demo ? " from this browser" : ""}. This cannot be undone.
        </p>
        <Button variant="danger" onClick={() => setConfirm(true)}>
          <Trash2 aria-hidden className="size-4" strokeWidth={1.75} />
          Delete all my incident data
        </Button>
        {deleted && (
          <p role="status" className="mt-3 text-sm text-success-400">
            All incident data was deleted.
          </p>
        )}
      </Card>

      <div>
        <Button onClick={out}>
          <LogOut aria-hidden className="size-4" strokeWidth={1.75} />
          {session?.demo ? "Leave demo" : "Sign out"}
        </Button>
      </div>

      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Delete all incident data?"
        footer={
          <>
            <Button onClick={() => setConfirm(false)}>Keep my data</Button>
            <Button variant="danger" loading={busy} onClick={wipe}>
              Delete everything
            </Button>
          </>
        }
      >
        <p>
          This removes every incident record and everything attached to it. You will not be able to get it back.
        </p>
        {err && (
          <p role="alert" className="mt-2 text-danger-500">
            {err}
          </p>
        )}
      </Dialog>
    </div>
  );
}
