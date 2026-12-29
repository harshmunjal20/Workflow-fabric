import type { Prisma } from "@/generated/prisma/client";
import { ExecutionStatus } from "@/generated/prisma/enums";
import prisma from "@/lib/db";
import type { WorkflowContext } from "../types";
import { geminiErrors } from "../components/ai-text/gemini-errors";
import { inngest } from "@/inngest/client";

const maximumRuntimeMs = 24 * 60 * 60 * 1000;

export function isExpiredExecution(run: { status: ExecutionStatus; startedAt: Date }) {
  return run.status === ExecutionStatus.RUNNING && Date.now() - run.startedAt.getTime() >= maximumRuntimeMs;
}

export async function cancelExpiredExecutions(userId?: string) {
  const now = new Date();
  const expired = await prisma.execution.updateManyAndReturn({
    where: {
      status: ExecutionStatus.RUNNING,
      startedAt: { lte: new Date(now.getTime() - maximumRuntimeMs) },
      ...(userId !== undefined ? { workflow: { userId } } : {}),
    },
    data: {
      status: ExecutionStatus.CANCELLED,
      completedAt: now,
      stopReason: "Automatically cancelled after reaching the 24-hour runtime limit.",
    },
    select: { inngestEventId: true },
  });
  if (!expired.length) return;
  console.info("Automatically cancelled expired executions", expired.length);
  for (let offset = 0; offset < expired.length; offset += 5) {
    try {
      await inngest.send(expired.slice(offset, offset + 5).map(({ inngestEventId }) => ({
        name: "workflows/cancel",
        data: { eventId: inngestEventId },
      })));
    } catch {
      // The execution status guard also stops later invocations.
      console.warn("Could not notify Inngest of expired executions");
    }
  }
}

export function startExecution(workflowId: string, inngestEventId: string) {
  return prisma.execution.upsert({
    where: { inngestEventId, workflowId },
    create: { workflowId, inngestEventId },
    update: {},
    select: { status: true },
  });
}

export async function completeExecution(
  workflowId: string, inngestEventId: string, output: WorkflowContext, stopReason: string | null = null,
) {
  await prisma.execution.updateMany({
    where: { workflowId, inngestEventId, status: ExecutionStatus.RUNNING },
    data: { status: ExecutionStatus.SUCCESS, completedAt: new Date(), output: output as Prisma.InputJsonObject, stopReason },
  });
}

export async function failExecution(
  workflowId: string,
  inngestEventId: string,
  { message, stack, name }: { message?: string; stack?: string; name?: string },
) {
  // Inngest can wrap a failed step and change its error name.
  const promptError = /^(Sarvam|Gemini|Groq|OpenAI|Anthropic) node: Invalid prompt template(?: on line \d+)?\./.test(message ?? "");
  const error = message && (name === "NonRetriableError" || promptError || Object.values(geminiErrors).includes(message))
    ? message.replace(/https?:\/\/[^\s]+/gi, "[URL hidden]").slice(0, 500)
    : "The workflow failed. Check the execution trace in Inngest for more detail.";
  const errorStack = stack?.split("\n").filter((line) => /^\s+at\s/.test(line))
    .slice(0, 12).join("\n").replace(/https?:\/\/[^\s]+/gi, "[URL hidden]").slice(0, 4000);

  await prisma.execution.updateMany({
    where: { workflowId, inngestEventId, status: ExecutionStatus.RUNNING },
    data: { status: ExecutionStatus.FAILED, completedAt: new Date(), error, errorStack },
  });
}
