import { NodeType } from "@/generated/prisma/enums";
import type { NodeTypes } from "@xyflow/react";
import { InitialNode } from "@/components/initial-node";
import { HttpRequestNode } from "@/features/executions/components/http-request/node";
import { ManualTriggerNode } from "@/features/triggers/components/manual-trigger/node";
import { GoogleFormTriggerNode } from "@/features/triggers/components/google-form-trigger/node";
import { StripeTriggerNode } from "@/features/triggers/components/stripe-trigger/node";
import { AiTextNode } from "@/features/executions/components/ai-text/node";
import { WebhookMessageNode } from "@/features/executions/components/webhook-message/node";

export const NodeComponents = {
   [NodeType.INITIAL] : InitialNode,
   [NodeType.HTTP_REQUEST] : HttpRequestNode,
   [NodeType.MANUAL_TRIGGER] : ManualTriggerNode,
   [NodeType.GOOGLE_FORM_TRIGGER]: GoogleFormTriggerNode,
   [NodeType.STRIPE_TRIGGER]: StripeTriggerNode,
   [NodeType.GEMINI]: AiTextNode,
   [NodeType.OPENAI]: AiTextNode,
   [NodeType.ANTHROPIC]: AiTextNode,
   [NodeType.DISCORD]: WebhookMessageNode,
   [NodeType.SLACK]: WebhookMessageNode,

} as const satisfies NodeTypes // as const makes the properties readonly for TypeScript.
// satisfies NodeTypes : checks that this object meets react flow's requirements

export type RegisterNodeType = keyof typeof NodeComponents
