"use server";

import { NodeType } from "@/generated/prisma/enums";
import { requireAuth } from "@/lib/auth-utils";
import prisma from "@/lib/db";
import { generateGoogleFormScript } from "./script";
import { googleFormWebhookToken } from "./webhook";

export async function getGoogleFormSetup(workflowId: string, editorOrigin: string) {
  const session = await requireAuth();
  const trigger = await prisma.node.findFirst({
    where: { workflowId, type: NodeType.GOOGLE_FORM_TRIGGER, workflow: { userId: session.user.id } },
    select: { id: true },
  });
  if (!trigger) return { error: "Save the workflow with the Google Form trigger first." };

  const token = googleFormWebhookToken(workflowId);
  if (!token) return { error: "Set GOOGLE_FORM_WEBHOOK_SECRET on the app server." };

  const url = new URL(
    "/api/webhooks/google-form",
    process.env.NEXT_PUBLIC_APP_URL || process.env.NGROK_URL || editorOrigin,
  );
  url.searchParams.set("workflowId", workflowId);
  return { url: url.href, script: generateGoogleFormScript(url.href, token) };
}
