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
      className={cn(
        "flex flex-col items-start gap-3 rounded-card border border-danger-border bg-danger-soft p-4",
        className,
      )}
    >
      <div className="flex items-center gap-2 text-danger">
        <TriangleAlert aria-hidden className="size-5" strokeWidth={1.75} />
        <h3 className="text-base font-semibold">{title}</h3>
      </div>
      <p className="text-sm text-text">{errorText(error)}</p>
      {onRetry && (
        <Button onClick={onRetry} loading={retrying}>
          Try again
        </Button>
      )}
    </div>
  );
}
