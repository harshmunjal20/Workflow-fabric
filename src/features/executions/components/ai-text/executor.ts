import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { generateText } from "ai";
import { NonRetriableError } from "inngest";
import { decryptCredential } from "@/features/credentials/server/encryption";
import prisma from "@/lib/db";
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
  ({ data, nodeId, userId, context, step }) => step.run(`generate-text-${nodeId}`, async () => {
    const config = aiTextNodes[type];
    const parsed = aiTextNodeSchema.safeParse(data);
    if (!parsed.success) {
      throw new NonRetriableError(`${config.label} node: ${parsed.error.issues[0].message}`);
    }
    const { variableName, userPrompt, systemPrompt, credentialId } = parsed.data;
    let apiKey: string | undefined;
    if (credentialId) {
      const identity = { id: credentialId, userId, type };
      const credential = await prisma.credential.findUnique({
        where: identity,
        select: { encryptedValue: true },
      });
      if (!credential) {
        throw new NonRetriableError(`${config.label} node: The selected credential is unavailable.`);
      }
      try {
        apiKey = decryptCredential(credential.encryptedValue, identity);
      } catch {
        throw new NonRetriableError(`${config.label} node: Could not open the selected credential.`);
      }
    } else {
      apiKey = process.env[config.apiKey]?.trim();
    }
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
    });
    return { ...context, [variableName]: { text } };
  });
