"use client";

import { useReactFlow, type Node, type NodeProps } from "@xyflow/react";
import { memo, useState } from "react";
import { BaseExecutionNode } from "../base-execution-node";
import { useNodeStatus } from "../workflow-node-status";
import { webhookMessageNodes, type WebhookMessageType } from "./config";
import dynamic from "next/dynamic";

const WebhookMessageDialog = dynamic(() => import("./dialog").then((module) => module.WebhookMessageDialog));
import type { WebhookMessageValues } from "./schema";

export const WebhookMessageNode = memo(function WebhookMessageNode(
  props: NodeProps<Node<Partial<WebhookMessageValues>, WebhookMessageType>>,
) {
  const [open, setOpen] = useState(false);
  const { setNodes } = useReactFlow();
  const status = useNodeStatus(props.id);
  const config = webhookMessageNodes[props.type];
  const openSettings = () => setOpen(true);

  function save(values: WebhookMessageValues) {
    setNodes((nodes) => nodes.map((node) =>
      node.id === props.id ? { ...node, data: { ...node.data, ...values } } : node,
    ));
    setOpen(false);
  }

  return (
    <>
      {open && (
        <WebhookMessageDialog type={props.type} defaults={props.data}
          onClose={() => setOpen(false)} onSave={save} />
      )}
      <BaseExecutionNode
        {...props}
        icon={config.icon}
        name={config.label}
        description={props.data.content?.slice(0, 60) || "Not configured"}
        status={status}
        onSettings={openSettings}
        onDoubleClick={openSettings}
      />
    </>
  );
});
