"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BookOpen, FilePlus2, LayoutDashboard, LifeBuoy, LogOut, Settings, UserRound } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/incidents/new", label: "New incident", icon: FilePlus2 },
  { href: "/knowledge", label: "Sources", icon: BookOpen },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

function Brand() {
  return (
    <Link href="/dashboard" className="flex items-center gap-2 rounded-control font-semibold text-ink-50">
      <LifeBuoy aria-hidden className="size-5 text-signal-400" strokeWidth={1.75} />
      <span>
        SIMSwap <span className="font-mono text-signal-400">SOS</span>
      </span>
    </Link>
  );
}

function AccountMenu({ onSignOut }: { onSignOut: () => void }) {
  const { session } = useAuth();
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
        className="flex min-h-11 items-center gap-2 rounded-control border border-ink-600 px-3 text-sm text-ink-100 hover:bg-ink-800"
      >
        <UserRound aria-hidden className="size-4" strokeWidth={1.75} />
        <span className="max-w-32 truncate">{session?.displayName ?? session?.email ?? "Account"}</span>
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-2 w-60 rounded-card border border-ink-600 bg-ink-850 p-2 shadow-none">
          <p className="px-2 py-1.5 text-xs text-ink-300">
            {session?.demo ? "Demo mode. Data is fictional and stays in this browser." : (session?.email ?? "Signed in")}
          </p>
          <Link
            href="/settings"
            onClick={() => setOpen(false)}
            className="flex min-h-11 items-center gap-2 rounded-control px-2 text-sm text-ink-100 hover:bg-ink-800"
          >
            <Settings aria-hidden className="size-4" strokeWidth={1.75} />
            Settings
          </Link>
          <button
            type="button"
            onClick={onSignOut}
            className="flex min-h-11 w-full items-center gap-2 rounded-control px-2 text-sm text-ink-100 hover:bg-ink-800"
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
    href === "/dashboard" ? pathname === "/dashboard" || pathname.startsWith("/incidents/") && pathname !== "/incidents/new" : pathname === href;

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col justify-between border-r border-ink-700 bg-ink-950 p-4 md:flex">
        <div className="flex flex-col gap-6">
          <Brand />
          <nav aria-label="Main" className="flex flex-col gap-1">
            {NAV.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                aria-current={isActive(href) ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center gap-2 rounded-control px-3 text-sm transition-colors duration-150 ease-out",
                  isActive(href) ? "bg-ink-800 text-ink-50" : "text-ink-300 hover:bg-ink-850 hover:text-ink-100",
                )}
              >
                <Icon aria-hidden className="size-4" strokeWidth={1.75} />
                {label}
              </Link>
            ))}
          </nav>
        </div>
        <p className="text-xs text-ink-400">
          SIMSwap SOS does not contact your provider or secure accounts for you.
        </p>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-3 border-b border-ink-700 bg-ink-950 px-4 py-2 md:justify-end">
          <div className="md:hidden">
            <Brand />
          </div>
          <AccountMenu onSignOut={handleSignOut} />
        </header>
        {session?.demo && (
          <p className="border-b border-warning-400/40 bg-warning-950 px-4 py-2 text-sm text-warning-400">
            Demo mode: all data is fictional and stored only in this browser.
          </p>
        )}
        <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 pb-28 sm:px-6 md:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile bottom nav */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 border-t border-ink-700 bg-ink-950 md:hidden"
      >
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={isActive(href) ? "page" : undefined}
            className={cn(
              "flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs",
              isActive(href) ? "text-signal-400" : "text-ink-300",
            )}
          >
            <Icon aria-hidden className="size-5" strokeWidth={1.75} />
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
