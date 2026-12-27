import type { NodeExecutor } from "@/features/executions/types";

export const webhookTriggerExecutor: NodeExecutor = ({ context, nodeId, step }) =>
  step.run(`webhook-trigger-${nodeId}`, () => context);
