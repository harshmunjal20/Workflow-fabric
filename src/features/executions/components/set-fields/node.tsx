"use client";

import { useReactFlow, type Node, type NodeProps } from "@xyflow/react";
import { ListFilterIcon } from "lucide-react";
import dynamic from "next/dynamic";
import { memo, useState } from "react";
import { BaseExecutionNode } from "../base-execution-node";
import { useNodeStatus } from "../workflow-node-status";
import type { SetFieldsValues } from "./schema";

const SetFieldsDialog = dynamic(() => import("./dialog").then((module) => module.SetFieldsDialog));

export const SetFieldsNode = memo(function SetFieldsNode(props: NodeProps<Node<Partial<SetFieldsValues>>>) {
  const [open, setOpen] = useState(false);
  const { setNodes } = useReactFlow();
  const status = useNodeStatus(props.id);
  const openSettings = () => setOpen(true);

  function save(values: SetFieldsValues) {
    setNodes((nodes) => nodes.map((node) =>
      node.id === props.id ? { ...node, data: { ...node.data, ...values } } : node,
    ));
    setOpen(false);
  }

  return (
    <>
      {open && <SetFieldsDialog defaults={props.data} onClose={() => setOpen(false)} onSave={save} />}
      <BaseExecutionNode
        {...props}
        icon={ListFilterIcon}
        name="Set Fields"
        description={props.data.variableName ? `Output: ${props.data.variableName}` : "Not configured"}
        status={status}
        onSettings={openSettings}
        onDoubleClick={openSettings}
      />
    </>
  );
});
