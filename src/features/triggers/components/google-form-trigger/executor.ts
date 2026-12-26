import type { NodeExecutor } from "@/features/executions/types";

export const googleFormTriggerExecutor: NodeExecutor = ({ context, nodeId, step }) =>
  step.run(`google-form-trigger-${nodeId}`, () => context);
