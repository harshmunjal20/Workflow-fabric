import { NodeType } from "@/generated/prisma/enums";
import { manualTriggerExecutor } from "@/features/triggers/components/manual-trigger/executor";
import { googleFormTriggerExecutor } from "@/features/triggers/components/google-form-trigger/executor";
import { stripeTriggerExecutor } from "@/features/triggers/components/stripe-trigger/executor";
import { createAiTextExecutor } from "../components/ai-text/executor";
import { httpRequestExecutor } from "../components/http-request/executor";
import type { NodeExecutor } from "../types";

const executors: Record<NodeType, NodeExecutor> = {
  [NodeType.INITIAL]: manualTriggerExecutor,
  [NodeType.MANUAL_TRIGGER]: manualTriggerExecutor,
  [NodeType.HTTP_REQUEST]: httpRequestExecutor,
  [NodeType.GOOGLE_FORM_TRIGGER]: googleFormTriggerExecutor,
  [NodeType.STRIPE_TRIGGER]: stripeTriggerExecutor,
  [NodeType.GEMINI]: createAiTextExecutor(NodeType.GEMINI),
  [NodeType.OPENAI]: createAiTextExecutor(NodeType.OPENAI),
  [NodeType.ANTHROPIC]: createAiTextExecutor(NodeType.ANTHROPIC),
};

export const getExecutor = (type: NodeType): NodeExecutor => executors[type];
