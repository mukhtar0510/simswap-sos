"use client";

import Link from "next/link";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, SectionTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { deleteAllData } from "@/lib/api/client";
import { errorText } from "@/lib/api/errors";
import { qk } from "@/lib/api/hooks";
import { useAuth } from "@/lib/auth";

export function PrivacySection() {
  const { session } = useAuth();
  const qc = useQueryClient();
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

  return (
    <Card as="section" aria-labelledby="sec-privacy">
      <SectionTitle>
        <span id="sec-privacy">Privacy and data</span>
      </SectionTitle>
      <h3 className="mb-2 text-sm font-medium text-text">What is stored</h3>
      <ul className="mb-4 flex list-disc flex-col gap-2 pl-5 text-sm text-text-muted">
        <li>Your email, display name and sign-in details.</li>
        <li>Your incident records: what you wrote, timeline entries, checklist progress and complaint drafts.</li>
        <li>Files you upload as evidence, kept in private storage that only your account can reach.</li>
        <li>Minimal activity records that note an action happened. They do not contain your evidence.</li>
      </ul>
      <ul className="mb-4 flex list-disc flex-col gap-2 pl-5 text-sm text-text-muted">
        <li>
          SIMSwap SOS never asks for passwords, PINs, one-time codes, BVN, full card numbers or bank logins. If you add
          any by mistake, remove that evidence.
        </li>
        <li>It does not contact your provider, bank or regulator. You submit anything yourself.</li>
        <li>
          When you ask AI for a summary, checklist or complaint draft, the text and files of that incident are sent to
          Google Gemini from our server. AI-generated output can be incomplete or wrong.
        </li>
        {session?.demo && <li>Demo mode: everything here is fictional and stored only in this browser.</li>}
      </ul>
      <p className="mb-4 text-sm text-text-muted">
        Read the full{" "}
        <Link href="/privacy" className="text-accent-strong underline underline-offset-2">
          Privacy Policy
        </Link>{" "}
        and the{" "}
        <Link href="/faq" className="text-accent-strong underline underline-offset-2">
          FAQ
        </Link>
        .
      </p>

      <div className="border-t border-border pt-4">
        <h3 className="mb-1 text-sm font-medium text-text">Delete all incident data</h3>
        <p className="mb-3 text-sm text-text-muted">
          Permanently deletes all your incidents, evidence, timeline entries, checklists and complaint drafts
          {session?.demo ? " from this browser" : ""}. Your account stays. This cannot be undone.
        </p>
        <Button variant="danger" onClick={() => setConfirm(true)}>
          <Trash2 aria-hidden className="size-4" strokeWidth={1.75} />
          Delete all incident data
        </Button>
        {deleted && (
          <p role="status" className="mt-3 text-sm text-success">
            All incident data was deleted.
          </p>
        )}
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
        <p>This removes every incident record and everything attached to it. You will not be able to get it back.</p>
        {err && (
          <p role="alert" className="mt-2 text-danger">
            {err}
          </p>
        )}
      </Dialog>
    </Card>
  );
}
