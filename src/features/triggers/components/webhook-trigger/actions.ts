"use server";

import { NodeType } from "@/generated/prisma/enums";
import { requireAuth } from "@/lib/auth-utils";
import prisma from "@/lib/db";
import { webhookTriggerToken } from "./token";

export async function getWebhookTriggerSetup(nodeId: string, editorOrigin: string) {
  const session = await requireAuth();
  const node = await prisma.node.findUnique({
    where: { id: nodeId, type: NodeType.WEBHOOK_TRIGGER, workflow: { userId: session.user.id } },
    select: { id: true },
  });
  if (!node) return { error: "Save the workflow with this Webhook Trigger first." };

  const token = webhookTriggerToken(nodeId);
  if (!token) return { error: "Set WEBHOOK_TRIGGER_SECRET or BETTER_AUTH_SECRET on the app server." };

  const { NEXT_PUBLIC_APP_URL, NGROK_URL } = process.env;
  const url = new URL("/api/webhooks/trigger", NEXT_PUBLIC_APP_URL || NGROK_URL || editorOrigin);
  url.searchParams.set("nodeId", node.id);
  return { url: url.href, token };
}
