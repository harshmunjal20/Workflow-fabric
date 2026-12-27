import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { createGroq } from "@ai-sdk/groq";
import { generateText } from "ai";
import { NonRetriableError } from "inngest";
import { createSarvam } from "sarvam-ai-sdk";
import { resolveCredential } from "@/features/credentials/server/resolve";
import { renderWorkflowTemplate } from "../../lib/workflow-templates";
import type { NodeExecutor } from "../../types";
import { aiTextNodes, type AiTextNodeType } from "./config";
import { aiTextNodeSchema } from "./schema";

const providers = {
  GEMINI: (apiKey: string) => createGoogleGenerativeAI({ apiKey })(aiTextNodes.GEMINI.model),
  OPENAI: (apiKey: string) => createOpenAI({ apiKey })(aiTextNodes.OPENAI.model),
  ANTHROPIC: (apiKey: string) => createAnthropic({ apiKey })(aiTextNodes.ANTHROPIC.model),
  SARVAM: (apiKey: string) => createSarvam({ apiKey })(aiTextNodes.SARVAM.model),
  GROQ: (apiKey: string) => createGroq({ apiKey })(aiTextNodes.GROQ.model),
};

export const createAiTextExecutor = (type: AiTextNodeType): NodeExecutor =>
  ({ data, nodeId, userId, context, step }) => step.run(`generate-text-${nodeId}`, async () => {
    const config = aiTextNodes[type];
    const parsed = aiTextNodeSchema.safeParse(data);
    if (!parsed.success) {
      throw new NonRetriableError(`${config.label} node: ${parsed.error.issues[0].message}`);
    }
    const { variableName, userPrompt, systemPrompt, credentialId } = parsed.data;
    const apiKey = credentialId
      ? await resolveCredential({ id: credentialId, userId, type }, config.label)
      : process.env[config.apiKey]?.trim();
    if (!apiKey) {
      throw new NonRetriableError(`${config.label} node: Select a saved credential or set ${config.apiKey} on the app server.`);
    }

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
      maxOutputTokens: type === "SARVAM" || type === "GROQ" ? 2048 : undefined,
    });
    return { ...context, [variableName]: { text } };
  });
