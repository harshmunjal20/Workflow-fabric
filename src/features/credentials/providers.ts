import { aiTextNodes } from "@/features/executions/components/ai-text/config";
import { webhookMessageNodes } from "@/features/executions/components/webhook-message/config";
import type { CredentialType } from "@/generated/prisma/enums";

export const credentialProviders = {
  ...aiTextNodes,
  ...webhookMessageNodes,
  GOOGLE_SHEETS: { label: "Google Sheets", icon: "/logos/google-sheets.svg" },
};

export function isWebhookCredential(type: CredentialType) {
  return type === "DISCORD" || type === "SLACK";
}
