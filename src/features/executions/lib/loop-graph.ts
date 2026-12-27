import { NodeType } from "@/generated/prisma/enums";

type GraphNode = { id: string; type?: string | null };
export type GraphEdge = { fromNodeId: string; toNodeId: string; fromOutput?: string | null };

export function indexConnections(connections: readonly GraphEdge[]) {
  const incoming = new Map<string, GraphEdge[]>();
  const outgoing = new Map<string, GraphEdge[]>();
  for (const edge of connections) {
    const inputs = incoming.get(edge.toNodeId);
    if (inputs) inputs.push(edge);
    else incoming.set(edge.toNodeId, [edge]);
    const outputs = outgoing.get(edge.fromNodeId);
    if (outputs) outputs.push(edge);
    else outgoing.set(edge.fromNodeId, [edge]);
  }
  return { incoming, outgoing };
}

export function planLoopBodies<T extends GraphNode>(nodes: readonly T[], connections: readonly GraphEdge[]) {
  const { incoming, outgoing } = indexConnections(connections);
  const nodesById = new Map(nodes.map((node) => [node.id, node]));
  const bodies = new Map<string, T[]>();
  const bodyOwners = new Map<string, string>();

  for (const loop of nodes) {
    if (loop.type !== NodeType.LOOP) continue;
    const outputs = outgoing.get(loop.id) ?? [];
    if (outputs.some(({ fromOutput }) => fromOutput !== "each" && fromOutput !== "done")) {
      throw new Error("Connect Loop nodes using their Each Item or Done output.");
    }

    const pending = outputs.filter(({ fromOutput }) => fromOutput === "each").map(({ toNodeId }) => toNodeId);
    const bodyIds = new Set<string>();
    while (pending.length) {
      const id = pending.pop()!;
      if (id === loop.id) throw new Error("Loop steps cannot connect back to the Loop node.");
      if (bodyIds.has(id)) continue;
      const node = nodesById.get(id);
      if (!node) throw new Error("A Loop connection points to a missing node.");
      if (node.type === NodeType.LOOP) throw new Error("Nested Loop nodes are not supported. Connect another Loop to Done instead.");
      bodyIds.add(id);
      for (const edge of outgoing.get(id) ?? []) pending.push(edge.toNodeId);
    }

    for (const id of bodyIds) {
      if (bodyOwners.has(id) || (incoming.get(id) ?? []).some(({ fromNodeId, fromOutput }) =>
        !bodyIds.has(fromNodeId) && !(fromNodeId === loop.id && fromOutput === "each"),
      )) {
        throw new Error("Keep Each Item steps separate from Done and other paths.");
      }
      bodyOwners.set(id, loop.id);
    }
    bodies.set(loop.id, nodes.filter(({ id }) => bodyIds.has(id)));
  }

  return { bodies, bodyOwners, incoming };
}
