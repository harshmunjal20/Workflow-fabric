"use client";

import type { NodeProps } from "@xyflow/react";
import { useParams } from "next/navigation";
import { memo, useState } from "react";
import { useNodeStatus } from "@/features/executions/components/workflow-node-status";
import { BaseTriggerNode } from "../base-trigger-node";
import dynamic from "next/dynamic";

const GoogleFormTriggerDialog = dynamic(() => import("./dialog").then((module) => module.GoogleFormTriggerDialog));

export const GoogleFormTriggerNode = memo(function GoogleFormTriggerNode(props: NodeProps) {
  const { workflowId } = useParams<{ workflowId: string }>();
  const [open, setOpen] = useState(false);
  const status = useNodeStatus(props.id);
  const openSettings = () => setOpen(true);

  return (
    <>
      {open && <GoogleFormTriggerDialog workflowId={workflowId} onClose={() => setOpen(false)} />}
      <BaseTriggerNode
        {...props}
        icon="/logos/googleform.svg"
        name="Google Form"
        description="When a form response is submitted"
        status={status}
        onSettings={openSettings}
        onDoubleClick={openSettings}
      />
    </>
  );
});
