import { createHmac, timingSafeEqual } from "node:crypto";

export function googleFormWebhookToken(workflowId: string) {
  const secret = process.env.GOOGLE_FORM_WEBHOOK_SECRET;
  if (!secret) return undefined;
  return createHmac("sha256", secret).update(workflowId).digest("hex");
}

export function hasGoogleFormWebhookToken(workflowId: string, authorization: string | null) {
  const token = googleFormWebhookToken(workflowId);
  if (!token || !authorization?.startsWith("Bearer ")) return false;
  const actual = Buffer.from(authorization.slice(7));
  const expected = Buffer.from(token);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
