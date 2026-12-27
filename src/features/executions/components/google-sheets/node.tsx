"use client";

import { useReactFlow, type Node, type NodeProps } from "@xyflow/react";
import dynamic from "next/dynamic";
import { memo, useState } from "react";
import { BaseExecutionNode } from "../base-execution-node";
import { useNodeStatus } from "../workflow-node-status";
import type { GoogleSheetsValues } from "./schema";

const GoogleSheetsDialog = dynamic(() => import("./dialog").then((module) => module.GoogleSheetsDialog));

export const GoogleSheetsNode = memo(function GoogleSheetsNode(props: NodeProps<Node<Partial<GoogleSheetsValues>>>) {
  const [open, setOpen] = useState(false);
  const { setNodes } = useReactFlow();
  const status = useNodeStatus(props.id);
  const openSettings = () => setOpen(true);

  function save(values: GoogleSheetsValues) {
    setNodes((nodes) => nodes.map((node) =>
      node.id === props.id ? { ...node, data: { ...node.data, ...values } } : node,
    ));
    setOpen(false);
  }

  return (
    <>
      {open && <GoogleSheetsDialog defaults={props.data} onClose={() => setOpen(false)} onSave={save} />}
      <BaseExecutionNode {...props} icon="/logos/google-sheets.svg" name="Google Sheets"
        description={props.data.range ? `Append row · ${props.data.range}` : "Not configured"}
        status={status} onSettings={openSettings} onDoubleClick={openSettings} />
    </>
  );
});
