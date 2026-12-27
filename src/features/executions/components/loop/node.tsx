"use client";

import { Position, useReactFlow, type Node, type NodeProps } from "@xyflow/react";
import { RepeatIcon } from "lucide-react";
import dynamic from "next/dynamic";
import { memo, useState } from "react";
import { BaseHandle } from "@/components/react-flow/base-handle";
import { BaseExecutionNode } from "../base-execution-node";
import { useNodeStatus } from "../workflow-node-status";
import type { LoopValues } from "./schema";

const LoopDialog = dynamic(() => import("./dialog").then((module) => module.LoopDialog));

const loopHandles = (
  <>
    <BaseHandle id="each" type="source" position={Position.Right} style={{ top: "28%" }} aria-label="Each Item output" />
    <span className="pointer-events-none absolute left-full top-[28%] ml-2 -translate-y-1/2 whitespace-nowrap text-xs text-muted-foreground">
      Each Item
    </span>
    <BaseHandle id="done" type="source" position={Position.Right} style={{ top: "72%" }} aria-label="Done output" />
    <span className="pointer-events-none absolute left-full top-[72%] ml-2 -translate-y-1/2 text-xs text-muted-foreground">
      Done
    </span>
  </>
);

export const LoopNode = memo(function LoopNode(props: NodeProps<Node<Partial<LoopValues>>>) {
  const [open, setOpen] = useState(false);
  const { setNodes } = useReactFlow();
  const status = useNodeStatus(props.id);
  const openSettings = () => setOpen(true);

  function save(values: LoopValues) {
    setNodes((nodes) => nodes.map((node) =>
      node.id === props.id ? { ...node, data: { ...node.data, ...values } } : node,
    ));
    setOpen(false);
  }

  return (
    <>
      {open && <LoopDialog defaults={props.data} onClose={() => setOpen(false)} onSave={save} />}
      <BaseExecutionNode
        {...props}
        icon={RepeatIcon}
        name="Loop / For Each"
        description={props.data.field || "Not configured"}
        sourceHandles={loopHandles}
        status={status}
        onSettings={openSettings}
        onDoubleClick={openSettings}
      />
    </>
  );
});
