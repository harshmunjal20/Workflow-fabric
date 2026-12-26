import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { generateText } from "ai";
import { NonRetriableError } from "inngest";
import { renderWorkflowTemplate } from "../../lib/workflow-templates";
import type { NodeExecutor } from "../../types";
import { aiTextNodes, type AiTextNodeType } from "./config";
import { aiTextNodeSchema } from "./schema";

const providers = {
  GEMINI: (apiKey: string) => createGoogleGenerativeAI({ apiKey })(aiTextNodes.GEMINI.model),
  OPENAI: (apiKey: string) => createOpenAI({ apiKey })(aiTextNodes.OPENAI.model),
  ANTHROPIC: (apiKey: string) => createAnthropic({ apiKey })(aiTextNodes.ANTHROPIC.model),
};

export const createAiTextExecutor = (type: AiTextNodeType): NodeExecutor =>
  ({ data, nodeId, context, step }) => step.run(`generate-text-${nodeId}`, async () => {
    const config = aiTextNodes[type];
    const parsed = aiTextNodeSchema.safeParse(data);
    if (!parsed.success) {
      throw new NonRetriableError(`${config.label} node: ${parsed.error.issues[0].message}`);
    }
    const apiKey = process.env[config.apiKey]?.trim();
    if (!apiKey) {
      throw new NonRetriableError(`${config.label} node: Set ${config.apiKey} on the app server.`);
    }

    const { variableName, userPrompt, systemPrompt } = parsed.data;
    let prompt: string;
    let system: string | undefined;
    try {
      prompt = renderWorkflowTemplate(userPrompt, context);
      system = systemPrompt ? renderWorkflowTemplate(systemPrompt, context) : undefined;
    } catch (error) {
      throw new NonRetriableError(`${config.label} node: Invalid prompt template.`, { cause: error });
    }
    if (!prompt.trim()) {
      throw new NonRetriableError(`${config.label} node: The rendered prompt is empty.`);
    }

    const { text } = await generateText({
      model: providers[type](apiKey),
      system: system || "You are a helpful assistant.",
      prompt,
      maxRetries: 0,
    });
    return { ...context, [variableName]: { text } };
  });
