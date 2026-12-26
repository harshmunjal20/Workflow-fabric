import type { WorkflowContext } from "@/features/executions/types";
import { inngest } from "./client";

export const sendWorkflowExecution = (
  data: { workflowId: string; initialData?: WorkflowContext },
  eventId?: string,
) => inngest.send({ name: "workflows/execute.workflow", data, id: eventId });
