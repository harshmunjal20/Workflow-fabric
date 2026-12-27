import { NonRetriableError } from "inngest";
import { evaluateCondition, evaluateFilter } from "@/features/executions/components/filter/decision";
import { getLoopInput } from "@/features/executions/components/loop/input";
import { getExecutor } from "@/features/executions/lib/executor-registry";
import { planLoopBodies, type GraphEdge } from "@/features/executions/lib/loop-graph";
import type { WorkflowContext, WorkflowStep } from "@/features/executions/types";
import type { Node } from "@/generated/prisma/client";
import { NodeType } from "@/generated/prisma/enums";

type RunNode = Pick<Node, "id" | "type" | "data">;
type Output = "true" | "false" | "each" | "done" | null;
type Status = "loading" | "success" | "error" | "skipped";
type GraphResult = { context: WorkflowContext; stopReason: string | null };

function scopeStep(step: WorkflowStep, prefix: string): WorkflowStep {
  return {
    run: (options, handler, ...input) => step.run(
      typeof options === "string" ? `${prefix}:${options}` : { ...options, id: `${prefix}:${options.id}` },
      handler,
      ...input,
    ),
  };
}

export async function runWorkflowGraph({
  nodes, connections, userId, initialData, step, publishStatus,
}: {
  nodes: RunNode[];
  connections: GraphEdge[];
  userId: string;
  initialData: WorkflowContext;
  step: WorkflowStep;
  publishStatus: (nodeId: string, status: Status) => Promise<void>;
}): Promise<GraphResult> {
  const { bodies, bodyOwners, incoming } = (() => {
    try {
      return planLoopBodies(nodes, connections);
    } catch (error) {
      throw new NonRetriableError(error instanceof Error ? error.message : "Invalid loop connections.");
    }
  })();
  const outerNodes = nodes.filter(({ id }) => !bodyOwners.has(id));
  let plannedSteps = outerNodes.length * 3 + 4;

  async function runNodes(
    sequence: RunNode[],
    initialContext: WorkflowContext,
    steps: WorkflowStep,
    activeOutputs: Map<string, Output>,
  ): Promise<GraphResult> {
    let context = initialContext;
    for (const node of sequence) {
      const inputs = incoming.get(node.id);
      if (inputs && !inputs.some(({ fromNodeId, fromOutput }) => {
        const output = activeOutputs.get(fromNodeId);
        return output !== undefined && (output === null || output === fromOutput);
      })) {
        await publishStatus(node.id, "skipped");
        for (const child of bodies.get(node.id) ?? []) await publishStatus(child.id, "skipped");
        continue;
      }

      await publishStatus(node.id, "loading");
      let output: Output = null;
      let stopReason: string | null = null;
      try {
        const data = node.data as Record<string, unknown>;
        if (node.type === NodeType.FILTER) {
          stopReason = await steps.run(`filter-${node.id}`, () => evaluateFilter(data, context));
        } else if (node.type === NodeType.IF_ELSE) {
          output = await steps.run(`if-else-${node.id}`, () =>
            evaluateCondition(data, context, "If/Else") === null ? "true" as const : "false" as const,
          );
        } else if (node.type === NodeType.LOOP) {
          const body = bodies.get(node.id) ?? [];
          if (!body.length) throw new NonRetriableError("Connect at least one step to the Loop’s Each Item output.");
          const { items, variableName } = getLoopInput(data, context);
          plannedSteps += Math.max(1, items.length) * body.length * 3;
          if (plannedSteps > 900) {
            throw new NonRetriableError("Loop: This run has too many steps. Use fewer items or fewer steps per item.");
          }

          if (!items.length) {
            for (const child of body) await publishStatus(child.id, "skipped");
          }
          const results = [];
          for (const [index, item] of items.entries()) {
            const itemContext = { ...context, loop: { item, index, count: items.length } };
            const result = await runNodes(
              body, itemContext, scopeStep(steps, `loop-${node.id}-${index}`), new Map([[node.id, "each"]]),
            );
            const changed = Object.fromEntries(Object.entries(result.context).filter(([key, value]) =>
              key !== "loop" && (!Object.hasOwn(context, key) || context[key] !== value) &&
              // A replayed step may deserialize unchanged objects to new references.
              JSON.stringify(context[key]) !== JSON.stringify(value),
            ));
            results.push({ item, index, output: changed, stopReason: result.stopReason });
          }
          context = { ...context, [variableName]: { count: items.length, items: results } };
          output = "done";
        } else {
          context = await getExecutor(node.type)({ data, nodeId: node.id, userId, context, step: steps });
        }
      } catch (error) {
        await publishStatus(node.id, "error");
        throw error;
      }
      await publishStatus(node.id, "success");
      activeOutputs.set(node.id, output);
      if (stopReason) return { context, stopReason };
    }
    return { context, stopReason: null };
  }

  return runNodes(outerNodes, initialData, step, new Map());
}
