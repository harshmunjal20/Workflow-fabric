"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getWebhookTriggerSetup } from "./actions";

type Setup = Awaited<ReturnType<typeof getWebhookTriggerSetup>>;

export function WebhookTriggerDialog({ nodeId, onClose }: { nodeId: string; onClose: () => void }) {
  const [setup, setSetup] = useState<Setup>();

  useEffect(() => {
    let current = true;
    getWebhookTriggerSetup(nodeId, window.location.origin)
      .then((result) => { if (current) setSetup(result); })
      .catch(() => { if (current) setSetup({ error: "Could not load the webhook settings." }); });
    return () => { current = false; };
  }, [nodeId]);

  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${label} copied`);
    } catch {
      toast.error(`Could not copy ${label.toLowerCase()}`);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Webhook Trigger</DialogTitle>
          <DialogDescription>Start this workflow with an authenticated JSON POST request.</DialogDescription>
        </DialogHeader>
        {!setup && <p role="status">Loading webhook settings…</p>}
        {setup?.error && <p role="alert">{setup.error}</p>}
        {setup?.url && setup.token && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="generic-webhook-url">Webhook URL</Label>
              <div className="flex gap-2">
                <Input id="generic-webhook-url" value={setup.url} readOnly />
                <Button type="button" variant="outline" onClick={() => void copy(setup.url, "Webhook URL")}>Copy URL</Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="generic-webhook-token">Bearer token</Label>
              <div className="flex gap-2">
                <Input id="generic-webhook-token" value={setup.token} type="password" readOnly />
                <Button type="button" variant="outline" onClick={() => void copy(setup.token, "Bearer token")}>Copy token</Button>
              </div>
            </div>
            <p className="text-sm text-muted-foreground">
              Send <code>Authorization: Bearer &lt;token&gt;</code> and <code>Content-Type: application/json</code>.
              Later nodes can read fields such as <code>{"{{webhook.body.name}}"}</code>.
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
