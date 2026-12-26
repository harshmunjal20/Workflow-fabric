import type { NodeExecutor } from "@/features/executions/types";

export const stripeTriggerExecutor: NodeExecutor = ({ context, nodeId, step }) =>
  step.run(`stripe-trigger-${nodeId}`, () => context);
