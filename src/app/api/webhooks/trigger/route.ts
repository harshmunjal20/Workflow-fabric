import { NextResponse, type NextRequest } from "next/server";
import { verifyWebhookTriggerToken, webhookTriggerToken } from "@/features/triggers/components/webhook-trigger/token";
import { NodeType } from "@/generated/prisma/enums";
import { sendWorkflowExecution } from "@/inngest/send-workflow-execution";
import prisma from "@/lib/db";

const maximumBytes = 128 * 1024;

async function readJson(request: NextRequest): Promise<
  { body: unknown } | { error: string; status: number }
> {
  if (Number(request.headers.get("content-length")) > maximumBytes) {
    return { error: "JSON payload exceeds 128 KiB.", status: 413 };
  }
  if (!request.body) return { error: "Send a JSON payload.", status: 400 };

  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let byteLength = 0;
  let text = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      byteLength += value.byteLength;
      if (byteLength > maximumBytes) {
        await reader.cancel().catch(() => {});
        return { error: "JSON payload exceeds 128 KiB.", status: 413 };
      }
      text += decoder.decode(value, { stream: true });
    }
    return { body: JSON.parse(text + decoder.decode()) };
  } catch {
    return { error: "Send a valid JSON payload.", status: 400 };
  } finally {
    reader.releaseLock();
  }
}

export async function POST(request: NextRequest) {
  const nodeId = request.nextUrl.searchParams.get("nodeId");
  if (!nodeId || nodeId.length > 128) {
    return NextResponse.json({ error: "A valid nodeId is required." }, { status: 400 });
  }
  const token = webhookTriggerToken(nodeId);
  if (!token) return NextResponse.json({ error: "Webhook Trigger is unavailable." }, { status: 503 });
  if (!verifyWebhookTriggerToken(token, request.headers.get("authorization"))) {
    return NextResponse.json({ error: "Invalid webhook token." }, { status: 401 });
  }
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return NextResponse.json({ error: "Use Content-Type: application/json." }, { status: 415 });
  }

  const key = request.headers.get("idempotency-key");
  if (key !== null && !/^[A-Za-z0-9._:-]{1,128}$/.test(key)) {
    return NextResponse.json({ error: "Invalid Idempotency-Key." }, { status: 400 });
  }
  const result = await readJson(request);
  if ("error" in result) return NextResponse.json({ error: result.error }, { status: result.status });

  try {
    const node = await prisma.node.findUnique({
      where: { id: nodeId, type: NodeType.WEBHOOK_TRIGGER },
      select: { workflowId: true },
    });
    if (!node) return NextResponse.json({ error: "Webhook Trigger not found." }, { status: 404 });

    await sendWorkflowExecution(
      { workflowId: node.workflowId, initialData: { webhook: { body: result.body } } },
      key === null ? undefined : JSON.stringify(["webhook-trigger", nodeId, key]),
    );
    return NextResponse.json({ success: true }, { status: 202 });
  } catch {
    return NextResponse.json({ error: "Could not queue the workflow." }, { status: 503 });
  }
}
