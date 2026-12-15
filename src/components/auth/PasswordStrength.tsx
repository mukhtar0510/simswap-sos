import { Check, Circle } from "lucide-react";
import { cn } from "@/lib/utils";
import { PASSWORD_MIN, passwordMix, passwordStrength } from "./schemas";

/** Live hint under a new-password field: length and character mix. The text label carries the meaning, not the colour. */
export function PasswordStrength({ value, id }: { value: string; id?: string }) {
  const s = passwordStrength(value);
  const lengthOk = value.length >= PASSWORD_MIN;
  const mixOk = passwordMix(value) >= 2;
  const bar = s.level === 1 ? "bg-warning" : "bg-accent";
  return (
    <div id={id} className="flex flex-col gap-2" aria-live="polite">
      <div className="flex gap-1" aria-hidden>
        {[1, 2, 3].map((n) => (
          <span key={n} className={cn("h-1 flex-1 rounded-control", n <= s.level ? bar : "bg-surface-2")} />
        ))}
      </div>
      <p className="text-xs text-text-muted">
        Strength: <span className="font-medium text-text">{s.label}</span>
      </p>
      <ul className="flex flex-col gap-1 text-xs text-text-muted">
        <Rule ok={lengthOk}>At least {PASSWORD_MIN} characters</Rule>
        <Rule ok={mixOk}>A mix of letters, numbers or symbols</Rule>
      </ul>
    </div>
  );
}

function Rule({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-1.5">
      {ok ? (
        <Check aria-hidden className="size-3.5 text-accent-strong" strokeWidth={2} />
      ) : (
        <Circle aria-hidden className="size-3.5 text-text-subtle" strokeWidth={1.75} />
      )}
      <span className={ok ? "text-text" : undefined}>{children}</span>
      <span className="sr-only">{ok ? "(met)" : "(not met yet)"}</span>
    </li>
  );
}
