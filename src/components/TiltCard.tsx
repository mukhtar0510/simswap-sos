"use client";

import { useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * Wraps children in a card that tilts in 3D under the pointer and shows a soft
 * glass glare. Off on touch devices and with prefers-reduced-motion (CSS).
 */
export function TiltCard({
  children,
  className,
  max = 7,
}: {
  children: React.ReactNode;
  className?: string;
  max?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);

  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType !== "mouse") return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    el.style.setProperty("--tilt-y", `${(px - 0.5) * max * 2}deg`);
    el.style.setProperty("--tilt-x", `${(0.5 - py) * max * 2}deg`);
    el.style.setProperty("--tilt-mx", `${px * 100}%`);
    el.style.setProperty("--tilt-my", `${py * 100}%`);
  }

  function onLeave() {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--tilt-x", "0deg");
    el.style.setProperty("--tilt-y", "0deg");
  }

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className={cn("tilt-card", className)}
    >
      <span aria-hidden className="tilt-glare" />
      {children}
    </div>
  );
}
