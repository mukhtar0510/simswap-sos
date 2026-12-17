"use client";

import { Fragment, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Info,
  MessageSquarePlus,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import type {
  AssignOfficeCaseRequest,
  CreateOfficeMessageRequest,
  CreateOfficeNoteRequest,
  OfficeCaseDetail,
  OfficeCasePriority,
  OfficeCaseStatus,
  OfficeMe,
  OfficeMessageChannel,
  OfficeMessageDirection,
  OfficeStaffMember,
  OfficeVerificationChoice,
  RecordOfficeVerificationRequest,
  UpdateOfficeCaseRequest,
} from "@/types/office";
import {
  OFFICE_CASE_PRIORITIES,
  OFFICE_MESSAGE_CHANNELS,
  OFFICE_MESSAGE_DIRECTIONS,
  OFFICE_VERIFICATION_CHOICES,
} from "@/types/office";
import { OfficeApiError } from "@/lib/office/errors";
import {
  CASE_STATUS_TRANSITIONS,
  OFFICE_MESSAGE_TEMPLATES,
  assignableStaffIds,
  canAssignOthers,
  canEditAssignment,
  isConclusiveDecision,
  needsSupervisorForStatus,
  officeChannelLabels,
  officeConfirmationLabels,
  officeDecisionLabels,
  officeDirectionLabels,
  officePriorityLabels,
  officeRoleLabels,
  officeStatusLabels,
} from "@/lib/office/rules";
import { incidentTypeLabels } from "@/lib/labels";
import { SENSITIVE_BLOCK_MESSAGE, detectSensitive } from "@/lib/validation/sensitive";
import { cn, formatDateTime } from "@/lib/utils";

interface Props {
  me: OfficeMe;
  detail: OfficeCaseDetail;
  staff: OfficeStaffMember[];
  onBack: () => void;
  onUpdate: (body: UpdateOfficeCaseRequest) => Promise<void>;
  onAssign: (body: AssignOfficeCaseRequest) => Promise<void>;
  onMessage: (body: CreateOfficeMessageRequest) => Promise<void>;
  onNote: (body: CreateOfficeNoteRequest) => Promise<void>;
  onVerify: (body: RecordOfficeVerificationRequest) => Promise<void>;
}

function statusActionLabel(from: OfficeCaseStatus, to: OfficeCaseStatus): string {
  if (to === "open" && (from === "resolved" || from === "closed")) return "Reopen case";
  if (to === "open" && from === "new") return "Start review";
  if (to === "open" && from === "waiting_customer") return "Resume review";
  if (to === "waiting_customer") return "Mark waiting on customer";
  if (to === "closed") return "Close case";
  return `Move to ${officeStatusLabels[to]}`;
}

function roleLabel(role: string): string {
  return (officeRoleLabels as Record<string, string>)[role] ?? role;
}

/** Which card an action or validation message belongs to, so feedback is shown next to the control that caused it. */
type Scope = "status" | "priority" | "assign" | "message" | "note" | "verify";

interface Feedback {
  scope: Scope;
  kind: "error" | "success";
  text: string;
  /** Id of the form control the error is about (gets aria-invalid and receives focus). */
  field?: string;
}

/** Heading that receives focus when the control the user activated disappears or is disabled. */
const SCOPE_HEADING: Record<Scope, string> = {
  status: "ws-status-heading",
  priority: "ws-status-heading",
  assign: "ws-assign-heading",
  message: "ws-message-heading",
  note: "ws-notes-heading",
  verify: "ws-verify-heading",
};

export function OfficeCaseWorkspace({
  me,
  detail,
  staff,
  onBack,
  onUpdate,
  onAssign,
  onMessage,
  onNote,
  onVerify,
}: Props) {
  const kase = detail.case;
  const [busy, setBusy] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  // Keep keyboard and screen reader users in place after an action: focus the field with the error,
  // or the card heading when the button they used was removed or disabled while saving.
  useEffect(() => {
    if (!feedback) return;
    if (feedback.field) {
      document.getElementById(feedback.field)?.focus();
      return;
    }
    const active = document.activeElement;
    const focusLost =
      !active ||
      active === document.body ||
      !active.isConnected ||
      (active instanceof HTMLButtonElement && active.disabled);
    if (focusLost) document.getElementById(SCOPE_HEADING[feedback.scope])?.focus();
  }, [feedback]);

  // status + priority
  const transitions = CASE_STATUS_TRANSITIONS[kase.status].filter(
    (to) => !needsSupervisorForStatus(kase.status, to) || canAssignOthers(me.staff.role),
  );
  const supervisorOnlyHidden = CASE_STATUS_TRANSITIONS[kase.status].some((to) => !transitions.includes(to));
  const [priorityDraft, setPriorityDraft] = useState<OfficeCasePriority>(kase.priority);

  // assignment
  const directoryIds = staff.map((s) => s.id);
  const allowedIds = assignableStaffIds(me.staff.role, kase.assignee_id, me.staff.id, directoryIds);
  const canEditAssign = canEditAssignment(me.staff.role, kase.assignee_id, me.staff.id);
  const showUnassignedOption = canAssignOthers(me.staff.role) || kase.assignee_id === me.staff.id;
  const assignOptions = staff.filter((s) => allowedIds.includes(s.id));
  const [assigneeDraft, setAssigneeDraft] = useState<string>(
    kase.assignee_id ?? (!showUnassignedOption ? (allowedIds[0] ?? "") : ""),
  );

  // customer communication
  const [msgDirection, setMsgDirection] = useState<OfficeMessageDirection>("outbound");
  const [msgChannel, setMsgChannel] = useState<OfficeMessageChannel>("email");
  const [msgSubject, setMsgSubject] = useState("");
  const [msgBody, setMsgBody] = useState("");
  const [msgAwaitReply, setMsgAwaitReply] = useState(false);

  // internal note
  const [noteBody, setNoteBody] = useState("");

  // verification
  const [decision, setDecision] = useState<OfficeVerificationChoice | "">(
    kase.verification_decision === "none" ? "" : kase.verification_decision,
  );
  const [checkedNin, setCheckedNin] = useState(kase.verification_checked_nin);
  const [checkedBiometrics, setCheckedBiometrics] = useState(kase.verification_checked_biometrics);
  const [checkedForm, setCheckedForm] = useState(kase.verification_checked_form);
  const [checkedProxy, setCheckedProxy] = useState(kase.verification_checked_proxy);
  const [verificationNote, setVerificationNote] = useState(kase.verification_note ?? "");

  const conclusiveRecorded = isConclusiveDecision(kase.verification_decision);
  const canEditVerification =
    kase.status !== "closed" && (!conclusiveRecorded || canAssignOthers(me.staff.role));
  const coreChecksDone = checkedNin && checkedBiometrics;
  const chosenDecisionConclusive = decision !== "" && isConclusiveDecision(decision);
  const verificationReady =
    decision !== "" && (!chosenDecisionConclusive || coreChecksDone) && canEditVerification;

  async function run(key: string, action: () => Promise<void>, okMessage?: string): Promise<boolean> {
    const scope = key.split(":")[0] as Scope;
    setBusy(key);
    setFeedback(null);
    try {
      await action();
      if (okMessage) setFeedback({ scope, kind: "success", text: okMessage });
      return true;
    } catch (err) {
      setFeedback({
        scope,
        kind: "error",
        text:
          err instanceof OfficeApiError ? err.message : "Something went wrong. Check your connection and try again.",
      });
      return false;
    } finally {
      setBusy(null);
    }
  }

  function fieldError(scope: Scope, field: string, text: string) {
    setFeedback({ scope, kind: "error", text, field });
  }

  /** Blocks the submit when a field contains sensitive data and points the error at that field. */
  function guardSensitive(scope: Scope, fields: Array<[id: string, value: string | null | undefined]>): boolean {
    const blocked = fields.find(([, value]) => value && detectSensitive(value).blocking);
    if (blocked) {
      fieldError(scope, blocked[0], SENSITIVE_BLOCK_MESSAGE);
      return true;
    }
    return false;
  }

  /** aria-invalid / aria-describedby for a control, plus any extra description ids. */
  function errorProps(id: string, ...describedBy: Array<string | false | null | undefined>) {
    const invalid = feedback?.kind === "error" && feedback.field === id;
    const ids = [...describedBy, invalid && `${id}-error`].filter(Boolean).join(" ");
    return {
      "aria-invalid": invalid || undefined,
      "aria-describedby": ids || undefined,
    };
  }

  function fieldErrorText(id: string) {
    if (feedback?.kind !== "error" || feedback.field !== id) return null;
    return (
      <p id={`${id}-error`} className="of-field-error">
        <AlertTriangle aria-hidden size={14} strokeWidth={1.75} />
        <span>{feedback.text}</span>
      </p>
    );
  }

  /** Visible result of an action, shown inside the card where the action happened. */
  function scopeFeedback(...scopes: Scope[]) {
    if (!feedback || feedback.field || !scopes.includes(feedback.scope)) return null;
    return feedback.kind === "error" ? (
      <div className="of-alert of-alert-danger" role="alert">
        <AlertTriangle aria-hidden size={16} strokeWidth={1.75} />
        <span>{feedback.text}</span>
      </div>
    ) : (
      // Announced through the persistent status region at the top of the workspace.
      <div className="of-alert of-alert-success">
        <CheckCircle2 aria-hidden size={16} strokeWidth={1.75} />
        <span>{feedback.text}</span>
      </div>
    );
  }

  function applyTemplate(key: string) {
    const t = OFFICE_MESSAGE_TEMPLATES.find((item) => item.key === key);
    if (!t) return;
    setMsgDirection("outbound");
    setMsgSubject(t.subject);
    setMsgBody(t.body);
    setMsgAwaitReply(t.key === "ask_info");
  }

  async function submitMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!msgBody.trim()) {
      fieldError("message", "msg-body", "Write the message before logging it.");
      return;
    }
    if (
      guardSensitive("message", [
        ["msg-subject", msgSubject],
        ["msg-body", msgBody],
      ])
    )
      return;
    const ok = await run(
      "message",
      () =>
        onMessage({
          direction: msgDirection,
          channel: msgChannel,
          subject: msgSubject.trim() ? msgSubject.trim() : null,
          body: msgBody.trim(),
          await_reply: msgDirection === "outbound" ? msgAwaitReply : false,
        }),
      "Message logged in the customer communication record.",
    );
    if (ok) {
      setMsgSubject("");
      setMsgBody("");
      setMsgAwaitReply(false);
    }
  }

  async function submitNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteBody.trim()) {
      fieldError("note", "note-body", "Write a note before saving it.");
      return;
    }
    if (guardSensitive("note", [["note-body", noteBody]])) return;
    const ok = await run("note", () => onNote({ body: noteBody.trim() }), "Internal note added.");
    if (ok) setNoteBody("");
  }

  async function submitVerification(e: React.FormEvent) {
    e.preventDefault();
    if (decision === "") {
      fieldError("verify", "verification-decision", "Choose a verification outcome.");
      return;
    }
    if (isConclusiveDecision(decision) && !coreChecksDone) {
      fieldError(
        "verify",
        checkedNin ? "chk-bio" : "chk-nin",
        "Complete the NIN and biometric checks before recording this decision.",
      );
      return;
    }
    if (guardSensitive("verify", [["verification-note", verificationNote]])) return;
    await run(
      "verify",
      () =>
        onVerify({
          decision,
          checked_nin: checkedNin,
          checked_biometrics: checkedBiometrics,
          checked_form: checkedForm,
          checked_proxy: checkedProxy,
          note: verificationNote.trim() ? verificationNote.trim() : null,
        }),
      "Verification recorded.",
    );
  }

  const decisionTone =
    kase.verification_decision === "replacement_confirmed_unauthorized"
      ? "of-alert-danger"
      : kase.verification_decision === "no_replacement_found"
        ? "of-alert-success"
        : "of-alert-warning";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div>
        <button type="button" className="of-btn of-btn-ghost of-btn-sm" onClick={onBack}>
          <ArrowLeft aria-hidden size={15} strokeWidth={1.75} />
          Back to case queue
        </button>
      </div>

      {/* Always in the DOM so screen readers reliably announce save confirmations. */}
      <div className="of-sr-only" role="status">
        {feedback?.kind === "success" ? feedback.text : ""}
      </div>

      {/* Case header */}
      <section className="of-card of-case-header" aria-labelledby="ws-customer-heading">
        <div className="of-case-meta">
          <span className="of-mono" style={{ fontSize: 15, fontWeight: 600 }}>
            <span className="of-sr-only">Case reference </span>
            {kase.case_ref}
          </span>
          <span className={cn("of-badge", `of-badge-${kase.status}`)}>
            <span className="of-sr-only">Status: </span>
            {officeStatusLabels[kase.status]}
          </span>
          <span className={cn("of-badge", `of-badge-${kase.priority}`)}>
            {officePriorityLabels[kase.priority]} priority
          </span>
          <span className="of-subtle">
            Opened {formatDateTime(kase.created_at)} · Updated {formatDateTime(kase.updated_at)}
          </span>
        </div>
        <div>
          <h2 className="of-case-customer" id="ws-customer-heading">
            {kase.customer_name}
          </h2>
          <p className="of-muted" style={{ margin: 0, fontSize: 13 }}>
            {incidentTypeLabels[kase.incident_type]} · {me.office.provider_name} · {me.office.branch_name}
          </p>
        </div>
        <dl className="of-facts">
          <div>
            <dt>Phone</dt>
            <dd className="of-mono">{kase.customer_phone}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{kase.customer_email ?? "Not provided"}</dd>
          </div>
          <div>
            <dt>Assignee</dt>
            <dd>{kase.assignee_name ?? "Unassigned"}</dd>
          </div>
          <div>
            <dt>Customer record</dt>
            <dd>{officeConfirmationLabels[kase.customer_confirmation_state]}</dd>
          </div>
        </dl>
        <div>
          <h3 className="of-section-title" style={{ marginBottom: 4 }}>
            Report summary
          </h3>
          <p className="of-case-prose">{kase.summary}</p>
        </div>
        {kase.evidence_summary && (
          <p className="of-subtle" style={{ margin: 0 }}>
            Evidence noted by intake: {kase.evidence_summary}
          </p>
        )}
        {kase.verification_decision !== "none" && (
          <div className={cn("of-alert", decisionTone)}>
            <ShieldCheck aria-hidden size={16} strokeWidth={1.75} />
            <span>
              <strong>{officeDecisionLabels[kase.verification_decision]}</strong>
              {kase.verified_by_name ? ` · recorded by ${kase.verified_by_name}` : ""}
              {kase.verified_at ? ` · ${formatDateTime(kase.verified_at)}` : ""}
            </span>
          </div>
        )}
      </section>

      <div className="of-case-grid">
        {/* Left: customer communication + notes */}
        <div className="of-stack">
          <section className="of-card" aria-labelledby="ws-comms-heading">
            <div className="of-card-head">
              <div>
                <h3 className="of-section-title" id="ws-comms-heading">
                  Customer communication
                </h3>
                <p className="of-subtle" style={{ margin: "2px 0 0" }}>
                  Messages sent or received through official channels
                </p>
              </div>
              <span className="of-badge">{detail.messages.length} logged</span>
            </div>
            <div className="of-card-body">
              <div className="of-alert">
                <Info aria-hidden size={16} strokeWidth={1.75} />
                <span>
                  This portal does not send email or SMS. Write or paste the message you sent or received through
                  your official channel, then log it here. Never include PINs, OTPs, passwords or BVN.
                </span>
              </div>

              {detail.messages.length === 0 ? (
                <p className="of-muted" style={{ margin: 0, fontSize: 13 }}>
                  No messages logged for this case yet.
                </p>
              ) : (
                <div className="of-message-list">
                  {detail.messages.map((m) => (
                    <article key={m.id} className={cn("of-message", m.direction === "inbound" && "of-message-inbound")}>
                      <div className="of-message-head">
                        <span
                          className={cn(
                            "of-badge",
                            m.direction === "inbound" ? "of-badge-inbound" : "of-badge-outbound",
                          )}
                        >
                          {officeDirectionLabels[m.direction]}
                        </span>
                        <span className="of-subtle">
                          {officeChannelLabels[m.channel]} · {formatDateTime(m.created_at)}
                        </span>
                      </div>
                      {m.subject && <p className="of-message-subject">{m.subject}</p>}
                      <p className="of-message-body">{m.body}</p>
                      <p className="of-message-meta">Logged by {m.author_name}</p>
                    </article>
                  ))}
                </div>
              )}

              <form onSubmit={submitMessage} className="of-subpanel" noValidate aria-labelledby="ws-message-heading">
                <div>
                  <h4 className="of-section-title" id="ws-message-heading" tabIndex={-1}>
                    Log a message
                  </h4>
                  <p className="of-subtle" style={{ margin: "2px 0 0" }}>
                    Use a template or write your own message.
                  </p>
                </div>
                <div className="of-template-row" role="group" aria-label="Message templates">
                  {OFFICE_MESSAGE_TEMPLATES.map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      className="of-btn of-btn-secondary of-btn-sm"
                      onClick={() => applyTemplate(t.key)}
                      disabled={busy !== null}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10 }}>
                  <div className="of-field">
                    <label className="of-label" htmlFor="msg-direction">
                      Direction
                    </label>
                    <select
                      id="msg-direction"
                      className="of-input"
                      value={msgDirection}
                      onChange={(e) => setMsgDirection(e.target.value as OfficeMessageDirection)}
                      disabled={busy !== null}
                    >
                      {OFFICE_MESSAGE_DIRECTIONS.map((d) => (
                        <option key={d} value={d}>
                          {officeDirectionLabels[d]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="of-field">
                    <label className="of-label" htmlFor="msg-channel">
                      Channel
                    </label>
                    <select
                      id="msg-channel"
                      className="of-input"
                      value={msgChannel}
                      onChange={(e) => setMsgChannel(e.target.value as OfficeMessageChannel)}
                      disabled={busy !== null}
                    >
                      {OFFICE_MESSAGE_CHANNELS.map((c) => (
                        <option key={c} value={c}>
                          {officeChannelLabels[c]}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="of-field">
                  <label className="of-label" htmlFor="msg-subject">
                    Subject (optional)
                  </label>
                  <input
                    id="msg-subject"
                    className="of-input"
                    value={msgSubject}
                    onChange={(e) => setMsgSubject(e.target.value)}
                    disabled={busy !== null}
                    maxLength={200}
                    placeholder="Used for email messages"
                    {...errorProps("msg-subject")}
                  />
                  {fieldErrorText("msg-subject")}
                </div>
                <div className="of-field">
                  <label className="of-label" htmlFor="msg-body">
                    Message <span className="of-req">(required)</span>
                  </label>
                  <textarea
                    id="msg-body"
                    className="of-input of-textarea"
                    value={msgBody}
                    onChange={(e) => setMsgBody(e.target.value)}
                    disabled={busy !== null}
                    maxLength={4000}
                    required
                    placeholder="Write the message exactly as sent or received."
                    {...errorProps("msg-body")}
                  />
                  {fieldErrorText("msg-body")}
                </div>
                {msgDirection === "outbound" && (
                  <label className={cn("of-check", msgAwaitReply && "of-check-on", busy !== null && "of-check-disabled")}>
                    <input
                      type="checkbox"
                      checked={msgAwaitReply}
                      onChange={(e) => setMsgAwaitReply(e.target.checked)}
                      disabled={busy !== null}
                    />
                    <span>
                      Mark case as waiting on customer reply
                      <span className="of-subtle" style={{ display: "block" }}>
                        An inbound reply will move the case back to Open.
                      </span>
                    </span>
                  </label>
                )}
                {scopeFeedback("message")}
                <div>
                  <button
                    type="submit"
                    className="of-btn of-btn-primary"
                    disabled={busy !== null || msgBody.trim().length === 0}
                  >
                    <MessageSquarePlus aria-hidden size={16} strokeWidth={1.75} />
                    {busy === "message" ? "Logging…" : "Log message"}
                  </button>
                </div>
              </form>
            </div>
          </section>

          <section className="of-card" aria-labelledby="ws-notes-heading">
            <div className="of-card-head">
              <div>
                <h3 className="of-section-title" id="ws-notes-heading" tabIndex={-1}>
                  Internal notes
                </h3>
                <p className="of-subtle" style={{ margin: "2px 0 0" }}>
                  Only office staff can see these notes
                </p>
              </div>
              <span className="of-badge">{detail.notes.length} notes</span>
            </div>
            <div className="of-card-body">
              {detail.notes.length === 0 ? (
                <p className="of-muted" style={{ margin: 0, fontSize: 13 }}>
                  No internal notes yet.
                </p>
              ) : (
                <div className="of-stack" style={{ gap: 10 }}>
                  {detail.notes.map((n) => (
                    <div key={n.id} className="of-note">
                      <p className="of-note-body">{n.body}</p>
                      <p className="of-message-meta">
                        {n.author_name} · {formatDateTime(n.created_at)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
              <form onSubmit={submitNote} className="of-subpanel" noValidate aria-label="Add an internal note">
                <label className="of-label" htmlFor="note-body">
                  Add a note <span className="of-req">(required)</span>
                </label>
                <textarea
                  id="note-body"
                  className="of-input of-textarea"
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                  disabled={busy !== null}
                  maxLength={4000}
                  required
                  placeholder="Add context for your office. Do not include PINs, OTPs, passwords, BVN or raw NIN."
                  {...errorProps("note-body")}
                />
                {fieldErrorText("note-body")}
                {scopeFeedback("note")}
                <div>
                  <button
                    type="submit"
                    className="of-btn of-btn-secondary"
                    disabled={busy !== null || noteBody.trim().length === 0}
                  >
                    {busy === "note" ? "Saving…" : "Add note"}
                  </button>
                </div>
              </form>
            </div>
          </section>
        </div>

        {/* Right: status, assignment, verification */}
        <div className="of-stack">
          <section className="of-card" aria-labelledby="ws-status-heading">
            <div className="of-card-head">
              <h3 className="of-section-title" id="ws-status-heading" tabIndex={-1}>
                Case status
              </h3>
              <span className={cn("of-badge", `of-badge-${kase.status}`)}>
                <span className="of-sr-only">Current status: </span>
                {officeStatusLabels[kase.status]}
              </span>
            </div>
            <div className="of-card-body">
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }} role="group" aria-label="Status actions">
                {transitions.map((to) => {
                  const primary = to === "open" || to === "waiting_customer";
                  return (
                    <button
                      key={to}
                      type="button"
                      className={cn("of-btn of-btn-sm", primary ? "of-btn-primary" : "of-btn-secondary")}
                      disabled={busy !== null}
                      onClick={() =>
                        run(
                          `status:${to}`,
                          () => onUpdate({ status: to as UpdateOfficeCaseRequest["status"] }),
                          `Status changed to ${officeStatusLabels[to]}.`,
                        )
                      }
                    >
                      {busy === `status:${to}` ? "Saving…" : statusActionLabel(kase.status, to)}
                    </button>
                  );
                })}
                {transitions.length === 0 && (
                  <p className="of-subtle" style={{ margin: 0 }}>
                    No status actions for your role.
                  </p>
                )}
              </div>
              {supervisorOnlyHidden && (
                <p className="of-subtle" style={{ margin: 0 }}>
                  Closing a case or reopening a resolved or closed case needs a supervisor or office admin.
                </p>
              )}
              <div className="of-field">
                <label className="of-label" htmlFor="case-priority">
                  Priority
                </label>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  <select
                    id="case-priority"
                    style={{ flex: "1 1 160px", width: "auto" }}
                    className="of-input"
                    value={priorityDraft}
                    onChange={(e) => setPriorityDraft(e.target.value as OfficeCasePriority)}
                    disabled={busy !== null}
                  >
                    {OFFICE_CASE_PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {officePriorityLabels[p]}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className="of-btn of-btn-secondary"
                    disabled={busy !== null || priorityDraft === kase.priority}
                    onClick={() =>
                      run("priority", () => onUpdate({ priority: priorityDraft }), "Priority updated.")
                    }
                  >
                    {busy === "priority" ? (
                      "Saving…"
                    ) : (
                      <>
                        Update<span className="of-sr-only"> priority</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
              {scopeFeedback("status", "priority")}
            </div>
          </section>

          <section className="of-card" aria-labelledby="ws-assign-heading">
            <div className="of-card-head">
              <h3 className="of-section-title" id="ws-assign-heading" tabIndex={-1}>
                Assignment
              </h3>
              <span className="of-subtle">{officeRoleLabels[me.staff.role]}</span>
            </div>
            <div className="of-card-body">
              <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14 }}>
                <UserRound aria-hidden size={16} strokeWidth={1.75} style={{ color: "var(--of-muted)" }} />
                <span>
                  Current assignee: <strong>{kase.assignee_name ?? "Unassigned"}</strong>
                </span>
              </div>
              {canEditAssign ? (
                <>
                  <div className="of-field">
                    <label className="of-label" htmlFor="case-assignee">
                      Assign to
                    </label>
                    <select
                      id="case-assignee"
                      className="of-input"
                      value={assigneeDraft}
                      onChange={(e) => setAssigneeDraft(e.target.value)}
                      disabled={busy !== null}
                    >
                      {showUnassignedOption && <option value="">Unassigned</option>}
                      {kase.assignee_id && !assignOptions.some((s) => s.id === kase.assignee_id) && (
                        <option value={kase.assignee_id}>{kase.assignee_name ?? "Former staff"} (inactive)</option>
                      )}
                      {assignOptions.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.full_name} ({officeRoleLabels[s.role]})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <button
                      type="button"
                      className="of-btn of-btn-primary"
                      disabled={busy !== null || (assigneeDraft || null) === (kase.assignee_id ?? null)}
                      onClick={() =>
                        run(
                          "assign",
                          () =>
                            onAssign({
                              assignee_id: assigneeDraft === "" ? null : assigneeDraft,
                            }),
                          assigneeDraft === "" ? "Case unassigned." : "Case assignment updated.",
                        )
                      }
                    >
                      {busy === "assign"
                        ? "Saving…"
                        : kase.assignee_id === null && assigneeDraft === me.staff.id
                          ? "Claim case"
                          : "Update assignment"}
                    </button>
                  </div>
                </>
              ) : (
                <p className="of-subtle" style={{ margin: 0 }}>
                  Only a supervisor or office admin can change another staff member&apos;s assignment.
                </p>
              )}
              <p className="of-subtle" style={{ margin: 0 }}>
                Agents can claim unassigned cases or release their own. Supervisors and office admins can assign to
                any active staff member in this office.
              </p>
              {scopeFeedback("assign")}
            </div>
          </section>

          <section className="of-card" aria-labelledby="ws-verify-heading">
            <div className="of-card-head">
              <h3 className="of-section-title" id="ws-verify-heading" tabIndex={-1}>
                Provider verification
              </h3>
              <span className={cn("of-badge", conclusiveRecorded ? "of-badge-resolved" : "of-badge-normal")}>
                <span className="of-sr-only">Verification: </span>
                {kase.verification_decision === "none"
                  ? "Not recorded"
                  : officeDecisionLabels[kase.verification_decision]}
              </span>
            </div>
            <div className="of-card-body">
              {kase.verification_decision !== "none" && (
                <div className={cn("of-alert", decisionTone)}>
                  <ShieldCheck aria-hidden size={16} strokeWidth={1.75} />
                  <span>
                    <strong>{officeDecisionLabels[kase.verification_decision]}</strong>
                    {kase.verified_by_name ? ` · recorded by ${kase.verified_by_name}` : ""}
                    {kase.verified_at ? ` · ${formatDateTime(kase.verified_at)}` : ""}
                    <span style={{ display: "block", marginTop: 2 }}>
                      Customer record: {officeConfirmationLabels[kase.customer_confirmation_state]}
                    </span>
                  </span>
                </div>
              )}

              {kase.status === "closed" ? (
                <p className="of-subtle" style={{ margin: 0 }}>
                  This case is closed. Reopen it before recording a verification.
                </p>
              ) : !canEditVerification ? (
                <p className="of-subtle" style={{ margin: 0 }}>
                  A conclusive verification decision is already recorded. Only a supervisor or office admin can
                  change it.
                </p>
              ) : null}

              <form
                onSubmit={submitVerification}
                noValidate
                aria-labelledby="ws-verify-heading"
                style={{ display: "flex", flexDirection: "column", gap: 10 }}
              >
                <p className="of-subtle" id="verification-help" style={{ margin: 0 }}>
                  Tick each step you completed in the official systems. NIN and biometric checks are required before
                  a conclusive decision. Do not type raw NIN, biometrics, PINs, OTPs or passwords here.
                </p>
                {[
                  {
                    id: "chk-nin",
                    label: "NIN checked in the official verification system",
                    required: true,
                    checked: checkedNin,
                    set: setCheckedNin,
                  },
                  {
                    id: "chk-bio",
                    label: "Biometric or live photo check passed",
                    required: true,
                    checked: checkedBiometrics,
                    set: setCheckedBiometrics,
                  },
                  {
                    id: "chk-form",
                    label: "SIM replacement request or form reviewed",
                    required: false,
                    checked: checkedForm,
                    set: setCheckedForm,
                  },
                  {
                    id: "chk-proxy",
                    label: "Proxy authorisation checked (only if a proxy applied)",
                    required: false,
                    checked: checkedProxy,
                    set: setCheckedProxy,
                  },
                ].map((item) => (
                  <Fragment key={item.id}>
                    <label
                      htmlFor={item.id}
                      className={cn(
                        "of-check",
                        item.checked && "of-check-on",
                        (!canEditVerification || busy !== null) && "of-check-disabled",
                      )}
                    >
                      <input
                        id={item.id}
                        type="checkbox"
                        checked={item.checked}
                        onChange={(e) => item.set(e.target.checked)}
                        disabled={!canEditVerification || busy !== null}
                        {...errorProps(item.id)}
                      />
                      <span>
                        {item.label}
                        {item.required && <span className="of-req"> (required for a conclusive decision)</span>}
                      </span>
                    </label>
                    {fieldErrorText(item.id)}
                  </Fragment>
                ))}

                <div className="of-field">
                  <label className="of-label" htmlFor="verification-decision">
                    Verification outcome <span className="of-req">(required)</span>
                  </label>
                  <select
                    id="verification-decision"
                    className="of-input"
                    value={decision}
                    onChange={(e) => setDecision(e.target.value as OfficeVerificationChoice | "")}
                    disabled={!canEditVerification || busy !== null}
                    required
                    {...errorProps(
                      "verification-decision",
                      chosenDecisionConclusive && !coreChecksDone && "verification-decision-hint",
                    )}
                  >
                    <option value="">Choose outcome…</option>
                    {OFFICE_VERIFICATION_CHOICES.map((c) => (
                      <option key={c} value={c}>
                        {officeDecisionLabels[c]}
                      </option>
                    ))}
                  </select>
                  {chosenDecisionConclusive && !coreChecksDone && (
                    <p
                      id="verification-decision-hint"
                      className="of-subtle"
                      style={{ margin: 0, color: "var(--of-warning)" }}
                    >
                      Tick the NIN and biometric checks to enable this decision.
                    </p>
                  )}
                  {fieldErrorText("verification-decision")}
                </div>

                <div className="of-field">
                  <label className="of-label" htmlFor="verification-note">
                    Verification note (optional)
                  </label>
                  <textarea
                    id="verification-note"
                    className="of-input of-textarea"
                    value={verificationNote}
                    onChange={(e) => setVerificationNote(e.target.value)}
                    disabled={!canEditVerification || busy !== null}
                    maxLength={2000}
                    placeholder="Add a short note about the verification outcome. No raw NIN, biometrics or codes."
                    {...errorProps("verification-note")}
                  />
                  {fieldErrorText("verification-note")}
                </div>

                {scopeFeedback("verify")}
                <div>
                  <button
                    type="submit"
                    className="of-btn of-btn-primary"
                    disabled={!verificationReady || busy !== null}
                  >
                    <ShieldCheck aria-hidden size={16} strokeWidth={1.75} />
                    {busy === "verify" ? "Recording…" : "Record verification"}
                  </button>
                </div>
              </form>
            </div>
          </section>
        </div>
      </div>

      {/* Audit trail */}
      <section className="of-card" aria-labelledby="ws-audit-heading">
        <div className="of-card-head">
          <div>
            <h3 className="of-section-title" id="ws-audit-heading">
              Audit trail
            </h3>
            <p className="of-subtle" style={{ margin: "2px 0 0" }}>
              Append-only record of actions on this case · {detail.events.length} event
              {detail.events.length === 1 ? "" : "s"}
            </p>
          </div>
        </div>
        <div className="of-card-body">
          {detail.events.length === 0 ? (
            <p className="of-muted" style={{ margin: 0, fontSize: 13 }}>
              No activity recorded yet.
            </p>
          ) : (
            <ol className="of-audit">
              {detail.events.map((ev) => (
                <li key={ev.id}>
                  <span className="of-audit-dot" aria-hidden />
                  <div>
                    <p className="of-audit-summary">{ev.summary}</p>
                    <p className="of-audit-meta">
                      {formatDateTime(ev.created_at)} · {ev.actor_name}
                      {ev.actor_role ? ` (${roleLabel(ev.actor_role)})` : ""} · {ev.action}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </div>
      </section>
    </div>
  );
}
