"use client";

import { useInngestSubscription } from "@inngest/realtime/hooks";
import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";
import type { NodeStatus } from "@/components/react-flow/node-status-indicator";
import { fetchWorkflowStatusToken } from "../actions";

const StatusContext = createContext<ReadonlyMap<string, NodeStatus>>(new Map());

export function WorkflowNodeStatusProvider({
  workflowId,
  children,
}: {
  workflowId: string;
  children: ReactNode;
}) {
  const refreshToken = useCallback(() => fetchWorkflowStatusToken(workflowId), [workflowId]);
  const { data } = useInngestSubscription({ refreshToken, key: workflowId });
  const statuses = useMemo(() => {
    const result = new Map<string, NodeStatus>();
    for (const message of data) {
      if (message.kind === "data" && message.topic === "status") {
        result.set(message.data.nodeId, message.data.status);
      }
    }
    return result;
  }, [data]);

  return <StatusContext.Provider value={statuses}>{children}</StatusContext.Provider>;
}

export function useNodeStatus(nodeId: string): NodeStatus {
  return useContext(StatusContext).get(nodeId) ?? "initial";
}
