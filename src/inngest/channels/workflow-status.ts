import { channel, topic } from "@inngest/realtime";
import type { NodeStatus } from "@/components/react-flow/node-status-indicator";

export const workflowStatusChannel = channel(
  (workflowId: string) => `workflow-status:${workflowId}`,
).addTopic(
  topic("status").type<{ nodeId: string; status: Exclude<NodeStatus, "initial"> }>(),
);
