"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getGoogleFormSetup } from "./actions";

type Setup = Awaited<ReturnType<typeof getGoogleFormSetup>>;

export function GoogleFormTriggerDialog({
  workflowId,
  onClose,
}: {
  workflowId: string;
  onClose: () => void;
}) {
  const [setup, setSetup] = useState<Setup>();

  useEffect(() => {
    let current = true;
    getGoogleFormSetup(workflowId, window.location.origin)
      .then((result) => { if (current) setSetup(result); })
      .catch(() => { if (current) setSetup({ error: "Could not load the webhook settings." }); });
    return () => { current = false; };
  }, [workflowId]);

  async function copy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} copied`);
    } catch {
      toast.error(`Could not copy ${label.toLowerCase()}`);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Google Form trigger</DialogTitle>
          <DialogDescription>Send form submissions to this workflow with Google Apps Script.</DialogDescription>
        </DialogHeader>
        {!setup && <p role="status">Loading webhook settings…</p>}
        {setup?.error && <p role="alert">{setup.error}</p>}
        {setup?.url && setup.script && (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="google-form-webhook">Webhook URL</Label>
              <div className="flex gap-2">
                <Input id="google-form-webhook" value={setup.url} readOnly />
                <Button type="button" variant="outline" onClick={() => copy(setup.url, "Webhook URL")}>
                  Copy URL
                </Button>
              </div>
            </div>
            <ol className="list-inside list-decimal space-y-1 text-sm">
              <li>Open Apps Script from your Google Form.</li>
              <li>Paste and save the generated script.</li>
              <li>Add a trigger for <code>onFormSubmit</code> and select From form → On form submit.</li>
            </ol>
            <Button type="button" onClick={() => copy(setup.script, "Apps Script")}>Copy Apps Script</Button>
            <p className="text-sm text-muted-foreground">
              In later nodes, use <code>{"{{googleForm.respondentEmail}}"}</code> for the email
              or <code>{"{{json googleForm.responses}}"}</code> for all answers.
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
