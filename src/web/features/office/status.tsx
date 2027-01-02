import { STATUS_LABEL, type WorkerStatus } from "@/lib/core/office";
import { cn } from "@/lib/utils";

const DOT: Record<WorkerStatus, string> = {
  planning: "bg-primary",
  working: "bg-positive",
  review: "bg-caution",
  break: "bg-muted-foreground",
};

export function Status({ status, className }: { status: WorkerStatus; className?: string }) {
  return (
    <span className={cn("flex items-center gap-1.5 text-xs", className)}>
      <span className={cn("size-1.5 shrink-0 rounded-full", DOT[status])} />
      {STATUS_LABEL[status]}
    </span>
  );
}
