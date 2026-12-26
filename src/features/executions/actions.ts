"use server";

import { getSubscriptionToken } from "@inngest/realtime";
import { workflowStatusChannel } from "@/inngest/channels/workflow-status";
import { inngest } from "@/inngest/client";
import { requireAuth } from "@/lib/auth-utils";
import prisma from "@/lib/db";

export async function fetchWorkflowStatusToken(workflowId: string) {
  const session = await requireAuth();
  await prisma.workflow.findUniqueOrThrow({
    where: { id: workflowId, userId: session.user.id },
    select: { id: true },
  });

  return getSubscriptionToken(inngest, {
    channel: workflowStatusChannel(workflowId),
    topics: ["status"],
  });
}
