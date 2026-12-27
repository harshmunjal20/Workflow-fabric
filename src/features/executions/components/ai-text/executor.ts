import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { createGroq } from "@ai-sdk/groq";
import { APICallError, generateText, RetryError } from "ai";
import { NonRetriableError } from "inngest";
import { createSarvam } from "sarvam-ai-sdk";
import { resolveCredential } from "@/features/credentials/server/resolve";
import { renderWorkflowTemplate } from "../../lib/workflow-templates";
import type { NodeExecutor } from "../../types";
import { aiTextNodes, type AiTextNodeType } from "./config";
import { aiTextNodeSchema } from "./schema";
import { geminiErrors } from "./gemini-errors";

async function generateGeminiText(apiKey: string, system: string, prompt: string) {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  // Bound both attempts, including any delay requested by the provider.
  const deadline = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new Error("Gemini timeout"));
    }, 30_000);
  });
  try {
    return await Promise.race([
      generateText({
        model: providers.GEMINI(apiKey), system, prompt,
        abortSignal: controller.signal, maxRetries: 1,
      }),
      deadline,
    ]);
  } catch (error) {
    const cause = RetryError.isInstance(error) ? error.lastError : error;
    const status = APICallError.isInstance(cause) ? cause.statusCode : undefined;
    if (controller.signal.aborted) throw new NonRetriableError(geminiErrors.timeout);
    if (status === 503) throw new NonRetriableError(geminiErrors.busy);
    if (status === 429) throw new NonRetriableError(geminiErrors.quota);
    if (status === 401 || status === 403) throw new NonRetriableError(geminiErrors.access);
    throw new NonRetriableError(geminiErrors.failed);
  } finally {
    clearTimeout(timer);
  }
}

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

    const instruction = system || "You are a helpful assistant.";
    if (type === "GEMINI") {
      const { text } = await generateGeminiText(apiKey, instruction, prompt);
      return { ...context, [variableName]: { text } };
    }
    const { text } = await generateText({
      model: providers[type](apiKey),
      system: instruction,
      prompt,
      maxRetries: 0,
      maxOutputTokens: type === "SARVAM" || type === "GROQ" ? 2048 : undefined,
    });
    return { ...context, [variableName]: { text } };
  });
