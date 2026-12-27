"use client";

import { type Node, type NodeProps, useReactFlow } from "@xyflow/react";
import { GlobeIcon } from "lucide-react";
import { memo, useState } from "react";
import { BaseExecutionNode } from "../base-execution-node";
import dynamic from "next/dynamic";
import type { HttpRequestFormValues } from "./dialog";

const HttpRequestDialog = dynamic(() => import("./dialog").then((module) => module.HttpRequestDialog));
import { useNodeStatus } from "../workflow-node-status";

type HttpRequestNodeData = {
   variableName?: string;
   endpoint? : string;
   method? : "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
   body? : string;
}

type HttpRequestNodeType = Node<HttpRequestNodeData>

export const HttpRequestNode = memo((props : NodeProps<HttpRequestNodeType>) => {
   const [dialogOpen, setDialogOpen] = useState(false);
   const nodeData = props.data;
   const description = nodeData?.endpoint ? `${nodeData.method || "GET"} : \n ${nodeData.endpoint}` : "Not Configured";

   const nodeStatus = useNodeStatus(props.id);
   const handleOpenSettings = () => {
      setDialogOpen(true)
   };
   const { setNodes } = useReactFlow();
   
   const handleSubmit = (values : HttpRequestFormValues) => {
      setNodes((nodes) => {
         return nodes.map((node) => {
            if (node.id === props.id) {
               return {
                  ...node,
                  data : {
                     ...node.data,
                     ...values
                  }
               }
            }

            return node;
         })
      })
   }

   return (
      <>
         {dialogOpen && <HttpRequestDialog
            open = {dialogOpen} 
            onOpenChange = {setDialogOpen} 
            onSubmit = {handleSubmit}
            defaultValues = {nodeData}
         />}
         <BaseExecutionNode
            {...props}
            id = {props.id}
            icon = {GlobeIcon}
            name = "Http Request"
            status = {nodeStatus}
            description = {description}
            onSettings = {handleOpenSettings}
            onDoubleClick = {handleOpenSettings}
         />
      </>
   )

});

HttpRequestNode.displayName = "HttpRequestNode";
