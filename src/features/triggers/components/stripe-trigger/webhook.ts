import Stripe from "stripe";
import z from "zod";

const webhookSecrets = z.record(z.string().startsWith("whsec_"));

export function getStripeWebhookSecret(workflowId: string) {
  const configured = process.env.STRIPE_WEBHOOK_SECRETS;
  if (!configured) return undefined;
  const secrets = webhookSecrets.parse(JSON.parse(configured));
  return Object.hasOwn(secrets, workflowId) ? secrets[workflowId] : undefined;
}

export function verifyStripeWebhook(body: string, signature: string, secret: string) {
  return Stripe.webhooks.constructEvent(body, signature, secret);
}

export function stripeWorkflowData(event: Stripe.Event) {
  const object = event.data.object;
  const amount = "amount" in object && typeof object.amount === "number"
    ? object.amount
    : "amount_total" in object && typeof object.amount_total === "number"
      ? object.amount_total
      : undefined;
  const currency = "currency" in object && typeof object.currency === "string" ? object.currency : undefined;
  const customer = "customer" in object ? object.customer : undefined;
  const customerId = typeof customer === "string" ? customer : customer?.id;

  return {
    eventId: event.id,
    eventType: event.type,
    timestamp: event.created,
    livemode: event.livemode,
    amount,
    currency,
    customerId,
    raw: object,
  };
}
