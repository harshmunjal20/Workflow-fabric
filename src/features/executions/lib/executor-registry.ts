import { NodeType } from "@/generated/prisma/enums";
import { manualTriggerExecutor } from "@/features/triggers/components/manual-trigger/executor";
import { googleFormTriggerExecutor } from "@/features/triggers/components/google-form-trigger/executor";
import { stripeTriggerExecutor } from "@/features/triggers/components/stripe-trigger/executor";
import { webhookTriggerExecutor } from "@/features/triggers/components/webhook-trigger/executor";
import { scheduleTriggerExecutor } from "@/features/triggers/components/schedule-trigger/executor";
import { createAiTextExecutor } from "../components/ai-text/executor";
import { createWebhookMessageExecutor } from "../components/webhook-message/executor";
import { httpRequestExecutor } from "../components/http-request/executor";
import { setFieldsExecutor } from "../components/set-fields/executor";
import { googleSheetsExecutor } from "../components/google-sheets/executor";
import type { NodeExecutor } from "../types";

type ExecutionNodeType = Exclude<NodeType, typeof NodeType.FILTER | typeof NodeType.IF_ELSE | typeof NodeType.LOOP>;

const executors: Record<ExecutionNodeType, NodeExecutor> = {
  [NodeType.INITIAL]: manualTriggerExecutor,
  [NodeType.MANUAL_TRIGGER]: manualTriggerExecutor,
  [NodeType.HTTP_REQUEST]: httpRequestExecutor,
  [NodeType.SET_FIELDS]: setFieldsExecutor,
  [NodeType.GOOGLE_SHEETS]: googleSheetsExecutor,
  [NodeType.GOOGLE_FORM_TRIGGER]: googleFormTriggerExecutor,
  [NodeType.STRIPE_TRIGGER]: stripeTriggerExecutor,
  [NodeType.WEBHOOK_TRIGGER]: webhookTriggerExecutor,
  [NodeType.SCHEDULE_TRIGGER]: scheduleTriggerExecutor,
  [NodeType.GEMINI]: createAiTextExecutor(NodeType.GEMINI),
  [NodeType.OPENAI]: createAiTextExecutor(NodeType.OPENAI),
  [NodeType.ANTHROPIC]: createAiTextExecutor(NodeType.ANTHROPIC),
  [NodeType.SARVAM]: createAiTextExecutor(NodeType.SARVAM),
  [NodeType.GROQ]: createAiTextExecutor(NodeType.GROQ),
  [NodeType.DISCORD]: createWebhookMessageExecutor(NodeType.DISCORD),
  [NodeType.SLACK]: createWebhookMessageExecutor(NodeType.SLACK),
};

export const getExecutor = (type: ExecutionNodeType): NodeExecutor => executors[type];
