import { NextResponse, type NextRequest } from "next/server";
import {
  getStripeWebhookSecret, stripeWorkflowData, verifyStripeWebhook,
} from "@/features/triggers/components/stripe-trigger/webhook";
import { NodeType } from "@/generated/prisma/enums";
import { sendWorkflowExecution } from "@/inngest/send-workflow-execution";
import prisma from "@/lib/db";

export async function POST(request: NextRequest) {
  const workflowId = request.nextUrl.searchParams.get("workflowId");
  const signature = request.headers.get("stripe-signature");
  if (!workflowId || !signature) {
    return NextResponse.json({ error: "Missing workflowId or Stripe signature" }, { status: 400 });
  }

  let secret: string | undefined;
  try {
    secret = getStripeWebhookSecret(workflowId);
  } catch {
    return NextResponse.json({ error: "Stripe webhook configuration is invalid" }, { status: 500 });
  }
  if (!secret) {
    return NextResponse.json({ error: "Stripe webhook is not configured" }, { status: 404 });
  }

  let event: ReturnType<typeof verifyStripeWebhook>;
  try {
    event = verifyStripeWebhook(await request.text(), signature, secret);
  } catch {
    return NextResponse.json({ error: "Invalid Stripe webhook signature or payload" }, { status: 400 });
  }

  try {
    const trigger = await prisma.node.findFirst({
      where: { workflowId, type: NodeType.STRIPE_TRIGGER },
      select: { id: true },
    });
    if (!trigger) {
      return NextResponse.json({ error: "Stripe trigger not found" }, { status: 404 });
    }

    await sendWorkflowExecution(
      { workflowId, initialData: { stripe: stripeWorkflowData(event) } },
      JSON.stringify(["stripe", workflowId, event.id]),
    );
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Could not queue Stripe webhook event", error);
    return NextResponse.json({ error: "Could not queue workflow" }, { status: 500 });
  }
}
