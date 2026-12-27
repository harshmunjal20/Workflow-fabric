"use client";

import type { NodeProps } from "@xyflow/react";
import { WebhookIcon } from "lucide-react";
import dynamic from "next/dynamic";
import { memo, useState } from "react";
import { useNodeStatus } from "@/features/executions/components/workflow-node-status";
import { BaseTriggerNode } from "../base-trigger-node";

const WebhookTriggerDialog = dynamic(() => import("./dialog").then((module) => module.WebhookTriggerDialog));

export const WebhookTriggerNode = memo(function WebhookTriggerNode(props: NodeProps) {
  const [open, setOpen] = useState(false);
  const status = useNodeStatus(props.id);
  const openSettings = () => setOpen(true);

  return (
    <>
      {open && <WebhookTriggerDialog nodeId={props.id} onClose={() => setOpen(false)} />}
      <BaseTriggerNode
        {...props}
        icon={WebhookIcon}
        name="Webhook Trigger"
        description="When a JSON request arrives"
        status={status}
        onSettings={openSettings}
        onDoubleClick={openSettings}
      />
    </>
  );
});
