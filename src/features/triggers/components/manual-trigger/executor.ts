import type { NodeExecutor } from "@/features/executions/types";

export const manualTriggerExecutor: NodeExecutor = ({ nodeId, context, step }) =>
  step.run(`manual-trigger-${nodeId}`, () => context);
