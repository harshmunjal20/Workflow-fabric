"use client";

import { useReactFlow, type Node, type NodeProps } from "@xyflow/react";
import { memo, useState } from "react";
import { BaseExecutionNode } from "../base-execution-node";
import { useNodeStatus } from "../workflow-node-status";
import { aiTextNodes, type AiTextNodeType } from "./config";
import dynamic from "next/dynamic";
import type { AiTextFormValues } from "./dialog";

const AiTextDialog = dynamic(() => import("./dialog").then((module) => module.AiTextDialog));

export const AiTextNode = memo(function AiTextNode(
  props: NodeProps<Node<Partial<AiTextFormValues>, AiTextNodeType>>,
) {
  const [open, setOpen] = useState(false);
  const { setNodes } = useReactFlow();
  const status = useNodeStatus(props.id);
  const config = aiTextNodes[props.type];
  const openSettings = () => setOpen(true);

  function save(values: AiTextFormValues) {
    setNodes((nodes) => nodes.map((node) =>
      node.id === props.id ? { ...node, data: { ...node.data, ...values } } : node,
    ));
    setOpen(false);
  }

  return (
    <>
      {open && (
        <AiTextDialog
          type={props.type}
          label={config.label}
          model={config.model}
          defaults={props.data}
          onClose={() => setOpen(false)}
          onSave={save}
        />
      )}
      <BaseExecutionNode
        {...props}
        icon={config.icon}
        name={config.label}
        description={props.data.userPrompt ? props.data.userPrompt.slice(0, 60) : "Not configured"}
        status={status}
        onSettings={openSettings}
        onDoubleClick={openSettings}
      />
    </>
  );
});
