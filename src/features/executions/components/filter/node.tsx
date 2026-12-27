"use client";

import { useReactFlow, type Node, type NodeProps } from "@xyflow/react";
import { FilterIcon } from "lucide-react";
import dynamic from "next/dynamic";
import { memo, useState } from "react";
import { BaseExecutionNode } from "../base-execution-node";
import { useNodeStatus } from "../workflow-node-status";
import { filterOperatorLabels, type FilterValues } from "./schema";

const FilterDialog = dynamic(() => import("./dialog").then((module) => module.FilterDialog));

export const FilterNode = memo(function FilterNode(props: NodeProps<Node<Partial<FilterValues>>>) {
  const [open, setOpen] = useState(false);
  const { setNodes } = useReactFlow();
  const status = useNodeStatus(props.id);
  const openSettings = () => setOpen(true);
  const { field, operator } = props.data;

  function save(values: FilterValues) {
    setNodes((nodes) => nodes.map((node) =>
      node.id === props.id ? { ...node, data: { ...node.data, ...values } } : node,
    ));
    setOpen(false);
  }

  return (
    <>
      {open && <FilterDialog defaults={props.data} onClose={() => setOpen(false)} onSave={save} />}
      <BaseExecutionNode
        {...props}
        icon={FilterIcon}
        name="Filter"
        description={field && operator ? `${field} ${filterOperatorLabels[operator]}` : "Not configured"}
        status={status}
        onSettings={openSettings}
        onDoubleClick={openSettings}
      />
    </>
  );
});
