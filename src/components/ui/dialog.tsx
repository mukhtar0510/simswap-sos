"use client";

import { useEffect, useId, useRef } from "react";

/** Modal built on the native <dialog>: focus trap, Escape to close, inert background. */
export function Dialog({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className="glass-strong m-auto w-[calc(100%-2rem)] max-w-md rounded-sheet border border-glass-border p-0 text-text shadow-dialog backdrop:bg-overlay backdrop:backdrop-blur-[2px]"
    >
      {open && (
        <div className="flex animate-rise flex-col gap-4 p-5">
          <h2 id={titleId} className="text-lg font-semibold text-text">
            {title}
          </h2>
          <div className="text-sm text-text">{children}</div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{footer}</div>
        </div>
      )}
    </dialog>
  );
}
