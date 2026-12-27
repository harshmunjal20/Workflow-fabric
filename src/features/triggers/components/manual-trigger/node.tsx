import { NodeProps } from "@xyflow/react";
import { memo , useState} from "react";
import { MousePointerIcon } from "lucide-react";
import { BaseTriggerNode } from "../base-trigger-node";
import dynamic from "next/dynamic";

const ManualTriggerDialog = dynamic(() => import("./dialog").then((module) => module.ManualTriggerDialog));
import { useNodeStatus } from "@/features/executions/components/workflow-node-status";

// This will be not be having settings, It will have a simple onClick event, 
export const ManualTriggerNode = memo((props : NodeProps) => {
   const [dialogOpen, setDialogOpen] = useState(false);
   const nodeStatus = useNodeStatus(props.id);
   const handleOpenSettings = () => {
      setDialogOpen(true);
   }

   return (
      <>
         {dialogOpen && <ManualTriggerDialog open={dialogOpen} onOpenChange={setDialogOpen} />}
         <BaseTriggerNode
            {...props}
            icon = {MousePointerIcon}
            name = "When clicking on 'Execute Workflow'"
            status = {nodeStatus}
            onSettings = {handleOpenSettings} 
            onDoubleClick = {handleOpenSettings}
         />
      </>
   )
})
