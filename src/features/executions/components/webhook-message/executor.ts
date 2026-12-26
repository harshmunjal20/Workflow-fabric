import { NonRetriableError } from "inngest";
import { resolveCredential } from "@/features/credentials/server/resolve";
import { parseMessageWebhookUrl } from "../../lib/message-webhook-url";
import { renderWorkflowTemplate } from "../../lib/workflow-templates";
import type { NodeExecutor } from "../../types";
import { webhookMessageNodes, type WebhookMessageType } from "./config";
import { webhookMessageSchema } from "./schema";

export const createWebhookMessageExecutor = (type: WebhookMessageType): NodeExecutor =>
  ({ data, nodeId, userId, context, step }) => step.run(`send-message-${nodeId}`, async () => {
    const { label } = webhookMessageNodes[type];
    const parsed = webhookMessageSchema.safeParse(data);
    if (!parsed.success) {
      throw new NonRetriableError(`${label} node: ${parsed.error.issues[0].message}`);
    }
    const { content, credentialId, username, variableName } = parsed.data;
    let message: string;
    let displayName: string | undefined;
    try {
      message = renderWorkflowTemplate(content, context);
      displayName = type === "DISCORD" && username
        ? renderWorkflowTemplate(username, context).trim()
        : undefined;
    } catch {
      throw new NonRetriableError(`${label} node: Invalid message or username template.`);
    }
    if (!message.trim()) {
      throw new NonRetriableError(`${label} node: The rendered message is empty.`);
    }
    if (type === "DISCORD") {
      message = message.slice(0, 2000).replace(/[\uD800-\uDBFF]$/, "");
      if (displayName && displayName.length > 80) {
        throw new NonRetriableError("Discord node: The rendered username exceeds 80 characters.");
      }
    }

    const secret = await resolveCredential({ id: credentialId, userId, type }, label);
    const webhook = parseMessageWebhookUrl(type, secret);
    if (!webhook) throw new NonRetriableError(`${label} node: The stored webhook URL is invalid.`);

    let response: Response;
    try {
      response = await fetch(webhook.url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [webhook.messageField]: message, username: displayName || undefined }),
        redirect: "error",
        signal: AbortSignal.timeout(10_000),
      });
    } catch {
      throw new Error(`${label} node: Could not reach the webhook.`);
    }
    if (!response.ok) {
      const error = `${label} node: Webhook returned HTTP ${response.status}.`;
      if (response.status >= 400 && response.status < 500 && response.status !== 429) {
        throw new NonRetriableError(error);
      }
      throw new Error(error);
    }

    return { ...context, [variableName]: { messageContent: message } };
  });
