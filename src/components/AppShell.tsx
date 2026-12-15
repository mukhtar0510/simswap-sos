"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BookOpen, FilePlus2, LayoutDashboard, LogOut, Settings, ShieldCheck, UserRound } from "lucide-react";
import { Brand } from "@/components/Brand";
import { FlashNotice } from "@/components/FlashNotice";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useProfile } from "@/lib/api/hooks";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/incidents/new", label: "New incident", icon: FilePlus2 },
  { href: "/knowledge", label: "Sources", icon: BookOpen },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

function AccountMenu({ onSignOut }: { onSignOut: () => void }) {
  const { session } = useAuth();
  const profile = useProfile();
  const name = profile.data?.display_name || session?.displayName || null;
  const email = profile.data?.email || session?.email || null;
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((o) => !o)}
        className="glass flex min-h-11 items-center gap-2 rounded-control border border-border-strong/70 px-3 text-sm text-text transition-colors duration-150 hover:bg-bg"
      >
        <span className="flex size-7 items-center justify-center rounded-full bg-accent-soft text-accent-strong">
          <UserRound aria-hidden className="size-4" strokeWidth={1.75} />
        </span>
        <span className="max-w-32 truncate">{name ?? email ?? "Account"}</span>
      </button>
      {open && (
        <div className="glass-strong absolute right-0 z-40 mt-2 w-64 animate-rise rounded-card p-2 shadow-menu">
          <div className="border-b border-border px-2 pb-2 pt-1">
            {session?.demo ? (
              <p className="text-xs text-text-muted">Demo mode. Data is fictional and stays in this browser.</p>
            ) : (
              <>
                {name && <p className="truncate text-sm font-medium text-text">{name}</p>}
                <p className="truncate text-xs text-text-muted">{email ?? "Signed in"}</p>
              </>
            )}
          </div>
          <Link
            href="/settings"
            onClick={() => setOpen(false)}
            className="flex min-h-11 items-center gap-2 rounded-control px-2 text-sm text-text transition-colors hover:bg-surface-2"
          >
            <Settings aria-hidden className="size-4" strokeWidth={1.75} />
            Settings
          </Link>
          <button
            type="button"
            onClick={onSignOut}
            className="flex min-h-11 w-full items-center gap-2 rounded-control px-2 text-sm text-text transition-colors hover:bg-surface-2"
          >
            <LogOut aria-hidden className="size-4" strokeWidth={1.75} />
            {session?.demo ? "Leave demo" : "Sign out"}
          </button>
        </div>
      )}
    </div>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { session, signOut } = useAuth();

  async function handleSignOut() {
    await signOut();
    router.replace("/");
  }

  const isActive = (href: string) =>
    href === "/dashboard" ? pathname === "/dashboard" || (pathname.startsWith("/incidents/") && pathname !== "/incidents/new") : pathname === href;

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      {/* Desktop sidebar */}
      <aside className="glass sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between border-y-0 border-l-0 p-5 md:flex">
        <div className="flex flex-col gap-7">
          <Brand href="/dashboard" />
          <nav aria-label="Main" className="flex flex-col gap-1.5">
            {NAV.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                aria-current={isActive(href) ? "page" : undefined}
                className={cn(
                  "group flex min-h-11 items-center gap-2.5 rounded-control px-3 text-sm transition-[background-color,color,box-shadow,transform] duration-200 ease-out",
                  isActive(href)
                    ? "bg-bg font-medium text-accent-strong shadow-[inset_3px_0_0_var(--accent),0_1px_2px_rgb(14_22_38/0.06),0_8px_18px_-14px_rgb(12_125_70/0.6)]"
                    : "text-text-muted hover:translate-x-0.5 hover:bg-bg/60 hover:text-text",
                )}
              >
                <Icon
                  aria-hidden
                  className={cn("size-4 transition-colors", isActive(href) ? "text-accent" : "text-text-subtle group-hover:text-text")}
                  strokeWidth={1.75}
                />
                {label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="rounded-card border border-border bg-bg/60 p-3">
          <p className="flex items-center gap-1.5 text-xs font-medium text-text">
            <ShieldCheck aria-hidden className="size-3.5 text-accent" strokeWidth={1.75} />
            Private to your account
          </p>
          <p className="mt-1 text-xs leading-5 text-text-subtle">
            SIMSwap SOS does not contact your provider or secure accounts for you.
          </p>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="glass sticky top-0 z-20 flex items-center justify-between gap-3 border-x-0 border-t-0 px-4 py-2.5 md:justify-end">
          <div className="md:hidden">
            <Brand href="/dashboard" />
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <AccountMenu onSignOut={handleSignOut} />
          </div>
        </header>
        <FlashNotice />
        {session?.demo && (
          <p className="border-b border-warning-border bg-warning-soft/90 px-4 py-2 text-center text-sm text-warning backdrop-blur">
            Demo mode: all data is fictional and stored only in this browser.
          </p>
        )}
        <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 py-7 pb-28 sm:px-6 md:pb-12">
          {children}
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav
        aria-label="Main"
        className="glass-strong fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-x-0 border-b-0 pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = isActive(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] transition-colors",
                active ? "font-medium text-accent-strong" : "text-text-muted",
              )}
            >
              {active && <span aria-hidden className="absolute inset-x-5 top-0 h-0.5 rounded-full bg-accent shadow-[0_0_10px_rgb(12_125_70/0.6)]" />}
              <Icon aria-hidden className="size-5" strokeWidth={1.75} />
              {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
