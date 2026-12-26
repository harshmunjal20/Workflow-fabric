import { NonRetriableError } from "inngest";
import type { Connection, Node } from "@/generated/prisma/client";

export function sortWorkflowNodes(nodes: Node[], connections: Connection[]): Node[] {
  const nodesById = new Map(nodes.map((node) => [node.id, node]));
  const incoming = new Map(nodes.map((node) => [node.id, 0]));
  const outgoing = new Map<string, string[]>();

  for (const { fromNodeId, toNodeId } of connections) {
    if (!nodesById.has(fromNodeId) || !nodesById.has(toNodeId)) {
      throw new NonRetriableError("Workflow contains a connection to a missing node");
    }
    const targets = outgoing.get(fromNodeId) ?? [];
    targets.push(toNodeId);
    outgoing.set(fromNodeId, targets);
    incoming.set(toNodeId, incoming.get(toNodeId)! + 1);
  }

  const sorted = nodes.filter(({ id }) => incoming.get(id) === 0);
  for (let index = 0; index < sorted.length; index++) {
    for (const targetId of outgoing.get(sorted[index].id) ?? []) {
      const remaining = incoming.get(targetId)! - 1;
      incoming.set(targetId, remaining);
      if (remaining === 0) {
        sorted.push(nodesById.get(targetId)!);
      }
    }
  }

  if (sorted.length !== nodes.length) {
    throw new NonRetriableError("Workflow contains a cycle");
  }
  return sorted;
}
