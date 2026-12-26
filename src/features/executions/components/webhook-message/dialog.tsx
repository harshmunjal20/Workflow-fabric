"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useTRPC } from "@/trpc/client";
import { webhookMessageNodes, type WebhookMessageType } from "./config";
import { webhookMessageSchema, type WebhookMessageValues } from "./schema";

export function WebhookMessageDialog({
  type, defaults, onClose, onSave,
}: {
  type: WebhookMessageType;
  defaults: Partial<WebhookMessageValues>;
  onClose: () => void;
  onSave: (values: WebhookMessageValues) => void;
}) {
  const trpc = useTRPC();
  const credentials = useQuery(trpc.credentials.getByType.queryOptions({ type }, {
    refetchOnWindowFocus: "always",
  }));
  const { register, watch, handleSubmit, formState: { errors } } = useForm<WebhookMessageValues>({
    resolver: zodResolver(webhookMessageSchema),
    defaultValues: {
      credentialId: defaults.credentialId ?? "",
      variableName: defaults.variableName ?? "",
      content: defaults.content ?? "",
      username: defaults.username ?? "",
    },
  });
  const selectedCredential = watch("credentialId");
  const variableName = watch("variableName") || "notification";
  const { label } = webhookMessageNodes[type];

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{label} message</DialogTitle>
          <DialogDescription>Send a templated message with a saved webhook.</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={handleSubmit(onSave)}>
          <div className="space-y-2">
            <Label htmlFor="message-webhook">Webhook credential</Label>
            <select id="message-webhook" className="h-9 w-full rounded-md border bg-background px-3 text-sm"
              {...register("credentialId")} value={selectedCredential} disabled={credentials.isPending || credentials.isError}>
              <option value="">Select a webhook</option>
              {selectedCredential && !credentials.data?.some(({ id }) => id === selectedCredential) && (
                <option value={selectedCredential}>Selected webhook unavailable</option>
              )}
              {credentials.data?.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </select>
            {errors.credentialId && <p role="alert" className="text-sm text-destructive">{errors.credentialId.message}</p>}
            {credentials.isError && <p role="alert" className="text-sm text-destructive">Could not load webhooks.</p>}
            <Link href={`/credentials/new?type=${type}`} target="_blank" rel="noopener noreferrer" className="text-sm underline">
              Add a {label} webhook
            </Link>
          </div>
          <div className="space-y-2">
            <Label htmlFor="message-content">Message</Label>
            <Textarea id="message-content" rows={5} placeholder="Summary: {{summary.text}}" {...register("content")} />
            {errors.content && <p role="alert" className="text-sm text-destructive">{errors.content.message}</p>}
          </div>
          {type === "DISCORD" && (
            <div className="space-y-2">
              <Label htmlFor="message-username">Bot username (optional)</Label>
              <Input id="message-username" {...register("username")} />
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="message-variable">Variable name</Label>
            <Input id="message-variable" placeholder="notification" {...register("variableName")} />
            {errors.variableName && <p role="alert" className="text-sm text-destructive">{errors.variableName.message}</p>}
            <p className="text-sm text-muted-foreground">
              Reference the sent message with <code>{`{{${variableName}.messageContent}}`}</code>.
            </p>
          </div>
          <DialogFooter><Button type="submit" disabled={credentials.isPending}>Save</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
