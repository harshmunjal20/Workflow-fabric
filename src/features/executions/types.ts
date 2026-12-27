import type { GetStepTools, Inngest } from "inngest";

export type WorkflowContext = Record<string, unknown>;
export type WorkflowStep = Pick<GetStepTools<Inngest.Any>, "run">;

export type NodeExecutor = (params: {
  data: Record<string, unknown>;
  nodeId: string;
  userId: string;
  context: WorkflowContext;
  step: WorkflowStep;
}) => Promise<WorkflowContext>;
