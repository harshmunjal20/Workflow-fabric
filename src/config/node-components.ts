import { NodeType } from "@/generated/prisma/enums";
import type { NodeTypes } from "@xyflow/react";
import { InitialNode } from "@/components/initial-node";
import { HttpRequestNode } from "@/features/executions/components/http-request/node";
import { ManualTriggerNode } from "@/features/triggers/components/manual-trigger/node";
import { GoogleFormTriggerNode } from "@/features/triggers/components/google-form-trigger/node";
import { StripeTriggerNode } from "@/features/triggers/components/stripe-trigger/node";
import { WebhookTriggerNode } from "@/features/triggers/components/webhook-trigger/node";
import { ScheduleTriggerNode } from "@/features/triggers/components/schedule-trigger/node";
import { AiTextNode } from "@/features/executions/components/ai-text/node";
import { WebhookMessageNode } from "@/features/executions/components/webhook-message/node";
import { SetFieldsNode } from "@/features/executions/components/set-fields/node";
import { FilterNode } from "@/features/executions/components/filter/node";
import { IfElseNode } from "@/features/executions/components/if-else/node";
import { LoopNode } from "@/features/executions/components/loop/node";
import { GoogleSheetsNode } from "@/features/executions/components/google-sheets/node";

export const NodeComponents = {
   [NodeType.INITIAL] : InitialNode,
   [NodeType.HTTP_REQUEST] : HttpRequestNode,
   [NodeType.SET_FIELDS]: SetFieldsNode,
   [NodeType.FILTER]: FilterNode,
   [NodeType.IF_ELSE]: IfElseNode,
   [NodeType.LOOP]: LoopNode,
   [NodeType.GOOGLE_SHEETS]: GoogleSheetsNode,
   [NodeType.MANUAL_TRIGGER] : ManualTriggerNode,
   [NodeType.GOOGLE_FORM_TRIGGER]: GoogleFormTriggerNode,
   [NodeType.STRIPE_TRIGGER]: StripeTriggerNode,
   [NodeType.WEBHOOK_TRIGGER]: WebhookTriggerNode,
   [NodeType.SCHEDULE_TRIGGER]: ScheduleTriggerNode,
   [NodeType.GEMINI]: AiTextNode,
   [NodeType.OPENAI]: AiTextNode,
   [NodeType.ANTHROPIC]: AiTextNode,
   [NodeType.SARVAM]: AiTextNode,
   [NodeType.GROQ]: AiTextNode,
   [NodeType.DISCORD]: WebhookMessageNode,
   [NodeType.SLACK]: WebhookMessageNode,

} as const satisfies NodeTypes // as const makes the properties readonly for TypeScript.
// satisfies NodeTypes : checks that this object meets react flow's requirements

export type RegisterNodeType = keyof typeof NodeComponents
