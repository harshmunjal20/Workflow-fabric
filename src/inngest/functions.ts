import { NonRetriableError } from "inngest";
import { inngest } from "./client";
import prisma from "@/lib/db";
import { sortWorkflowNodes } from "./utils";
import { getExecutor } from "@/features/executions/lib/executor-registry";
import type { WorkflowContext } from "@/features/executions/types";
import { workflowStatusChannel } from "./channels/workflow-status";
import { ExecutionStatus } from "@/generated/prisma/enums";
import { completeExecution, failExecution, startExecution } from "@/features/executions/server/history";

export const executeWorkflow = inngest.createFunction(
  {
    id: "execute-workflow",
    onFailure: async ({ event, step }) => {
      const { event: original, error } = event.data;
      const workflowId = original.data.workflowId;
      if (!original.id || typeof workflowId !== "string" || !workflowId) return;
      const eventId = original.id;
      await step.run("execution-failed", () => failExecution(workflowId, eventId, error));
    },
  },
  { event: "workflows/execute.workflow" },
  async ({ event, step, publish, logger }) => {
    const { workflowId } = event.data;
    const eventId = event.id;
    if (typeof workflowId !== "string" || !workflowId || !eventId) {
      throw new NonRetriableError("Workflow ID or event ID is missing");
    }

    const execution = await step.run("execution-started", () => startExecution(workflowId, eventId));
    if (execution.status !== ExecutionStatus.RUNNING) return { workflowId };

    const { nodes, userId } = await step.run("prepare-workflow-with-owner", async () => {
      const workflow = await prisma.workflow.findUniqueOrThrow({
        where: { id: workflowId },
        include: { nodes: true, connections: true },
      });
      return { nodes: sortWorkflowNodes(workflow.nodes, workflow.connections), userId: workflow.userId };
    });

    const statusChannel = workflowStatusChannel(workflowId);
    const publishStatus = (nodeId: string, status: "loading" | "success" | "error") =>
      step.run(`status-${nodeId}-${status}`, async () => {
        try {
          await publish(statusChannel.status({ nodeId, status }));
        } catch (error) {
          logger.warn("Could not publish workflow node status", { nodeId, status, error });
        }
      });

    let context: WorkflowContext = event.data.initialData ?? {};
    for (const node of nodes) {
      await publishStatus(node.id, "loading");
      try {
        context = await getExecutor(node.type)({
          data: node.data as Record<string, unknown>,
          nodeId: node.id,
          userId,
          context,
          step,
        });
      } catch (error) {
        await publishStatus(node.id, "error");
        throw error;
      }
      await publishStatus(node.id, "success");
    }

    await step.run("execution-succeeded", () => completeExecution(workflowId, eventId, context));
    return { workflowId, result: context };
  },
);

// export const execute = inngest.createFunction(
//   { id: "execute-ai"},
//   { event: "execute/ai" }, // They are just the names execute/ai and id : execute-ai
//   async ({ event, step }) => {
//    await step.sleep("pretend", "5s"); // pretend is the name of step

//    // step.ai.wrap essentially allowing inngest to manage that ai operation as part of its durable workflow
//    const {steps : geminiSteps } = await step.ai.wrap( // await step.ai.wrap means Run this ai-operation as an inngest step
//       "gemini-generate-text", // The first argument is the step's identifier/name within the Inngest workflow.
//       generateText, // function which we are wrapping ie. generate text from ai library
//       { // The third argument is the options object passed to generateText
//          model : google("gemini-3.5-flash-lite"),
//          system : "You are a helpful Ai Assistant.", // → system instruction for the model.
//          prompt : "What is 2 + 2?"
//       } // These are the arguments/options passed to generateText.
//    );

//    const {steps : sarvamSteps} = await step.ai.wrap( // await step.ai.wrap means Run this ai-operation as an inngest step
//       "sarvam-generate-text", // The first argument is the step's identifier/name within the Inngest workflow.
//       generateText, // function which we are wrapping ie. generate text from ai library
//       { // The third argument is the options object passed to generateText
//          model : sarvam("sarvam-105b-conversations"),
//          system : "You are a helpful Ai Assistant.", // → system instruction for the model.
//          prompt : "What is 2 + 2?"
//       } // These are the arguments/options passed to generateText.
//    );

//    const {steps : openaisteps} = await step.ai.wrap(
//       "OpenAI-genrate-text",
//       generateText,
//       {
//          model : groq("openai/gpt-oss-120b"),
//          system : "You are a helpful Ai Assistant",
//          prompt : "What is 2 + 2"
//       }
//    );

//    return {
//       geminiSteps, 
//       sarvamSteps,
//       openaisteps
//    };
//   }
// );
