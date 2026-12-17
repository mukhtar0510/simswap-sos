"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  ExternalLink,
  Inbox,
  Info,
  Loader2,
  LogOut,
  PlusCircle,
  RotateCcw,
  Search,
  ShieldCheck,
} from "lucide-react";
import { INCIDENT_TYPES, type IncidentType } from "@/types/domain";
import {
  OFFICE_CASE_PRIORITIES,
  OFFICE_CASE_STATUSES,
  type AssignOfficeCaseRequest,
  type CreateOfficeCaseRequest,
  type CreateOfficeMessageRequest,
  type CreateOfficeNoteRequest,
  type OfficeCase,
  type OfficeCaseDetail,
  type OfficeCasePriority,
  type OfficeCaseStatus,
  type OfficeMe,
  type OfficeStaffMember,
  type RecordOfficeVerificationRequest,
  type UpdateOfficeCaseRequest,
} from "@/types/office";
import { findOfficeById } from "@/lib/office/catalog";
import {
  addOfficeMessage,
  addOfficeNote,
  assignOfficeCase,
  createOfficeCase,
  getOfficeCase,
  getOfficeMe,
  listOfficeCases,
  listOfficeStaff,
  recordOfficeVerification,
  isOfficeDemo,
  isOfficeDemoTab,
  resetOfficeDemo,
  signOutOffice,
  updateOfficeCase,
} from "@/lib/office/client";
import { OfficeApiError } from "@/lib/office/errors";
import { officePriorityLabels, officeRoleLabels, officeStatusLabels } from "@/lib/office/rules";
import { incidentTypeLabels } from "@/lib/labels";
import { SENSITIVE_BLOCK_MESSAGE, detectSensitive } from "@/lib/validation/sensitive";
import { cn, formatDateTime } from "@/lib/utils";
import { OfficeCaseWorkspace } from "./OfficeCaseWorkspace";

type View = "queue" | "new" | "guide";
type LoadState = "loading" | "ready" | "error";
type AssigneeFilter = "all" | "me" | "unassigned" | string;

const SOURCES = [
  {
    label: "NCC — Business Rules & Operational Processes for the Implementation of the SIM Replacement Guidelines 2022",
    href: "https://www.ncc.gov.ng/sites/default/files/2024-10/Legal-Guidelines-Business_Rules_SIM_Replacement_202204.pdf",
  },
  {
    label: "NCC — Press release: SIM Replacement Policy for the Nigerian Telecommunications Industry",
    href: "https://www.ncc.gov.ng/media-centre/press-releases/press-release-sim-replacement-policy-nigerian-telecommunications",
  },
  {
    label: "MTN Nigeria — SIM Swap (in-store process and Welcome Back form)",
    href: "https://www.mtn.ng/sim/sim-swap",
  },
  {
    label: "NetSingularity — Customer Care & Franchise Enablement Portal case study",
    href: "https://netsingularity.tech/resources/case-studies/customer-care-franchise-enablement-portal",
  },
  {
    label: "TNM — Agent App (customer registration, SIM swap and agent operations)",
    href: "https://tnm.co.mw/personal/downloads/apps/agent-app/",
  },
  {
    label: "Katonic — SIM swap check agent for telcos",
    href: "https://www.katonic.ai/use-cases/telecom-sim-swap-check-agent",
  },
];

function mergeCase(cases: OfficeCase[], updated: OfficeCase): OfficeCase[] {
  const exists = cases.some((c) => c.id === updated.id);
  const next = exists ? cases.map((c) => (c.id === updated.id ? updated : c)) : [updated, ...cases];
  return [...next].sort((a, b) => b.updated_at.localeCompare(a.updated_at));
}

/**
 * The case desk. `demoDesk` is the /office/demo/desk copy, which always runs on fictional
 * browser-only data and is reachable without a staff session.
 */
export function OfficePortal({ demoDesk = false }: { demoDesk?: boolean }) {
  const router = useRouter();
  const [demo, setDemo] = useState(false);
  const exitPath = demoDesk ? "/office/demo" : "/office/login";
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const [fatalError, setFatalError] = useState<string | null>(null);
  const [me, setMe] = useState<OfficeMe | null>(null);
  const [cases, setCases] = useState<OfficeCase[]>([]);
  const [staff, setStaff] = useState<OfficeStaffMember[]>([]);
  const [view, setView] = useState<View>("queue");
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [detail, setDetail] = useState<OfficeCaseDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | OfficeCaseStatus>("all");
  const [assigneeFilter, setAssigneeFilter] = useState<AssigneeFilter>("all");
  const [signingOut, setSigningOut] = useState(false);
  const [resetNotice, setResetNotice] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const detailRequest = useRef(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  /**
   * Where keyboard focus should go after the next render: the page heading after a view change, or the
   * case link in the queue when the user goes back from a case. Without this, focus is lost when the
   * button the user pressed is removed from the page.
   */
  const pendingFocus = useRef<{ type: "heading" } | { type: "case"; id: string } | null>(null);

  useEffect(() => {
    const target = pendingFocus.current;
    if (!target) return;
    if (target.type === "heading") {
      // Wait for a case to finish loading so the heading names the case.
      if (detailLoading) return;
      pendingFocus.current = null;
      // Start the new view at the top, then focus its heading so screen readers announce it.
      window.scrollTo(0, 0);
      headingRef.current?.focus();
      return;
    }
    pendingFocus.current = null;
    const link = document.getElementById(`case-link-${target.id}`);
    if (link) link.focus();
    else headingRef.current?.focus();
  });

  useEffect(() => {
    let active = true;
    async function boot() {
      // Keep the demo desk and the real desk apart: each route only shows its own data.
      if (demoDesk && !isOfficeDemo()) {
        router.replace("/office/demo");
        return;
      }
      if (!demoDesk && isOfficeDemoTab()) {
        router.replace("/office/demo/desk");
        return;
      }
      try {
        const meData = await getOfficeMe();
        if (!active) return;
        if (!meData) {
          router.replace(exitPath);
          return;
        }
        setDemo(isOfficeDemo());
        const [casesData, staffData] = await Promise.all([listOfficeCases(), listOfficeStaff()]);
        if (!active) return;
        setMe(meData);
        setCases(casesData);
        setStaff(staffData);
        setLoadState("ready");
      } catch (err) {
        if (!active) return;
        if (err instanceof OfficeApiError && err.status === 401) {
          router.replace(exitPath);
          return;
        }
        setFatalError(
          err instanceof OfficeApiError
            ? err.message
            : "Could not load the office desk. Check your connection and try again.",
        );
        setLoadState("error");
      }
    }
    void boot();
    return () => {
      active = false;
    };
  }, [router, demoDesk, exitPath]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cases.filter((c) => {
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      if (assigneeFilter === "me" && c.assignee_id !== me?.staff.id) return false;
      if (assigneeFilter === "unassigned" && c.assignee_id !== null) return false;
      if (
        assigneeFilter !== "all" &&
        assigneeFilter !== "me" &&
        assigneeFilter !== "unassigned" &&
        c.assignee_id !== assigneeFilter
      ) {
        return false;
      }
      if (!q) return true;
      return [c.case_ref, c.customer_name, c.customer_phone, c.summary].join(" ").toLowerCase().includes(q);
    });
  }, [cases, query, statusFilter, assigneeFilter, me]);

  function applyDetail(d: OfficeCaseDetail) {
    setDetail(d);
    setCases((prev) => mergeCase(prev, d.case));
  }

  async function openCase(id: string) {
    const reqId = ++detailRequest.current;
    pendingFocus.current = { type: "heading" };
    setView("queue");
    setSelectedCaseId(id);
    setDetail(null);
    setDetailError(null);
    setDetailLoading(true);
    try {
      const d = await getOfficeCase(id);
      if (reqId !== detailRequest.current) return;
      setDetail(d);
    } catch (err) {
      if (reqId !== detailRequest.current) return;
      setDetailError(err instanceof OfficeApiError ? err.message : "Could not load this case. Try again.");
    } finally {
      if (reqId === detailRequest.current) setDetailLoading(false);
    }
  }

  function closeCase() {
    detailRequest.current += 1;
    setSelectedCaseId(null);
    setDetail(null);
    setDetailError(null);
    setDetailLoading(false);
  }

  /** Leaves the open case and puts focus back on that case in the queue. */
  function backToQueue() {
    if (selectedCaseId) pendingFocus.current = { type: "case", id: selectedCaseId };
    closeCase();
  }

  function goTo(next: View) {
    pendingFocus.current = { type: "heading" };
    closeCase();
    setView(next);
  }

  async function handleUpdate(body: UpdateOfficeCaseRequest) {
    if (!detail) return;
    applyDetail(await updateOfficeCase(detail.case.id, body));
  }

  async function handleAssign(body: AssignOfficeCaseRequest) {
    if (!detail) return;
    applyDetail(await assignOfficeCase(detail.case.id, body));
  }

  async function handleMessage(body: CreateOfficeMessageRequest) {
    if (!detail) return;
    applyDetail(await addOfficeMessage(detail.case.id, body));
  }

  async function handleNote(body: CreateOfficeNoteRequest) {
    if (!detail) return;
    applyDetail(await addOfficeNote(detail.case.id, body));
  }

  async function handleVerify(body: RecordOfficeVerificationRequest) {
    if (!detail) return;
    applyDetail(await recordOfficeVerification(detail.case.id, body));
  }

  function handleCreated(d: OfficeCaseDetail) {
    detailRequest.current += 1;
    pendingFocus.current = { type: "heading" };
    setCases((prev) => mergeCase(prev, d.case));
    setView("queue");
    setSelectedCaseId(d.case.id);
    setDetail(d);
    setDetailError(null);
    setDetailLoading(false);
  }

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    await signOutOffice();
    router.replace(exitPath);
  }

  async function handleResetDemo() {
    if (!demo) return;
    resetOfficeDemo();
    try {
      const fresh = await listOfficeCases();
      setCases(fresh);
      setSelectedCaseId(null);
      setDetail(null);
      setResetNotice({ kind: "success", text: "Demo cases were reset to their starting state." });
    } catch {
      setResetNotice({ kind: "error", text: "Could not reset demo cases. Reload the page and try again." });
    }
  }

  if (loadState === "loading") {
    return (
      <main id="main" className="of-loading">
        <div className="of-loading-box" role="status">
          <Loader2 aria-hidden size={16} strokeWidth={1.75} className="of-spin" />
          Loading office desk…
        </div>
      </main>
    );
  }

  if (loadState === "error" || !me) {
    return (
      <main id="main" className="of-loading">
        <div className="of-card" style={{ width: "100%", maxWidth: 480, padding: 22 }}>
          <div className="of-mark" style={{ color: "var(--of-ink)" }}>
            <span className="of-mark-icon" aria-hidden>
              OD
            </span>
            SIM Office Desk
          </div>
          <h1 style={{ margin: "14px 0 6px", fontSize: 20, fontWeight: 600 }}>Could not open the office desk</h1>
          <div className="of-alert of-alert-danger" role="alert" style={{ marginBottom: 14 }}>
            <AlertTriangle aria-hidden size={16} strokeWidth={1.75} />
            <span>{fatalError ?? "The office desk is not available for this account."}</span>
          </div>
          <p className="of-muted" style={{ margin: "0 0 14px", fontSize: 13, lineHeight: 1.55 }}>
            Office staff need an active staff account linked to a network office. If the backend is not configured,
            add the Supabase environment variables and try again.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <button type="button" className="of-btn of-btn-primary" onClick={signOut} disabled={signingOut}>
              {signingOut ? "Signing out…" : "Sign out and try another account"}
            </button>
            <Link href="/" className="of-btn of-btn-secondary">
              Customer site
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const openCount = cases.filter((c) => c.status !== "resolved" && c.status !== "closed").length;
  const stats = {
    open: openCount,
    unassigned: cases.filter((c) => c.assignee_id === null && c.status !== "resolved" && c.status !== "closed").length,
    waiting: cases.filter((c) => c.status === "waiting_customer").length,
    resolved: cases.filter((c) => c.status === "resolved" || c.status === "closed").length,
  };
  const filtersActive = query.trim() !== "" || statusFilter !== "all" || assigneeFilter !== "all";
  const brandColor = findOfficeById(me.office.id)?.provider.brandColor ?? "var(--of-accent)";
  const topTitle = selectedCaseId
    ? detail
      ? `Case ${detail.case.case_ref}`
      : "Case"
    : view === "guide"
      ? "Verification guide"
      : view === "new"
        ? "New case"
        : "Case queue";

  function clearFilters() {
    setQuery("");
    setStatusFilter("all");
    setAssigneeFilter("all");
  }

  const showingQueue = !selectedCaseId && view === "queue";
  // One polite region for loading and result-count updates, so screen reader users hear them without losing focus.
  const liveMessage = detailLoading
    ? "Loading case…"
    : view === "guide" && resetNotice?.kind === "success"
      ? resetNotice.text
      : showingQueue && filtersActive
        ? `${filtered.length} of ${cases.length} cases shown.`
        : "";

  return (
    <div className="of-shell">
      <a href="#main" className="of-skip-link">
        Skip to main content
      </a>
      <div className="of-sr-only" role="status">
        {liveMessage}
      </div>
      <aside className="of-sidebar" aria-label="Office desk navigation and account">
        <div>
          <Link href={demoDesk ? "/office/demo/desk" : "/office/dashboard"} className="of-mark">
            <span className="of-mark-icon" aria-hidden>
              OD
            </span>
            <span>
              SIM Office Desk
              <span className="of-mark-sub">Telecom staff portal</span>
            </span>
          </Link>
          <p className="of-sidebar-kicker">Separate staff portal</p>
        </div>

        <div className="of-office-card">
          <span className="of-logo-tile of-logo-sm" style={{ borderBottom: `3px solid ${brandColor}` }}>
            {/* The provider name is written next to the logo, so the image is decorative here. */}
            <Image
              src={me.office.logo_path}
              alt=""
              width={64}
              height={30}
              unoptimized
              style={{ maxHeight: 27 }}
            />
          </span>
          <div style={{ minWidth: 0 }}>
            <div className="of-sidebar-provider">{me.office.provider_name}</div>
            <div className="of-sidebar-branch">{me.office.branch_name}</div>
            <div className="of-sidebar-city">{me.office.city}</div>
          </div>
        </div>

        <nav className="of-nav" aria-label="Office desk sections">
          <button
            type="button"
            className={cn("of-nav-btn", view === "queue" && "of-active")}
            aria-current={view === "queue" ? "page" : undefined}
            onClick={() => goTo("queue")}
          >
            <Inbox aria-hidden size={16} strokeWidth={1.75} />
            Case queue
            <span className="of-nav-count">
              {openCount}
              <span className="of-sr-only"> open</span>
            </span>
          </button>
          <button
            type="button"
            className={cn("of-nav-btn", view === "new" && "of-active")}
            aria-current={view === "new" ? "page" : undefined}
            onClick={() => goTo("new")}
          >
            <PlusCircle aria-hidden size={16} strokeWidth={1.75} />
            New case
          </button>
          <button
            type="button"
            className={cn("of-nav-btn", view === "guide" && "of-active")}
            aria-current={view === "guide" ? "page" : undefined}
            onClick={() => goTo("guide")}
          >
            <BookOpen aria-hidden size={16} strokeWidth={1.75} />
            Verification guide
          </button>
        </nav>

        <div className="of-sidebar-foot">
          <div style={{ minWidth: 0 }}>
            <div className="of-sidebar-name">{me.staff.full_name}</div>
            <div className="of-sidebar-staff-meta">
              {officeRoleLabels[me.staff.role]} · {me.staff.email}
            </div>
          </div>
          {demo && (
            <span
              className="of-badge"
              style={{
                alignSelf: "flex-start",
                borderColor: "var(--of-navy-border)",
                background: "rgb(255 255 255 / 0.06)",
                color: "var(--of-navy-text)",
              }}
            >
              Demo desk
            </span>
          )}
          <button type="button" className="of-btn of-btn-ghost of-btn-sm" onClick={() => void signOut()} disabled={signingOut}>
            <LogOut aria-hidden size={15} strokeWidth={1.75} />
            {signingOut ? (demo ? "Leaving…" : "Signing out…") : demo ? "Leave demo" : "Sign out"}
          </button>
          <Link href="/" className="of-sidebar-link">
            Customer site
            <ExternalLink aria-hidden size={13} strokeWidth={1.75} />
          </Link>
        </div>
      </aside>

      <div className="of-main">
        <header className="of-topbar" aria-label="Current page">
          <h1 className="of-topbar-title" ref={headingRef} tabIndex={-1}>
            {topTitle}
          </h1>
          <div className="of-topbar-meta">
            {demo && <span className="of-badge of-badge-waiting_customer">Demo data</span>}
            <span className="of-kicker">
              {me.office.provider_id} · {me.office.branch_name}
            </span>
          </div>
        </header>

        <main id="main" className="of-content" tabIndex={-1}>
          {selectedCaseId ? (
            detailLoading ? (
              // Announced through the shell's status region.
              <div className="of-loading" style={{ minHeight: 320 }}>
                <div className="of-loading-box">
                  <Loader2 aria-hidden size={16} strokeWidth={1.75} className="of-spin" />
                  Loading case…
                </div>
              </div>
            ) : detailError ? (
              <div className="of-card" style={{ padding: 20 }}>
                <div className="of-alert of-alert-danger" role="alert">
                  <AlertTriangle aria-hidden size={16} strokeWidth={1.75} />
                  <span>{detailError}</span>
                </div>
                <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button type="button" className="of-btn of-btn-secondary" onClick={backToQueue}>
                    Back to case queue
                  </button>
                  <button type="button" className="of-btn of-btn-primary" onClick={() => void openCase(selectedCaseId)}>
                    Try again
                  </button>
                </div>
              </div>
            ) : detail ? (
              <OfficeCaseWorkspace
                key={detail.case.id}
                me={me}
                detail={detail}
                staff={staff}
                onBack={backToQueue}
                onUpdate={handleUpdate}
                onAssign={handleAssign}
                onMessage={handleMessage}
                onNote={handleNote}
                onVerify={handleVerify}
              />
            ) : null
          ) : view === "new" ? (
            <NewCaseForm onCreated={handleCreated} onCancel={() => goTo("queue")} />
          ) : view === "guide" ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div className="of-page-head">
                <div>
                  <h2 className="of-page-title">Verification guide</h2>
                  <p className="of-page-sub">
                    How staff record verification, communication and decisions in this office portal.
                  </p>
                </div>
              </div>

              {resetNotice?.kind === "success" && (
                // Announced through the shell's status region.
                <div className="of-alert of-alert-info">
                  <Info aria-hidden size={16} strokeWidth={1.75} />
                  <span>{resetNotice.text}</span>
                </div>
              )}
              {resetNotice?.kind === "error" && (
                <div className="of-alert of-alert-danger" role="alert">
                  <AlertTriangle aria-hidden size={16} strokeWidth={1.75} />
                  <span>{resetNotice.text}</span>
                </div>
              )}

              <div className="of-card">
                <div className="of-card-head">
                  <h3 className="of-section-title">Verify before you confirm or deny</h3>
                </div>
                <div className="of-card-body">
                  <p className="of-muted" style={{ margin: 0, fontSize: 14, lineHeight: 1.6 }}>
                    Nigerian SIM replacement rules require identity checks before a replacement. Record the checks you
                    completed in the official systems and keep a short note of the outcome.
                  </p>
                  <ol style={{ margin: 0, paddingLeft: 20, display: "flex", flexDirection: "column", gap: 6 }}>
                    <li>Check the customer&apos;s NIN in the official verification system (NIMC check).</li>
                    <li>Run the biometric or live photo check and compare it with the SIM registration record.</li>
                    <li>
                      Review the SIM replacement request or form. For a proxy replacement, check the proxy
                      authorisation, owner NIN and the other required details.
                    </li>
                    <li>
                      Record the outcome with the checklist. Never type raw NIN, biometrics, passwords, PINs or OTPs
                      into this portal.
                    </li>
                  </ol>
                </div>
              </div>

              <div className="of-card">
                <div className="of-card-head">
                  <h3 className="of-section-title">Features in this portal</h3>
                </div>
                <div className="of-card-body">
                  <ul style={{ margin: 0, paddingLeft: 20, display: "flex", flexDirection: "column", gap: 6 }}>
                    <li>Office-scoped case queue with search and filters.</li>
                    <li>
                      Case assignment: agents can claim unassigned cases; supervisors and office admins can assign
                      any active staff member in the office.
                    </li>
                    <li>Customer communication log for messages sent or received through official channels.</li>
                    <li>Internal office notes and a provider verification checklist.</li>
                    <li>Conclusive verification decisions resolve the case and update the customer record label.</li>
                    <li>Audit trail: append-only history of every status, priority, assignment, message, note and verification action.</li>
                    <li>Role rules: closing a case, reopening a resolved or closed case, or changing a recorded conclusive verification needs a supervisor or office admin.</li>
                  </ul>
                </div>
              </div>

              <div className="of-alert of-alert-warning">
                <ShieldCheck aria-hidden size={16} strokeWidth={1.75} />
                <span>
                  <strong>Safety rules:</strong> never ask for or record passwords, PINs, OTPs, BVN, full card numbers
                  or raw NIN/biometrics in this portal. This portal does not send email or SMS, does not replace the
                  official network systems, and only shows records for your office.
                </span>
              </div>

              <div className="of-card">
                <div className="of-card-head">
                  <h3 className="of-section-title">Research sources</h3>
                </div>
                <div className="of-card-body">
                  <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: 8 }}>
                    {SOURCES.map((s) => (
                      <li key={s.href} style={{ fontSize: 13, lineHeight: 1.5 }}>
                        <a href={s.href} target="_blank" rel="noopener noreferrer" className="of-link">
                          {s.label}
                          <span className="of-sr-only"> (opens in a new tab)</span>
                          <ExternalLink
                            aria-hidden
                            size={12}
                            strokeWidth={1.75}
                            style={{ display: "inline", marginLeft: 4, verticalAlign: "-1px" }}
                          />
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {demo && (
                <div className="of-card">
                  <div className="of-card-body" style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
                    <div>
                      <h3 className="of-section-title">Demo data</h3>
                      <p className="of-subtle" style={{ margin: "3px 0 0" }}>
                        Cases, names, phone numbers and notes are fictional and stay in this browser.
                      </p>
                    </div>
                    <button type="button" className="of-btn of-btn-secondary" onClick={() => void handleResetDemo()}>
                      <RotateCcw aria-hidden size={15} strokeWidth={1.75} />
                      Reset demo cases
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div className="of-page-head">
                <div>
                  <h2 className="of-page-title">Case queue</h2>
                  <p className="of-page-sub">
                    Cases for {me.office.provider_name}, {me.office.branch_name}. Only staff in this office can see
                    these records.
                  </p>
                </div>
                <button type="button" className="of-btn of-btn-primary" onClick={() => goTo("new")}>
                  <PlusCircle aria-hidden size={16} strokeWidth={1.75} />
                  New case
                </button>
              </div>

              {demo && (
                <div className="of-alert of-alert-warning">
                  <Info aria-hidden size={16} strokeWidth={1.75} />
                  <span>
                    Demo desk: these cases and people are fictional and are stored in this browser only. Nothing you do
                    here reaches a customer or a network.
                  </span>
                </div>
              )}

              <div className="of-stats">
                {[
                  { label: "Open cases", value: stats.open, hint: "New, open or waiting" },
                  { label: "Unassigned", value: stats.unassigned, hint: "Open cases with no assignee" },
                  { label: "Waiting on customer", value: stats.waiting, hint: "More information requested" },
                  { label: "Resolved / closed", value: stats.resolved, hint: "Decision recorded or closed" },
                ].map((s) => (
                  <div key={s.label} className="of-stat">
                    <div className="of-kicker">{s.label}</div>
                    <div className="of-stat-value">{s.value}</div>
                    <div className="of-subtle">{s.hint}</div>
                  </div>
                ))}
              </div>

              <div className="of-toolbar" role="search" aria-label="Filter cases">
                <div className="of-field of-search-field">
                  <label className="of-label" htmlFor="case-search">
                    Search cases
                  </label>
                  <div className="of-search">
                    <Search aria-hidden size={16} strokeWidth={1.75} />
                    <input
                      id="case-search"
                      type="search"
                      className="of-input"
                      placeholder="Search case ref, customer, phone or report"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                    />
                  </div>
                </div>
                <div className="of-field">
                  <span className="of-label" id="status-filter-label">
                    Status
                  </span>
                  <div className="of-chips" role="group" aria-labelledby="status-filter-label">
                    {(["all", ...OFFICE_CASE_STATUSES] as const).map((s) => (
                      <button
                        key={s}
                        type="button"
                        className="of-chip"
                        aria-pressed={statusFilter === s}
                        onClick={() => setStatusFilter(s)}
                      >
                        {s === "all" ? "All cases" : officeStatusLabels[s]}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="of-field" style={{ minWidth: 190, flex: "1 1 190px", maxWidth: 280 }}>
                  <label className="of-label" htmlFor="assignee-filter">
                    Assignee
                  </label>
                  <select
                    id="assignee-filter"
                    className="of-input"
                    value={assigneeFilter}
                    onChange={(e) => setAssigneeFilter(e.target.value)}
                  >
                    <option value="all">Anyone</option>
                    <option value="me">Assigned to me</option>
                    <option value="unassigned">Unassigned</option>
                    {staff.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.full_name}
                      </option>
                    ))}
                  </select>
                </div>
                {filtersActive && (
                  <button
                    type="button"
                    className="of-btn of-btn-ghost"
                    style={{ alignSelf: "flex-end" }}
                    onClick={clearFilters}
                  >
                    Clear filters
                  </button>
                )}
              </div>

              <div className="of-card">
                {filtered.length === 0 ? (
                  <div className="of-empty">
                    {cases.length === 0 ? (
                      <>
                        <p style={{ margin: "0 0 10px" }}>No cases in this office yet.</p>
                        <button type="button" className="of-btn of-btn-primary" onClick={() => goTo("new")}>
                          <PlusCircle aria-hidden size={16} strokeWidth={1.75} />
                          Create the first case
                        </button>
                      </>
                    ) : (
                      <>
                        <p style={{ margin: "0 0 10px" }}>No cases match these filters.</p>
                        <button type="button" className="of-btn of-btn-secondary" onClick={clearFilters}>
                          Clear filters
                        </button>
                      </>
                    )}
                  </div>
                ) : (
                  // Focusable scroll region so keyboard users can scroll the table sideways on narrow screens.
                  <div className="of-table-wrap" role="region" aria-labelledby="case-table-caption" tabIndex={0}>
                    <table className="of-table">
                      <caption id="case-table-caption" className="of-sr-only">
                        Case queue, most recently updated first. {filtered.length} of {cases.length} cases shown.
                      </caption>
                      <thead>
                        <tr>
                          <th scope="col">Case / customer</th>
                          <th scope="col">Type</th>
                          <th scope="col">Status</th>
                          <th scope="col">Priority</th>
                          <th scope="col">Assignee</th>
                          <th scope="col">Updated</th>
                          <th scope="col" style={{ textAlign: "right" }}>
                            Action
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {filtered.map((c) => (
                          <tr key={c.id}>
                            <th scope="row">
                              <button
                                type="button"
                                id={`case-link-${c.id}`}
                                className="of-link-btn of-mono"
                                onClick={() => void openCase(c.id)}
                              >
                                {c.case_ref}
                              </button>
                              <div style={{ marginTop: 3, fontWeight: 500 }}>{c.customer_name}</div>
                              <div className="of-subtle of-mono">{c.customer_phone}</div>
                            </th>
                            <td data-label="Type">{incidentTypeLabels[c.incident_type]}</td>
                            <td data-label="Status">
                              <span className={cn("of-badge", `of-badge-${c.status}`)}>
                                {officeStatusLabels[c.status]}
                              </span>
                            </td>
                            <td data-label="Priority">
                              <span className={cn("of-badge", `of-badge-${c.priority}`)}>
                                {officePriorityLabels[c.priority]}
                              </span>
                            </td>
                            <td data-label="Assignee">{c.assignee_name ?? <span className="of-subtle">Unassigned</span>}</td>
                            <td data-label="Updated">
                              <span className="of-subtle">{formatDateTime(c.updated_at)}</span>
                            </td>
                            <td className="of-table-action">
                              <button
                                type="button"
                                className="of-btn of-btn-secondary of-btn-sm"
                                onClick={() => void openCase(c.id)}
                              >
                                Open
                                <span className="of-sr-only"> case {c.case_ref}</span>
                                <ArrowRight aria-hidden size={14} strokeWidth={1.75} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function NewCaseForm({
  onCreated,
  onCancel,
}: {
  onCreated: (detail: OfficeCaseDetail) => void;
  onCancel: () => void;
}) {
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [incidentType, setIncidentType] = useState<IncidentType>("suspected_sim_swap");
  const [priority, setPriority] = useState<OfficeCasePriority>("normal");
  const [summary, setSummary] = useState("");
  const [evidence, setEvidence] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** A validation error that belongs to one field: shown under it, linked with aria-describedby, and focused. */
  const [fieldError, setFieldError] = useState<{ field: string; text: string } | null>(null);
  const submitRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (fieldError) document.getElementById(fieldError.field)?.focus();
  }, [fieldError]);

  useEffect(() => {
    // After a failed save the submit button was disabled; put focus back on it so the user can retry.
    if (error && (document.activeElement === document.body || !document.activeElement)) submitRef.current?.focus();
  }, [error]);

  function invalidate(field: string, text: string) {
    setFieldError({ field, text });
  }

  function clearFieldError(field: string) {
    setFieldError((prev) => (prev?.field === field ? null : prev));
  }

  function errorProps(id: string, ...describedBy: string[]) {
    const invalid = fieldError?.field === id;
    const ids = [...describedBy, invalid ? `${id}-error` : ""].filter(Boolean).join(" ");
    return { "aria-invalid": invalid || undefined, "aria-describedby": ids || undefined };
  }

  function fieldErrorText(id: string) {
    if (fieldError?.field !== id) return null;
    return (
      <p id={`${id}-error`} className="of-field-error">
        <AlertTriangle aria-hidden size={14} strokeWidth={1.75} />
        <span>{fieldError.text}</span>
      </p>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError(null);
    setFieldError(null);
    const name = customerName.trim();
    const phone = customerPhone.trim();
    const email = customerEmail.trim().toLowerCase();
    const text = summary.trim();
    if (name.length < 2) {
      invalidate("new-name", "Enter the customer name.");
      return;
    }
    if (!/^[+\d][\d\s()-]{6,23}$/.test(phone)) {
      invalidate("new-phone", "Enter a valid phone number.");
      return;
    }
    if (email && (email.length > 200 || !/^\S+@\S+\.\S+$/.test(email))) {
      invalidate("new-email", "Enter a valid email address.");
      return;
    }
    if (text.length < 5) {
      invalidate("new-summary", "Add a short description of the report.");
      return;
    }
    if (detectSensitive([name, text, evidence, email].filter(Boolean).join("\n")).blocking) {
      // Point at the first field that holds the sensitive data; fall back to a form-level error.
      const blocked = (
        [
          ["new-name", name],
          ["new-summary", text],
          ["new-evidence", evidence],
          ["new-email", email],
        ] as const
      ).find(([, value]) => value && detectSensitive(value).blocking);
      if (blocked) invalidate(blocked[0], SENSITIVE_BLOCK_MESSAGE);
      else setError(SENSITIVE_BLOCK_MESSAGE);
      return;
    }
    const body: CreateOfficeCaseRequest = {
      customer_name: name,
      customer_phone: phone,
      customer_email: email ? email : null,
      incident_type: incidentType,
      priority,
      summary: text,
      evidence_summary: evidence.trim() ? evidence.trim() : null,
    };
    setBusy(true);
    try {
      const d = await createOfficeCase(body);
      onCreated(d);
    } catch (err) {
      setError(err instanceof OfficeApiError ? err.message : "Could not create the case. Check your connection and try again.");
      setBusy(false);
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div className="of-page-head">
        <div>
          <h2 className="of-page-title">New case</h2>
          <p className="of-page-sub">
            Create a case for a customer report received by your office. Use fictional details for demos.
          </p>
        </div>
        <button type="button" className="of-btn of-btn-ghost" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
      </div>

      {error && (
        <div className="of-alert of-alert-danger" role="alert">
          <AlertTriangle aria-hidden size={16} strokeWidth={1.75} />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={submit} className="of-card" noValidate aria-labelledby="new-case-heading">
        <div className="of-card-head">
          <h3 className="of-section-title" id="new-case-heading">
            Customer and report details
          </h3>
          <span className="of-badge">Starts as New</span>
        </div>
        <div className="of-card-body">
          <p className="of-subtle" style={{ margin: 0 }}>
            Fields marked (required) must be filled in.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(220px, 100%), 1fr))", gap: 12 }}>
            <div className="of-field">
              <label className="of-label" htmlFor="new-name">
                Customer name <span className="of-req">(required)</span>
              </label>
              <input
                id="new-name"
                className="of-input"
                value={customerName}
                onChange={(e) => {
                  setCustomerName(e.target.value);
                  clearFieldError("new-name");
                }}
                maxLength={120}
                required
                autoComplete="off"
                disabled={busy}
                placeholder="e.g. A. Bello (demo)"
                {...errorProps("new-name")}
              />
              {fieldErrorText("new-name")}
            </div>
            <div className="of-field">
              <label className="of-label" htmlFor="new-phone">
                Phone number <span className="of-req">(required)</span>
              </label>
              <input
                id="new-phone"
                className="of-input"
                value={customerPhone}
                onChange={(e) => {
                  setCustomerPhone(e.target.value);
                  clearFieldError("new-phone");
                }}
                maxLength={24}
                inputMode="tel"
                required
                autoComplete="off"
                disabled={busy}
                placeholder="e.g. 0803 000 0000"
                {...errorProps("new-phone")}
              />
              {fieldErrorText("new-phone")}
            </div>
            <div className="of-field">
              <label className="of-label" htmlFor="new-email">
                Email (optional)
              </label>
              <input
                id="new-email"
                className="of-input"
                type="email"
                value={customerEmail}
                onChange={(e) => {
                  setCustomerEmail(e.target.value);
                  clearFieldError("new-email");
                }}
                maxLength={200}
                autoComplete="off"
                disabled={busy}
                placeholder="customer@example.test"
                {...errorProps("new-email")}
              />
              {fieldErrorText("new-email")}
            </div>
            <div className="of-field">
              <label className="of-label" htmlFor="new-type">
                Report type
              </label>
              <select
                id="new-type"
                className="of-input"
                value={incidentType}
                onChange={(e) => setIncidentType(e.target.value as IncidentType)}
                disabled={busy}
              >
                {INCIDENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {incidentTypeLabels[t]}
                  </option>
                ))}
              </select>
            </div>
            <div className="of-field">
              <label className="of-label" htmlFor="new-priority">
                Priority
              </label>
              <select
                id="new-priority"
                className="of-input"
                value={priority}
                onChange={(e) => setPriority(e.target.value as OfficeCasePriority)}
                disabled={busy}
              >
                {OFFICE_CASE_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {officePriorityLabels[p]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="of-field">
            <label className="of-label" htmlFor="new-summary">
              What the customer reported <span className="of-req">(required)</span>
            </label>
            <textarea
              id="new-summary"
              className="of-input of-textarea"
              value={summary}
              onChange={(e) => {
                setSummary(e.target.value);
                clearFieldError("new-summary");
              }}
              maxLength={4000}
              required
              disabled={busy}
              placeholder="Short, factual description of the report. Do not include passwords, PINs, OTPs, BVN or raw NIN."
              {...errorProps("new-summary", "new-summary-hint")}
            />
            <p id="new-summary-hint" className="of-hint">
              Do not include passwords, PINs, OTPs, BVN or raw NIN.
            </p>
            {fieldErrorText("new-summary")}
          </div>

          <div className="of-field">
            <label className="of-label" htmlFor="new-evidence">
              Evidence summary (optional)
            </label>
            <input
              id="new-evidence"
              className="of-input"
              value={evidence}
              onChange={(e) => {
                setEvidence(e.target.value);
                clearFieldError("new-evidence");
              }}
              maxLength={1000}
              autoComplete="off"
              disabled={busy}
              placeholder="e.g. 2 items: chat screenshot, provider SMS"
              {...errorProps("new-evidence")}
            />
            {fieldErrorText("new-evidence")}
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "space-between", alignItems: "center" }}>
            <p className="of-subtle" style={{ margin: 0, maxWidth: "58ch" }}>
              Cases are visible only to active staff in your office. Every action on the case is recorded in the audit
              trail.
            </p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="button" className="of-btn of-btn-secondary" onClick={onCancel} disabled={busy}>
                Cancel
              </button>
              <button type="submit" className="of-btn of-btn-primary" disabled={busy} ref={submitRef}>
                <PlusCircle aria-hidden size={16} strokeWidth={1.75} />
                {busy ? "Creating…" : "Create case"}
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
