"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getStripeWebhookUrl } from "./actions";

export function StripeTriggerDialog({
  workflowId,
  onClose,
}: {
  workflowId: string;
  onClose: () => void;
}) {
  const [url, setUrl] = useState<string>();
  const [error, setError] = useState(false);

  useEffect(() => {
    let current = true;
    getStripeWebhookUrl(workflowId, window.location.origin)
      .then((result) => { if (current) setUrl(result); })
      .catch(() => { if (current) setError(true); });
    return () => { current = false; };
  }, [workflowId]);

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Stripe Event trigger</DialogTitle>
          <DialogDescription>Configure Stripe to send events to this workflow.</DialogDescription>
        </DialogHeader>
        {error && <p role="alert">Could not load the webhook URL.</p>}
        {!error && !url && <p role="status">Loading webhook URL…</p>}
        {url && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="stripe-webhook">Webhook URL</Label>
              <div className="flex gap-2">
                <Input id="stripe-webhook" value={url} readOnly />
                <Button type="button" variant="outline" onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(url);
                    toast.success("Webhook URL copied");
                  } catch {
                    toast.error("Could not copy webhook URL");
                  }
                }}>
                  Copy URL
                </Button>
              </div>
            </div>
            <ol className="list-inside list-decimal space-y-1 text-sm">
              <li>Save this workflow and add a webhook endpoint in Stripe using the URL above.</li>
              <li>Select the events to receive, such as <code>payment_intent.succeeded</code>.</li>
              <li>Set the endpoint signing secret for this workflow in <code>STRIPE_WEBHOOK_SECRETS</code> on the app server.</li>
            </ol>
            <p className="text-sm text-muted-foreground">
              Use <code>{"{{stripe.eventType}}"}</code> for the event type or
              {" "}<code>{"{{json stripe.raw}}"}</code> for the Stripe object.
              Payment events can also provide <code>stripe.amount</code>, <code>stripe.currency</code>,
              and <code>stripe.customerId</code>.
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
