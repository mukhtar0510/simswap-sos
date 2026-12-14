import { useId } from "react";
import { cn } from "@/lib/utils";

const control =
  "w-full min-h-11 rounded-control border border-ink-600 bg-ink-900 px-3 text-base text-ink-100 " +
  "placeholder:text-ink-400 transition-colors duration-150 ease-out hover:border-ink-500 " +
  "disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-danger-500";

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return <input className={cn(control, className)} {...props} />;
}

export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return <textarea className={cn(control, "min-h-24 py-2 leading-6", className)} {...props} />;
}

export function Select({ className, children, ...props }: React.ComponentProps<"select">) {
  return (
    <select className={cn(control, "pr-8", className)} {...props}>
      {children}
    </select>
  );
}

/**
 * Label + control + hint + error wiring. Pass a render function to receive ids for the control.
 */
export function Field({
  label,
  hint,
  error,
  optional,
  children,
  className,
}: {
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  className?: string;
  children: (p: { id: string; "aria-describedby"?: string; "aria-invalid"?: boolean }) => React.ReactNode;
}) {
  const id = useId();
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-err` : null].filter(Boolean).join(" ") || undefined;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-medium text-ink-100">
        {label}
        {optional && <span className="ml-1 font-normal text-ink-400">(optional)</span>}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-ink-300">
          {hint}
        </p>
      )}
      {children({ id, "aria-describedby": describedBy, "aria-invalid": error ? true : undefined })}
      {error && (
        <p id={`${id}-err`} role="alert" className="text-sm text-danger-500">
          {error}
        </p>
      )}
    </div>
  );
}
