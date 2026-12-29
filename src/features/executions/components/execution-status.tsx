import { BanIcon, CheckCircle2Icon, Loader2Icon, XCircleIcon } from "lucide-react";
import { ExecutionStatus } from "@/generated/prisma/enums";

const view = {
  [ExecutionStatus.CANCELLED]: { label: "Cancelled", icon: BanIcon, className: "text-muted-foreground" },
  [ExecutionStatus.RUNNING]: { label: "Running", icon: Loader2Icon, className: "animate-spin text-blue-600" },
  [ExecutionStatus.SUCCESS]: { label: "Succeeded", icon: CheckCircle2Icon, className: "text-green-600" },
  [ExecutionStatus.FAILED]: { label: "Failed", icon: XCircleIcon, className: "text-destructive" },
};

export function ExecutionStatusLabel({ status }: { status: ExecutionStatus }) {
  const { label, icon: Icon, className } = view[status];
  return <span className="inline-flex items-center gap-2">
    <Icon aria-hidden="true" className={`size-4 ${className}`} />
    {label}
  </span>;
}

export function executionDuration(startedAt: Date, completedAt: Date) {
  const seconds = Math.max(0, (completedAt.getTime() - startedAt.getTime()) / 1000);
  return seconds < 1 ? "<1s" : `${Math.round(seconds)}s`;
}
