import { createId } from "@paralleldrive/cuid2";
import type { WorkflowContext } from "@/features/executions/types";
import { inngest } from "./client";

type WorkflowExecutionData = { workflowId: string; initialData?: WorkflowContext; triggerNodeId?: string };

export const workflowExecutionEvent = (
  data: WorkflowExecutionData,
  eventId: string = createId(),
) => ({ name: "workflows/execute.workflow", data, id: eventId });

export const sendWorkflowExecution = (data: WorkflowExecutionData, eventId?: string) =>
  inngest.send(workflowExecutionEvent(data, eventId));
