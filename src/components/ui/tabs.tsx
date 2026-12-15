"use client";

import { cn } from "@/lib/utils";

export interface TabDef {
  id: string;
  label: string;
  count?: number;
  icon?: React.ReactNode;
}

/** Accessible tablist (arrow keys, Home/End). Parent renders the active panel with tabPanelProps(). */
export function Tabs({
  tabs,
  value,
  onChange,
  label,
}: {
  tabs: TabDef[];
  value: string;
  onChange: (id: string) => void;
  label: string;
}) {
  function onKey(e: React.KeyboardEvent, i: number) {
    let n = i;
    if (e.key === "ArrowRight") n = (i + 1) % tabs.length;
    else if (e.key === "ArrowLeft") n = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") n = 0;
    else if (e.key === "End") n = tabs.length - 1;
    else return;
    e.preventDefault();
    const next = tabs[n];
    if (!next) return;
    onChange(next.id);
    document.getElementById(`tab-${next.id}`)?.focus();
  }
  return (
    <div
      role="tablist"
      aria-label={label}
      className="glass -mx-4 flex gap-1 overflow-x-auto rounded-none border-x-0 px-3 py-1.5 sm:mx-0 sm:rounded-card sm:border-x"
    >
      {tabs.map((t, i) => {
        const active = t.id === value;
        return (
          <button
            key={t.id}
            id={`tab-${t.id}`}
            role="tab"
            type="button"
            aria-selected={active}
            aria-controls={`panel-${t.id}`}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(t.id)}
            onKeyDown={(e) => onKey(e, i)}
            className={cn(
              "flex min-h-11 shrink-0 items-center gap-2 rounded-control px-3 text-sm font-medium transition-[background-color,color,box-shadow] duration-200 ease-out",
              active
                ? "bg-bg text-text shadow-[0_1px_2px_rgb(14_22_38/0.08),0_0_0_1px_rgb(12_125_70/0.22),0_6px_16px_-10px_rgb(12_125_70/0.55)]"
                : "text-text-muted hover:bg-bg/60 hover:text-text",
            )}
          >
            {t.icon}
            {t.label}
            {t.count !== undefined && t.count > 0 && (
              <span
                className={cn(
                  "rounded-control px-1.5 font-mono text-xs",
                  active ? "bg-accent-soft text-accent-strong" : "bg-surface-2 text-text-muted",
                )}
              >
                {t.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function tabPanelProps(id: string) {
  return { role: "tabpanel", id: `panel-${id}`, "aria-labelledby": `tab-${id}`, tabIndex: 0 } as const;
}
