"use server";

import { requireAuth } from "@/lib/auth-utils";

export async function getStripeWebhookUrl(workflowId: string, editorOrigin: string) {
  await requireAuth();
  const { NEXT_PUBLIC_APP_URL, NGROK_URL } = process.env;
  const url = new URL("/api/webhooks/stripe", NEXT_PUBLIC_APP_URL || NGROK_URL || editorOrigin);
  url.searchParams.set("workflowId", workflowId);
  return url.href;
}
