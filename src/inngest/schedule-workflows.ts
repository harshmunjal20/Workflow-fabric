import { NonRetriableError } from "inngest";
import { findScheduledWorkflows } from "@/features/triggers/components/schedule-trigger/match";
import { NodeType } from "@/generated/prisma/enums";
import prisma from "@/lib/db";
import { inngest } from "./client";
import { workflowExecutionEvent } from "./send-workflow-execution";
import { cancelExpiredExecutions } from "@/features/executions/server/history";

export const scheduleWorkflows = inngest.createFunction(
  { id: "schedule-workflows" },
  { cron: "* * * * *" },
  async ({ event, step }) => {
    if (typeof event.ts !== "number" || !Number.isFinite(event.ts)) {
      throw new NonRetriableError("Scheduled event timestamp is missing or invalid.");
    }
    const scheduledAt = new Date(event.ts);
    const due = await step.run("find-due-workflows", async () => {
      await cancelExpiredExecutions();
      const nodes = await prisma.node.findMany({
        where: { type: NodeType.SCHEDULE_TRIGGER },
        select: { id: true, workflowId: true, data: true },
        orderBy: { id: "asc" },
      });
      return findScheduledWorkflows(nodes, scheduledAt);
    });

    for (let offset = 0; offset < due.length; offset += 100) {
      await step.sendEvent(`queue-scheduled-workflows-${offset}`, due.slice(offset, offset + 100).map((run) =>
        workflowExecutionEvent({
          workflowId: run.workflowId,
          triggerNodeId: run.nodeId,
          initialData: { schedule: { scheduledAt: scheduledAt.toISOString(), timeZone: run.timeZone } },
        }, JSON.stringify(["schedule-trigger", run.nodeId, run.localDate, run.time])),
      ));
    }
    return { queued: due.length };
  },
);
