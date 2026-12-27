import type { NodeExecutor } from "@/features/executions/types";

export const scheduleTriggerExecutor: NodeExecutor = ({ context, nodeId, step }) =>
  step.run(`schedule-trigger-${nodeId}`, () => context);
