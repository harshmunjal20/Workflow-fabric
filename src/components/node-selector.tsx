"use client";

import { createId } from "@paralleldrive/cuid2"; // because we use cuid() everywhere in models
import { useReactFlow } from "@xyflow/react";
import type { Node } from "@xyflow/react";
import {
   GlobeIcon,
   ListChecksIcon,
   MousePointerIcon,
   CreditCardIcon,
} from "lucide-react";

import { useCallback } from "react";
import { toast } from "sonner";
import { 
   Sheet,
   SheetContent,
   SheetDescription,
   SheetHeader,
   SheetTitle,
   SheetTrigger
} from "@/components/ui/sheet"; // like a sidebar not a drawer

import { NodeType } from "@/generated/prisma/enums";
import { aiTextNodes } from "@/features/executions/components/ai-text/config";
import { webhookMessageNodes } from "@/features/executions/components/webhook-message/config";
import { Separator} from "./ui/separator";
import { StringWithAggregatesFilter } from "@/generated/prisma/commonInputTypes";

export type NodeTypeOption = {
   type : NodeType,
   label : string,
   description : string,
   icon : React.ComponentType<{ className? : string }> | string, // {} is prop , we are going to switch between components and string depending on whatever we need
};

const triggerNodes: NodeTypeOption[] = [
   {
      type : NodeType.MANUAL_TRIGGER,
      label : "Trigger manually",
      description : "Runs the flow on clicking a button. Good for getting started quickly.",
      icon : MousePointerIcon
   },
   {
      type: NodeType.GOOGLE_FORM_TRIGGER,
      label: "Google Form",
      description: "Runs the workflow when a Google Form is submitted.",
      icon: ListChecksIcon,
   },
   {
      type: NodeType.STRIPE_TRIGGER,
      label: "Stripe Event",
      description: "Runs the workflow when a Stripe event arrives.",
      icon: CreditCardIcon,
   },
]

const executionNodes : NodeTypeOption[] = [
   {
      type : NodeType.HTTP_REQUEST,
      label : "HTTP request",
      description : "Makes an HTTP Request",
      icon : GlobeIcon
   },
   ...([NodeType.GEMINI, NodeType.OPENAI, NodeType.ANTHROPIC] as const).map((type) => ({
      type,
      ...aiTextNodes[type],
   })),
   ...([NodeType.DISCORD, NodeType.SLACK] as const).map((type) => ({
      type,
      ...webhookMessageNodes[type],
   })),
]

interface NodeSelectorProps {
   open : boolean,
   onOpenChange : (open : boolean) => void,
   children : React.ReactNode
};

export function NodeSelector({open, onOpenChange, children} : NodeSelectorProps) {
   const { setNodes, getNodes, screenToFlowPosition } = useReactFlow();

   const handleNodeSelect = useCallback((selection : NodeTypeOption) => {
      if (triggerNodes.some(({ type }) => type === selection.type)) {
         const nodes = getNodes();
         const hasTrigger = nodes.some(
            (node) => triggerNodes.some(({ type }) => type === node.type)
         );

         if (hasTrigger) {
            toast.error("Only one trigger is allowed per workflow.");
            return;
         }
      }

      setNodes((nodes : Node[]) => {
         const hasInitialTrigger = nodes.some(
            (node) => node.type == NodeType.INITIAL,
         );

         const centerX = window.innerWidth / 2;
         const centerY = window.innerHeight / 2;
         
         // we have to convert to flow position and we will be using random bcoz we can't have single center as the location of putting the node
         const flowPosition = screenToFlowPosition({
            x : centerX + (Math.random() - 0.5) * 200,
            y : centerY + (Math.random() - 0.5) * 200
         });

         const newNode = {
            id : createId(),
            data : {},
            position : flowPosition,
            type : selection.type
         }

         onOpenChange(false); // close the node selector
         
         if (hasInitialTrigger && triggerNodes.some(({ type }) => type === selection.type)) {
            return [...nodes.filter((node) => node.type !== NodeType.INITIAL), newNode];
         }
         return [...nodes, newNode];
      });

   }, [setNodes, getNodes, onOpenChange, screenToFlowPosition]);

   return (
      <Sheet open = {open} onOpenChange = {onOpenChange} >
         <SheetTrigger asChild>
            {children}
         </SheetTrigger>

         <SheetContent side = "right" className= "w-full sm:max-w-md overflow-y-auto ">
            <SheetHeader>
               <SheetTitle>What triggers this workflow?</SheetTitle>
               <SheetDescription>
                  A trigger is a step that starts your workflow.
               </SheetDescription>
            </SheetHeader>

            <div>
               {triggerNodes.map((nodeType) => {
                  const Icon = nodeType.icon;

                  return (
                     <div
                        key = {nodeType.type}
                        className= "w-full justify-start h-auto py-5 px-4 rounded-none cursor-pointer border-l-2 border-transparent hover:border-l-primary "
                        onClick = {()=> handleNodeSelect(nodeType)}
                     >
                        <div className= "flex items-center gap-6 w-full overflow-hidden">
                           {typeof Icon === "string" ? (
                              <img 
                                 src = {Icon}
                                 alt = {nodeType.label}
                                 className= "size-5 object-contain rounded-sm"
                              />
                           ) : (
                              <Icon className= "size-5" />
                           )}
                           <div className="flex flex-col items-start text-left">
                              <span className="font-medium text-sm">
                                 {nodeType.label}
                              </span>

                              <span className= "text-xs text-muted-foreground ">
                                 {nodeType.description}
                              </span>
                           </div>
                        </div>
                     </div>
                  )
               })}
            </div>
            
            <Separator />
            <div>
               {executionNodes.map((nodeType) => {
                  const Icon = nodeType.icon;

                  return (
                     <div
                        key = {nodeType.type}
                        className= "w-full justify-start h-auto py-5 px-4 rounded-none cursor-pointer border-l-2 border-transparent hover:border-l-primary "
                        onClick = {() => handleNodeSelect(nodeType)}
                     >
                        <div className= "flex items-center gap-6 w-full overflow-hidden">
                           {typeof Icon === "string" ? (
                              <img 
                                 src = {Icon}
                                 alt = {nodeType.label}
                                 className= "size-5 object-contain rounded-sm"
                              />
                           ) : (
                              <Icon className= "size-5" />
                           )}
                           <div className="flex flex-col items-start text-left">
                              <span className="font-medium text-sm">
                                 {nodeType.label}
                              </span>

                              <span className= "text-xs text-muted-foreground ">
                                 {nodeType.description}
                              </span>
                           </div>
                        </div>
                     </div>
                  )
               })}
            </div>
         </SheetContent>

      </Sheet>
   )
}
