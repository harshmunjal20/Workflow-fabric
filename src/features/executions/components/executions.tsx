"use client";

import { useQuery } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { parseAsInteger, useQueryStates } from "nuqs";
import {
  EmptyView, EntityContainer, EntityHeader, EntityItem, EntityList,
  EntityPagination, ErrorView, LoadingView,
} from "@/components/entity-components";
import { PAGINATION } from "@/config/constants";
import { useTRPC } from "@/trpc/client";
import { executionDuration, ExecutionStatusLabel } from "./execution-status";
import { CancelExecution } from "./cancel-execution";
import { ExecutionStatus } from "@/generated/prisma/enums";

const params = {
  page: parseAsInteger.withDefault(PAGINATION.DEFAULT_PAGE),
  pageSize: parseAsInteger.withDefault(PAGINATION.MAX_PAGE_SIZE),
};

export function Executions() {
  const trpc = useTRPC();
  const [{ page, pageSize }, setParams] = useQueryStates(params);
  const executions = useQuery(trpc.executions.getMany.queryOptions({
    page: Math.max(1, page),
    pageSize: Math.max(PAGINATION.MIN_PAGE_SIZE, Math.min(pageSize, PAGINATION.MAX_PAGE_SIZE)),
  }, { refetchInterval: 5000 }));
  const result = executions.data;

  return (
    <EntityContainer
      header={<EntityHeader title="Executions" description="View your workflow execution history." />}
      pagination={result && <EntityPagination page={result.page} totalPages={result.totalPages}
        onPageChange={(nextPage) => void setParams({ page: nextPage })} />}
    >
      {!result && executions.isPending && <LoadingView message="Loading executions…" />}
      {!result && executions.isError && <ErrorView message="Could not load executions." />}
      {result && (
        <EntityList
          items={result.items}
          getKey={({ id }) => id}
          emptyView={<EmptyView message="No executions yet. Run a workflow to see it here." />}
          renderItem={(item) => (
            <div className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <EntityItem
                  href={`/executions/${item.id}`}
                  title={item.workflow.name}
                  subtitle={<>Started {formatDistanceToNow(item.startedAt, { addSuffix: true })}
                    {item.completedAt && <> · Took {executionDuration(item.startedAt, item.completedAt)}</>}
                  </>}
                  actions={<ExecutionStatusLabel status={item.status} />}
                />
              </div>
              {item.status === ExecutionStatus.RUNNING && (
                <CancelExecution id={item.id} name={item.workflow.name} />
              )}
            </div>
          )}
        />
      )}
    </EntityContainer>
  );
}
