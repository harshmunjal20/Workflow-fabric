import { NextResponse, type NextRequest } from "next/server";
import z from "zod";
import { hasGoogleFormWebhookToken } from "@/features/triggers/components/google-form-trigger/webhook";
import { NodeType } from "@/generated/prisma/enums";
import { sendWorkflowExecution } from "@/inngest/send-workflow-execution";
import prisma from "@/lib/db";

const submission = z.object({
  formId: z.string().min(1),
  formTitle: z.string(),
  responseId: z.string().min(1),
  timestamp: z.string().datetime({ offset: true }),
  respondentEmail: z.string().nullish(),
  responses: z.record(z.unknown()),
});

export async function POST(request: NextRequest) {
  const workflowId = request.nextUrl.searchParams.get("workflowId");
  if (!workflowId) return NextResponse.json({ error: "Missing workflowId" }, { status: 400 });
  if (!hasGoogleFormWebhookToken(workflowId, request.headers.get("authorization"))) {
    return NextResponse.json({ error: "Invalid webhook token" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const result = submission.safeParse(body);
  if (!result.success) {
    return NextResponse.json({ error: "Invalid Google Form submission" }, { status: 400 });
  }

  try {
    const trigger = await prisma.node.findFirst({
      where: { workflowId, type: NodeType.GOOGLE_FORM_TRIGGER },
      select: { id: true },
    });
    if (!trigger) {
      return NextResponse.json({ error: "Google Form trigger not found" }, { status: 404 });
    }

    const { formId, responseId } = result.data;
    await sendWorkflowExecution(
      { workflowId, initialData: { googleForm: { ...result.data, raw: body } } },
      JSON.stringify(["google-form", workflowId, formId, responseId]),
    );
    return NextResponse.json({ success: true }, { status: 202 });
  } catch (error) {
    console.error("Could not queue Google Form submission", error);
    return NextResponse.json({ error: "Could not queue workflow" }, { status: 500 });
  }
}
