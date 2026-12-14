import { TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { errorText } from "@/lib/api/errors";
import { cn } from "@/lib/utils";

export function ErrorState({
  error,
  title = "Something went wrong",
  onRetry,
  retrying,
  className,
}: {
  error?: unknown;
  title?: string;
  onRetry?: () => void;
  retrying?: boolean;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn("flex flex-col items-start gap-3 rounded-card border border-danger-500/50 bg-danger-950 p-4", className)}
    >
      <div className="flex items-center gap-2 text-danger-500">
        <TriangleAlert aria-hidden className="size-5" strokeWidth={1.75} />
        <h3 className="text-base font-semibold">{title}</h3>
      </div>
      <p className="text-sm text-ink-200">{errorText(error)}</p>
      {onRetry && (
        <Button onClick={onRetry} loading={retrying}>
          Try again
        </Button>
      )}
    </div>
  );
}
