"use client";

import { useReactFlow, type Node, type NodeProps } from "@xyflow/react";
import { CalendarClockIcon } from "lucide-react";
import dynamic from "next/dynamic";
import { memo, useState } from "react";
import { useNodeStatus } from "@/features/executions/components/workflow-node-status";
import { BaseTriggerNode } from "../base-trigger-node";
import type { ScheduleValues } from "./schema";

const ScheduleTriggerDialog = dynamic(() => import("./dialog").then((module) => module.ScheduleTriggerDialog));

export const ScheduleTriggerNode = memo(function ScheduleTriggerNode(props: NodeProps<Node<Partial<ScheduleValues>>>) {
  const [open, setOpen] = useState(false);
  const { setNodes } = useReactFlow();
  const status = useNodeStatus(props.id);
  const { frequency, time, timeZone, weekday } = props.data;
  const openSettings = () => setOpen(true);

  function save(values: ScheduleValues) {
    setNodes((nodes) => nodes.map((node) =>
      node.id === props.id ? { ...node, data: { ...node.data, ...values } } : node,
    ));
    setOpen(false);
  }

  return (
    <>
      {open && <ScheduleTriggerDialog defaults={props.data} onClose={() => setOpen(false)} onSave={save} />}
      <BaseTriggerNode
        {...props}
        icon={CalendarClockIcon}
        name="Schedule Trigger"
        description={time && timeZone ? `${frequency === "weekly" ? weekday : "Daily"} at ${time} · ${timeZone}` : "Not configured"}
        status={status}
        onSettings={openSettings}
        onDoubleClick={openSettings}
      />
    </>
  );
});
