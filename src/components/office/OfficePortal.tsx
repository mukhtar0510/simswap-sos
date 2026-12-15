"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  CheckCircle2,
  CircleAlert,
  ClipboardList,
  ExternalLink,
  Info,
  LogOut,
  MessageSquarePlus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserRound,
  XCircle,
} from "lucide-react";
import { Brand } from "@/components/Brand";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Card, SectionTitle } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/EmptyState";
import { Tabs, tabPanelProps } from "@/components/ui/tabs";
import { getProvider } from "@/lib/office/catalog";
import { clearOfficeSession, getOfficeSession, type OfficeSession } from "@/lib/office/session";
import {
  CHECKLIST_ITEMS,
  OFFICE_STATUSES,
  casesForProvider,
  isCoreVerified,
  loadOfficeCases,
  officeDecisionLabels,
  officePriorityLabels,
  officeStatusLabels,
  resetOfficeCases,
  saveOfficeCases,
  type OfficeCase,
  type OfficeCaseStatus,
  type VerificationChecklist,
} from "@/lib/office/store";
import { confirmationLabels, incidentTypeLabels } from "@/lib/labels";
import { cn, formatDateTime } from "@/lib/utils";

const STATUS_STYLE: Record<OfficeCaseStatus, string> = {
  new: "border-accent-border bg-accent-soft text-accent-strong",
  in_review: "border-prov-ai/30 bg-prov-ai-soft text-prov-ai",
  waiting_customer: "border-warning-border bg-warning-soft text-warning",
  resolved: "border-success-border bg-success-soft text-success",
};

function StatusPill({ status }: { status: OfficeCaseStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-control border px-2 py-0.5 text-xs font-medium",
        STATUS_STYLE[status],
      )}
    >
      {officeStatusLabels[status]}
    </span>
  );
}

function PriorityPill({ priority }: { priority: OfficeCase["priority"] }) {
  const cls =
    priority === "urgent"
      ? "border-danger-border bg-danger-soft text-danger"
      : priority === "high"
        ? "border-warning-border bg-warning-soft text-warning"
        : "border-border-strong text-text-muted";
  return (
    <span className={cn("inline-flex items-center whitespace-nowrap rounded-control border px-2 py-0.5 text-xs", cls)}>
      {officePriorityLabels[priority]}
    </span>
  );
}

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

export function OfficePortal() {
  const router = useRouter();
  const [session, setSession] = useState<OfficeSession | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [cases, setCases] = useState<OfficeCase[]>([]);
  const [tab, setTab] = useState("queue");
  const [statusFilter, setStatusFilter] = useState<"all" | OfficeCaseStatus>("all");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [noteText, setNoteText] = useState("");

  useEffect(() => {
    const s = getOfficeSession();
    if (!s) {
      router.replace("/office/login");
      return;
    }
    // Reads the browser session and demo store after mount, so it has to happen in an effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSession(s);
    setCases(loadOfficeCases());
    setLoaded(true);
  }, [router]);

  const provider = useMemo(() => (session ? getProvider(session.providerId) : null), [session]);
  const queue = useMemo(() => (session ? casesForProvider(cases, session.providerId) : []), [cases, session]);
  const stats = useMemo(
    () => ({
      open: queue.filter((c) => c.status !== "resolved").length,
      new: queue.filter((c) => c.status === "new").length,
      waiting: queue.filter((c) => c.status === "waiting_customer").length,
      resolved: queue.filter((c) => c.status === "resolved").length,
    }),
    [queue],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return queue.filter((c) => {
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      if (!q) return true;
      return [c.id, c.customerName, c.customerPhone, c.summary].join(" ").toLowerCase().includes(q);
    });
  }, [queue, statusFilter, query]);

  const selected = openId ? (cases.find((c) => c.id === openId) ?? null) : null;

  function commit(next: OfficeCase[]) {
    setCases(next);
    saveOfficeCases(next);
  }

  function stamp() {
    return new Date().toISOString();
  }

  function author() {
    return session ? `${session.staffName} (${session.role})` : "Office staff";
  }

  function updateCase(id: string, update: (c: OfficeCase) => OfficeCase) {
    commit(cases.map((c) => (c.id === id ? update(c) : c)));
  }

  function toggleCheck(c: OfficeCase, key: keyof VerificationChecklist, label: string) {
    if (c.status === "resolved") return;
    updateCase(c.id, (cur) => {
      const nextVal = !cur.checklist[key];
      const now = stamp();
      return {
        ...cur,
        checklist: { ...cur.checklist, [key]: nextVal },
        history: [
          ...cur.history,
          {
            id: crypto.randomUUID(),
            at: now,
            author: author(),
            action: `${nextVal ? "Checked" : "Unchecked"} verification step: ${label}`,
          },
        ],
        updatedAt: now,
      };
    });
  }

  function recordDecision(c: OfficeCase, decision: "confirmed_unauthorized" | "no_replacement") {
    if (!isCoreVerified(c) || c.status === "resolved") return;
    const now = stamp();
    updateCase(c.id, (cur) => ({
      ...cur,
      status: "resolved",
      decision,
      customerConfirmation: decision === "confirmed_unauthorized" ? "provider_confirmed" : "provider_denied",
      history: [
        ...cur.history,
        {
          id: crypto.randomUUID(),
          at: now,
          author: author(),
          action:
            decision === "confirmed_unauthorized"
              ? "Recorded replacement as confirmed (not requested)"
              : "Recorded that no replacement was found",
        },
      ],
      updatedAt: now,
    }));
  }

  function requestInfo(c: OfficeCase) {
    if (c.status === "resolved" || c.status === "waiting_customer") return;
    const now = stamp();
    updateCase(c.id, (cur) => ({
      ...cur,
      status: "waiting_customer",
      history: [
        ...cur.history,
        {
          id: crypto.randomUUID(),
          at: now,
          author: author(),
          action: "Requested more information from the customer",
        },
      ],
      updatedAt: now,
    }));
  }

  function addNote(c: OfficeCase) {
    const text = noteText.trim();
    if (!text) return;
    const now = stamp();
    updateCase(c.id, (cur) => ({
      ...cur,
      status: cur.status === "new" ? "in_review" : cur.status,
      notes: [...cur.notes, { id: crypto.randomUUID(), at: now, author: author(), text }],
      history: [
        ...cur.history,
        { id: crypto.randomUUID(), at: now, author: author(), action: "Added an office note" },
      ],
      updatedAt: now,
    }));
    setNoteText("");
  }

  function resetDemo() {
    resetOfficeCases();
    setCases(loadOfficeCases());
    setOpenId(null);
  }

  function signOut() {
    clearOfficeSession();
    router.replace("/office/login");
  }

  if (!loaded || !session || !provider) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4" role="status">
        <div className="glass-strong flex items-center gap-3 rounded-card px-4 py-3 text-sm text-text-muted">
          <RefreshCw aria-hidden className="size-4 animate-spin" strokeWidth={1.75} />
          Opening office portal…
        </div>
      </div>
    );
  }

  const tabs = [
    { id: "queue", label: "Case queue", count: stats.open },
    { id: "guide", label: "Office guide" },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 px-4 pt-3 sm:px-6">
        <div className="glass-strong mx-auto flex w-full max-w-5xl items-center justify-between gap-3 rounded-sheet border-border px-4 py-2 shadow-menu">
          <div className="flex items-center gap-3">
            <Brand href="/" />
            <span className="hidden items-center gap-1.5 rounded-full border border-accent-border bg-accent-soft px-2.5 py-1 text-xs font-medium text-accent-strong sm:inline-flex">
              <ShieldCheck aria-hidden className="size-3.5" strokeWidth={1.75} />
              Office portal
            </span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button onClick={signOut} className="px-3">
              <LogOut aria-hidden className="size-4" strokeWidth={1.75} />
              <span className="hidden sm:inline">Sign out</span>
            </Button>
          </div>
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 py-7 sm:px-6">
        {/* Office identity */}
        <div className="glass relative animate-rise overflow-hidden rounded-sheet p-5 sm:p-6">
          <div aria-hidden className="pointer-events-none absolute -right-16 -top-24 size-56 rounded-full bg-accent/15 blur-3xl" />
          <div className="relative flex flex-wrap items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <span
                className="flex h-16 w-24 shrink-0 items-center justify-center rounded-card bg-white p-2 shadow-[0_2px_8px_rgb(14_22_38/0.12)]"
                style={{ borderBottom: `3px solid ${provider.brandColor}` }}
              >
                <Image
                  src={provider.logo}
                  alt={`${provider.name} logo`}
                  width={120}
                  height={48}
                  unoptimized
                  className="max-h-11 w-auto max-w-full object-contain"
                />
              </span>
              <div className="min-w-0">
                <p className="font-mono text-xs uppercase tracking-[0.14em] text-accent-strong">Office case queue</p>
                <h1 className="mt-1 text-xl font-semibold tracking-tight text-text sm:text-2xl">
                  {provider.name}
                </h1>
                <p className="mt-1 text-sm text-text-muted">
                  {session.officeName} · {session.officeCity}
                </p>
              </div>
            </div>
            <div className="rounded-card border border-border bg-bg/70 px-4 py-3">
              <p className="flex items-center gap-2 text-sm font-medium text-text">
                <UserRound aria-hidden className="size-4 text-accent-strong" strokeWidth={1.75} />
                {session.staffName}
              </p>
              <p className="mt-0.5 text-xs text-text-muted">
                {session.role} · {session.staffEmail}
              </p>
            </div>
          </div>
        </div>

        <p className="mt-4 flex items-start gap-2 rounded-control border border-warning-border bg-warning-soft px-3 py-2 text-xs leading-5 text-warning">
          <Info aria-hidden className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
          Prototype portal: all cases, names, phone numbers and notes are fictional and stay in this browser. It is not
          connected to real customer records or real office systems.
        </p>

        <div className="mt-5">
          <Tabs tabs={tabs} value={tab} onChange={setTab} label="Office portal sections" />
        </div>

        <div {...tabPanelProps(tab)} className="mt-5 outline-offset-4">
          {tab === "queue" && (
            <div className="flex flex-col gap-6">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: "Open cases", value: stats.open, hint: "Not resolved yet" },
                  { label: "New", value: stats.new, hint: "Waiting to be opened" },
                  { label: "Waiting on customer", value: stats.waiting, hint: "More information requested" },
                  { label: "Resolved", value: stats.resolved, hint: "Decision recorded" },
                ].map((s) => (
                  <div key={s.label} className="glass rounded-card p-4">
                    <p className="text-xs text-text-muted">{s.label}</p>
                    <p className="mt-1 font-mono text-2xl font-medium text-text">{s.value}</p>
                    <p className="mt-0.5 text-xs text-text-subtle">{s.hint}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-col gap-3">
                <div className="relative max-w-md">
                  <Search
                    aria-hidden
                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-text-subtle"
                    strokeWidth={1.75}
                  />
                  <Input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search case ID, name, phone or report"
                    aria-label="Search cases"
                    className="pl-9"
                  />
                </div>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
                  {(["all", ...OFFICE_STATUSES] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={statusFilter === s}
                      onClick={() => setStatusFilter(s)}
                      className={cn(
                        "rounded-full border px-3 py-1.5 text-xs font-medium transition-[border-color,background-color,color] duration-150",
                        statusFilter === s
                          ? "border-accent bg-accent-soft text-accent-strong"
                          : "border-border bg-bg/70 text-text-muted hover:border-control-border hover:text-text",
                      )}
                    >
                      {s === "all" ? "All cases" : officeStatusLabels[s]}
                    </button>
                  ))}
                </div>
              </div>

              {filtered.length === 0 ? (
                <EmptyState title="No cases match">
                  Try another search word or choose a different status filter.
                </EmptyState>
              ) : (
                <ul className="flex flex-col gap-3">
                  {filtered.map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenId(c.id);
                          setNoteText("");
                        }}
                        className="surface-card lift group flex w-full flex-col gap-2 rounded-card p-4 text-left hover:border-accent-border"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm text-text">{c.id}</span>
                          <StatusPill status={c.status} />
                          <PriorityPill priority={c.priority} />
                        </div>
                        <p className="text-sm font-medium text-text">
                          {c.customerName}{" "}
                          <span className="font-normal text-text-muted">· {c.customerPhone}</span>
                        </p>
                        <p className="text-sm text-text-muted">
                          {incidentTypeLabels[c.incidentType]} · reported {formatDateTime(c.reportedAt)}
                        </p>
                        <p className="line-clamp-2 text-sm leading-6 text-text">{c.summary}</p>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-accent-strong">
                          Open case
                          <ArrowRight
                            aria-hidden
                            className="size-3.5 transition-transform group-hover:translate-x-0.5"
                            strokeWidth={1.75}
                          />
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {tab === "guide" && (
            <div className="flex flex-col gap-4">
              <Card className="flex flex-col gap-3">
                <SectionTitle as="h3" className="mb-0">
                  Verify before you confirm or deny
                </SectionTitle>
                <p className="text-sm leading-6 text-text-muted">
                  Nigerian SIM replacement rules require identity checks before a replacement. The office portal should
                  guide staff through those checks and keep a record of each action.
                </p>
                <ol className="flex flex-col gap-2">
                  {[
                    "Check the customer's NIN in the official verification system (NIMC check).",
                    "Run the biometric or live photo check and compare it with the SIM registration record.",
                    "Review the SIM replacement request or form. For a proxy replacement, check the proxy authorisation, owner NIN and the other required details.",
                    "Record the outcome and the reason. Do not type raw NIN, biometrics, passwords, PINs or OTPs into this portal.",
                  ].map((t, i) => (
                    <li key={t} className="flex gap-3 rounded-card border border-border bg-bg/60 p-3 text-sm text-text">
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-control bg-accent-soft font-mono text-xs font-medium text-accent-strong">
                        {i + 1}
                      </span>
                      <span className="leading-6">{t}</span>
                    </li>
                  ))}
                </ol>
              </Card>

              <div className="grid gap-4 md:grid-cols-2">
                <Card className="flex flex-col gap-3">
                  <SectionTitle as="h3" className="mb-0">
                    In this prototype
                  </SectionTitle>
                  <ul className="flex flex-col gap-2 text-sm text-text">
                    {[
                      "Office login with network logo and branch choice",
                      "Queue scoped to the signed-in network",
                      "Search and status filters",
                      "Case details with the customer report and evidence summary",
                      "Identity checks required before a decision",
                      "Record a replacement as confirmed or not found",
                      "Request more information from the customer",
                      "Office notes and a full action history",
                    ].map((t) => (
                      <li key={t} className="flex gap-2">
                        <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" strokeWidth={1.75} />
                        <span className="leading-6">{t}</span>
                      </li>
                    ))}
                  </ul>
                </Card>

                <Card className="flex flex-col gap-3">
                  <SectionTitle as="h3" className="mb-0">
                    Next features from the research
                  </SectionTitle>
                  <ul className="flex flex-col gap-2 text-sm text-text">
                    {[
                      "Roles and permissions: agent, supervisor and franchise admin",
                      "Supervisor approval for urgent or high-risk replacements",
                      "Fraud flags for a recent SIM change or account change",
                      "Response timers and escalation for open cases",
                      "Customer updates that sync back to the customer's incident record",
                      "Evidence viewer and exportable case report",
                      "Shift handover and bulk case assignment",
                      "Office performance and demand reports",
                    ].map((t) => (
                      <li key={t} className="flex gap-2">
                        <ClipboardList aria-hidden className="mt-0.5 size-4 shrink-0 text-text-subtle" strokeWidth={1.75} />
                        <span className="leading-6">{t}</span>
                      </li>
                    ))}
                  </ul>
                </Card>
              </div>

              <Card className="flex flex-col gap-3">
                <SectionTitle as="h3" className="mb-0">
                  <span className="inline-flex items-center gap-2">
                    <BookOpen aria-hidden className="size-5 text-accent-strong" strokeWidth={1.75} />
                    Research sources
                  </span>
                </SectionTitle>
                <ul className="flex flex-col gap-2 text-sm">
                  {SOURCES.map((s) => (
                    <li key={s.href}>
                      <a
                        href={s.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-start gap-1.5 text-accent-strong underline-offset-2 hover:underline"
                      >
                        <span>{s.label}</span>
                        <ExternalLink aria-hidden className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.75} />
                        <span className="sr-only">(opens in a new tab)</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </Card>

              <Card className="flex flex-col gap-3 border-danger-border">
                <SectionTitle as="h3" className="mb-0">
                  <span className="inline-flex items-center gap-2 text-danger">
                    <CircleAlert aria-hidden className="size-5" strokeWidth={1.75} />
                    Safety rules
                  </span>
                </SectionTitle>
                <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm leading-6 text-text-muted">
                  <li>Never ask for or record passwords, PINs, OTPs, BVN, full card numbers or raw NIN/biometrics in this portal.</li>
                  <li>This prototype shows fictional demo cases only. In production it must read real cases through secure server routes with staff sign-in and per-office access rules.</li>
                  <li>The portal does not replace the official network systems. Record decisions there as your process requires.</li>
                </ul>
                <div className="flex flex-wrap items-center gap-3">
                  <Button onClick={resetDemo}>
                    <RotateCcw aria-hidden className="size-4" strokeWidth={1.75} />
                    Reset demo cases
                  </Button>
                  <span className="text-xs text-text-subtle">
                    Clears decisions, checks and notes saved in this browser.
                  </span>
                </div>
              </Card>
            </div>
          )}
        </div>

        <p className="mt-6 flex items-center justify-between gap-3 text-xs text-text-subtle">
          <span>SIMSwap SOS office portal prototype · fictional demo data</span>
          <Link href="/" className="text-accent-strong underline-offset-2 hover:underline">
            Customer site
          </Link>
        </p>
      </main>

      {/* Case detail */}
      <Dialog
        open={selected !== null}
        onClose={() => setOpenId(null)}
        title={selected ? `Case ${selected.id}` : "Case"}
        className="max-w-2xl"
        footer={
          selected ? (
            selected.status === "resolved" ? (
              <Button onClick={() => setOpenId(null)}>Close</Button>
            ) : (
              <>
                <Button onClick={() => setOpenId(null)}>Close</Button>
                {selected.status !== "waiting_customer" && (
                  <Button onClick={() => requestInfo(selected)}>
                    <MessageSquarePlus aria-hidden className="size-4" strokeWidth={1.75} />
                    Request info
                  </Button>
                )}
                <Button
                  variant="secondary"
                  disabled={!isCoreVerified(selected)}
                  onClick={() => recordDecision(selected, "no_replacement")}
                >
                  <XCircle aria-hidden className="size-4" strokeWidth={1.75} />
                  No replacement
                </Button>
                <Button
                  variant="primary"
                  disabled={!isCoreVerified(selected)}
                  onClick={() => recordDecision(selected, "confirmed_unauthorized")}
                >
                  <ShieldAlert aria-hidden className="size-4" strokeWidth={1.75} />
                  Confirm replacement
                </Button>
              </>
            )
          ) : null
        }
      >
        {selected && (
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill status={selected.status} />
              <PriorityPill priority={selected.priority} />
              <span className="text-xs text-text-muted">Reported {formatDateTime(selected.reportedAt)}</span>
            </div>

            <dl className="grid gap-3 rounded-card border border-border bg-bg/60 p-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-text-subtle">Customer</dt>
                <dd className="text-text">{selected.customerName}</dd>
              </div>
              <div>
                <dt className="text-xs text-text-subtle">Number on the record</dt>
                <dd className="font-mono text-text">{selected.customerPhone}</dd>
              </div>
              <div>
                <dt className="text-xs text-text-subtle">Reported type</dt>
                <dd className="text-text">{incidentTypeLabels[selected.incidentType]}</dd>
              </div>
              <div>
                <dt className="text-xs text-text-subtle">Customer record says</dt>
                <dd className="text-text">{confirmationLabels[selected.customerConfirmation]}</dd>
              </div>
            </dl>

            <section aria-label="Customer report" className="flex flex-col gap-1.5">
              <h3 className="text-sm font-semibold text-text">What the customer reported</h3>
              <p className="leading-6 text-text">{selected.summary}</p>
              <p className="flex items-start gap-2 text-xs text-text-muted">
                <ClipboardList aria-hidden className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
                Evidence on the customer record: {selected.evidenceSummary}
              </p>
            </section>

            {selected.status === "resolved" && (
              <div
                role="status"
                className={cn(
                  "flex flex-col gap-1 rounded-card border p-3",
                  selected.decision === "confirmed_unauthorized"
                    ? "border-danger-border bg-danger-soft"
                    : "border-success-border bg-success-soft",
                )}
              >
                <p className="flex items-center gap-2 text-sm font-medium text-text">
                  <BadgeCheck aria-hidden className="size-4" strokeWidth={1.75} />
                  Decision recorded: {officeDecisionLabels[selected.decision]}
                </p>
                <p className="text-xs text-text-muted">
                  Customer record label: {confirmationLabels[selected.customerConfirmation]}. This prototype case is
                  separate from the customer app.
                </p>
              </div>
            )}

            {selected.status === "waiting_customer" && (
              <p className="flex items-start gap-2 rounded-control border border-warning-border bg-warning-soft p-3 text-sm text-warning">
                <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
                Waiting on the customer to send more information.
              </p>
            )}

            <fieldset className="flex flex-col gap-2">
              <legend className="text-sm font-semibold text-text">Verification checks</legend>
              <p className="text-xs leading-5 text-text-muted">
                Tick each step after you complete it in the official systems. NIN and biometric checks are required
                before a decision. Do not type raw NIN, biometrics or codes here.
              </p>
              {CHECKLIST_ITEMS.map((item) => {
                const checked = selected.checklist[item.key];
                return (
                  <label
                    key={item.key}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-control border px-3 py-2.5 text-sm transition-colors",
                      checked ? "border-accent bg-accent-soft/70" : "border-border bg-bg/60 hover:border-control-border",
                      selected.status === "resolved" && "cursor-default opacity-90",
                    )}
                  >
                    <input
                      type="checkbox"
                      className="mt-0.5 size-4 shrink-0 accent-accent"
                      checked={checked}
                      disabled={selected.status === "resolved"}
                      onChange={() => toggleCheck(selected, item.key, item.label)}
                    />
                    <span className="leading-5 text-text">
                      {item.label}
                      {item.required && <span className="ml-1 text-xs text-text-subtle">(required)</span>}
                    </span>
                  </label>
                );
              })}
              {selected.status !== "resolved" && !isCoreVerified(selected) && (
                <p className="text-xs text-text-muted">
                  Complete the NIN and biometric checks to enable the decision buttons.
                </p>
              )}
            </fieldset>

            <section aria-label="Office notes" className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold text-text">Office notes</h3>
              {selected.notes.length === 0 ? (
                <p className="text-xs text-text-subtle">No office notes yet.</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {selected.notes.map((n) => (
                    <li key={n.id} className="rounded-card border border-border bg-bg/60 p-3">
                      <p className="whitespace-pre-wrap text-sm text-text">{n.text}</p>
                      <p className="mt-1 text-xs text-text-subtle">
                        {n.author} · {formatDateTime(n.at)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
              <label htmlFor="office-note" className="sr-only">
                Add an office note
              </label>
              <Textarea
                id="office-note"
                rows={2}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Add a note for your office. Do not include passwords, PINs, OTPs, BVN or raw NIN."
              />
              <Button className="self-start" onClick={() => addNote(selected)} disabled={noteText.trim().length === 0}>
                Add note
              </Button>
            </section>

            <section aria-label="Action history" className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold text-text">Action history</h3>
              <ol className="relative ml-1 flex flex-col gap-3 border-l-2 border-accent-border pl-5">
                {selected.history.map((h) => (
                  <li key={h.id} className="relative">
                    <span
                      aria-hidden
                      className="absolute -left-[27px] top-1 size-3 rounded-full border-2 border-accent bg-bg"
                    />
                    <p className="text-sm text-text">{h.action}</p>
                    <p className="font-mono text-xs text-text-subtle">
                      {formatDateTime(h.at)} · {h.author}
                    </p>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        )}
      </Dialog>
    </div>
  );
}
