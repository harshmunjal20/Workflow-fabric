"use client";

import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import Link from "next/link";
import { ErrorView, LoadingView } from "@/components/entity-components";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ExecutionStatus } from "@/generated/prisma/enums";
import { useTRPC } from "@/trpc/client";
import { executionDuration, ExecutionStatusLabel } from "./execution-status";
import { CancelExecution } from "./cancel-execution";

export function ExecutionView({ executionId }: { executionId: string }) {
  const trpc = useTRPC();
  const query = useQuery(trpc.executions.getOne.queryOptions({ id: executionId }, {
    refetchInterval: ({ state }) => state.data?.status === ExecutionStatus.RUNNING ? 2500 : false,
  }));
  if (query.isPending) return <LoadingView message="Loading execution…" />;
  if (!query.data) return <ErrorView message="Could not load this execution." />;
  const execution = query.data;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 p-4 md:px-10 md:py-6">
      <div className="flex items-center justify-between gap-2">
        <Button variant="outline" asChild><Link href="/executions">Back to executions</Link></Button>
        {execution.status === ExecutionStatus.RUNNING && (
          <CancelExecution id={execution.id} name={execution.workflow.name} />
        )}
      </div>
      <Card>
        <CardHeader>
          <CardTitle>{execution.workflow.name}</CardTitle>
          <CardDescription><ExecutionStatusLabel status={execution.status} /></CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-muted-foreground">Workflow</dt>
              <dd><Link className="underline" href={`/workflows/${execution.workflowId}`}>{execution.workflow.name}</Link></dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Started</dt>
              <dd>{format(execution.startedAt, "PPpp")}</dd>
            </div>
            {execution.completedAt && <>
              <div>
                <dt className="text-muted-foreground">Completed</dt>
                <dd>{format(execution.completedAt, "PPpp")}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Duration</dt>
                <dd>{executionDuration(execution.startedAt, execution.completedAt)}</dd>
              </div>
            </>}
            <div className="sm:col-span-2">
              <dt className="text-muted-foreground">Event ID</dt>
              <dd className="break-all font-mono">{execution.inngestEventId}</dd>
            </div>
          </dl>
          {execution.stopReason && <section className="space-y-2">
            <h2 className="font-medium">
              {execution.status === ExecutionStatus.CANCELLED ? "Cancellation reason" : "Stopped by Filter"}
            </h2>
            <p className="break-words text-sm">{execution.stopReason}</p>
          </section>}
          {execution.error && <section className="space-y-2">
            <h2 className="font-medium text-destructive">Error</h2>
            <p className="break-words text-sm">{execution.error}</p>
            {execution.errorStack && <details>
              <summary className="cursor-pointer text-sm">Stack trace</summary>
              <pre className="mt-2 max-h-80 overflow-auto rounded-md bg-muted p-3 text-xs">{execution.errorStack}</pre>
            </details>}
          </section>}
          {execution.output !== null && <section className="space-y-2">
            <h2 className="font-medium">Output</h2>
            <pre className="max-h-96 overflow-auto rounded-md bg-muted p-3 text-xs">
              {JSON.stringify(execution.output, null, 2)}
            </pre>
          </section>}
        </CardContent>
      </Card>
    </div>
  );
}
