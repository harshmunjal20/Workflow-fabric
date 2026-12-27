"use client";

import { Position, useReactFlow, type Node, type NodeProps } from "@xyflow/react";
import { GitBranchIcon } from "lucide-react";
import dynamic from "next/dynamic";
import { memo, useState } from "react";
import { BaseHandle } from "@/components/react-flow/base-handle";
import { BaseExecutionNode } from "../base-execution-node";
import { filterOperatorLabels, type FilterValues } from "../filter/schema";
import { useNodeStatus } from "../workflow-node-status";

const ConditionDialog = dynamic(() => import("../filter/dialog").then((module) => module.FilterDialog));

const branchHandles = (
  <>
    <BaseHandle id="true" type="source" position={Position.Right} style={{ top: "28%" }} aria-label="True output" />
    <span className="pointer-events-none absolute left-full top-[28%] ml-2 -translate-y-1/2 text-xs text-muted-foreground">
      True
    </span>
    <BaseHandle id="false" type="source" position={Position.Right} style={{ top: "72%" }} aria-label="False output" />
    <span className="pointer-events-none absolute left-full top-[72%] ml-2 -translate-y-1/2 text-xs text-muted-foreground">
      False
    </span>
  </>
);

export const IfElseNode = memo(function IfElseNode(props: NodeProps<Node<Partial<FilterValues>>>) {
  const [open, setOpen] = useState(false);
  const { setNodes } = useReactFlow();
  const status = useNodeStatus(props.id);
  const { field, operator } = props.data;
  const openSettings = () => setOpen(true);

  function save(values: FilterValues) {
    setNodes((nodes) => nodes.map((node) =>
      node.id === props.id ? { ...node, data: { ...node.data, ...values } } : node,
    ));
    setOpen(false);
  }

  return (
    <>
      {open && <ConditionDialog title="If/Else" defaults={props.data} onClose={() => setOpen(false)} onSave={save} />}
      <BaseExecutionNode
        {...props}
        icon={GitBranchIcon}
        name="If/Else"
        description={field && operator ? `${field} ${filterOperatorLabels[operator]}` : "Not configured"}
        sourceHandles={branchHandles}
        status={status}
        onSettings={openSettings}
        onDoubleClick={openSettings}
      />
    </>
  );
});
