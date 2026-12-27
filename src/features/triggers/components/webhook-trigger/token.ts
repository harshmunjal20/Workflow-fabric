import { createHmac, timingSafeEqual } from "node:crypto";

export function webhookTriggerToken(nodeId: string) {
  const secret = process.env.WEBHOOK_TRIGGER_SECRET?.trim() || process.env.BETTER_AUTH_SECRET?.trim();
  if (!secret) return undefined;
  return createHmac("sha256", secret).update(`workflow-webhook-trigger:v1:${nodeId}`).digest("hex");
}

export function verifyWebhookTriggerToken(expected: string, authorization: string | null) {
  const match = authorization?.match(/^Bearer ([a-f0-9]{64})$/i);
  return !!match && timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(match[1], "hex"));
}
