"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "sos-theme";

type Theme = "light" | "dark";

/** Light/dark switch. The choice is saved in localStorage; the first visit follows the system setting. */
export function ThemeToggle({ className }: { className?: string }) {
  const [theme, setTheme] = useState<Theme>("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const current: Theme = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
    // Reads the DOM after mount, so it has to happen in an effect.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTheme(current);
    setMounted(true);
  }, []);

  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* storage may be blocked; the theme still applies for this visit */
    }
    setTheme(next);
  }

  const isDark = mounted && theme === "dark";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      title={isDark ? "Switch to light theme" : "Switch to dark theme"}
      className={cn(
        "inline-flex size-11 shrink-0 items-center justify-center rounded-control border border-border-strong/70 bg-bg/70 text-text transition-[transform,background-color,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:bg-bg hover:shadow-card",
        className,
      )}
    >
      {isDark ? (
        <Sun aria-hidden className="size-4" strokeWidth={1.75} />
      ) : (
        <Moon aria-hidden className="size-4" strokeWidth={1.75} />
      )}
    </button>
  );
}
