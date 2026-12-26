"use client";

import type { NodeProps } from "@xyflow/react";
import { CreditCardIcon } from "lucide-react";
import { useParams } from "next/navigation";
import { memo, useState } from "react";
import { useNodeStatus } from "@/features/executions/components/workflow-node-status";
import { BaseTriggerNode } from "../base-trigger-node";
import { StripeTriggerDialog } from "./dialog";

export const StripeTriggerNode = memo(function StripeTriggerNode(props: NodeProps) {
  const { workflowId } = useParams<{ workflowId: string }>();
  const [open, setOpen] = useState(false);
  const status = useNodeStatus(props.id);
  const openSettings = () => setOpen(true);

  return (
    <>
      {open && <StripeTriggerDialog workflowId={workflowId} onClose={() => setOpen(false)} />}
      <BaseTriggerNode
        {...props}
        icon={CreditCardIcon}
        name="Stripe Event"
        description="When a Stripe event arrives"
        status={status}
        onSettings={openSettings}
        onDoubleClick={openSettings}
      />
    </>
  );
});
