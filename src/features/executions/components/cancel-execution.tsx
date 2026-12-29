"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ExecutionStatus } from "@/generated/prisma/enums";
import { useTRPC } from "@/trpc/client";

export function CancelExecution({ id, name }: { id: string; name: string }) {
  const trpc = useTRPC();
  const cache = useQueryClient();
  const cancel = useMutation(trpc.executions.cancel.mutationOptions({
    onSuccess: ({ status }) => {
      toast.success(status === ExecutionStatus.CANCELLED ? "Run cancelled" : "This run already finished");
    },
    onError: () => toast.error("Could not confirm cancellation. Check the run status and try again."),
    onSettled: async () => {
      await cache.invalidateQueries({ queryKey: trpc.executions.pathKey() });
    },
  }));

  function confirmCancel() {
    if (window.confirm(`Cancel this run of “${name}”? Remaining steps will stop. Requests already sent may still finish.`)) {
      cancel.mutate({ id });
    }
  }

  return (
    <Button size="sm" variant="destructive" disabled={cancel.isPending} onClick={confirmCancel}>
      {cancel.isPending ? "Cancelling…" : "Cancel run"}
    </Button>
  );
}
