"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useForm } from "react-hook-form";
import type z from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useTRPC } from "@/trpc/client";
import type { AiTextNodeType } from "./config";
import { aiTextNodeSchema } from "./schema";

export type AiTextFormValues = z.infer<typeof aiTextNodeSchema>;

export function AiTextDialog({
  type, label, model, defaults, onClose, onSave,
}: {
  type: AiTextNodeType;
  label: string;
  model: string;
  defaults: Partial<AiTextFormValues>;
  onClose: () => void;
  onSave: (values: AiTextFormValues) => void;
}) {
  const trpc = useTRPC();
  const credentials = useQuery(trpc.credentials.getByType.queryOptions({ type }));
  const { register, watch, handleSubmit, formState: { errors } } = useForm<AiTextFormValues>({
    resolver: zodResolver(aiTextNodeSchema),
    defaultValues: {
      variableName: defaults.variableName ?? "",
      systemPrompt: defaults.systemPrompt ?? "",
      credentialId: defaults.credentialId ?? "",
      userPrompt: defaults.userPrompt ?? "",
    },
  });
  const variableName = watch("variableName") || "summary";
  const selectedCredential = watch("credentialId");

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{label} settings</DialogTitle>
          <DialogDescription>Generate text with {model}.</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={handleSubmit(onSave)}>
          <div className="space-y-2">
            <Label htmlFor="ai-output">Variable name</Label>
            <Input id="ai-output" placeholder="summary" aria-invalid={!!errors.variableName} {...register("variableName")} />
            {errors.variableName && <p role="alert" className="text-sm text-destructive">{errors.variableName.message}</p>}
            <p className="text-sm text-muted-foreground">
              Reference the result in later nodes with <code>{`{{${variableName}.text}}`}</code>.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="ai-credential">Credential</Label>
            <select id="ai-credential" className="h-9 w-full rounded-md border bg-background px-3 text-sm"
              {...register("credentialId")} value={selectedCredential ?? ""}
              disabled={credentials.isPending || credentials.isError}>
              <option value="">Server API key (if configured)</option>
              {selectedCredential && !credentials.data?.some(({ id }) => id === selectedCredential) && (
                <option value={selectedCredential}>Selected credential unavailable</option>
              )}
              {credentials.data?.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </select>
            {credentials.isError && <p role="alert" className="text-sm text-destructive">Could not load credentials.</p>}
            <Link href="/credentials/new" target="_blank" rel="noopener noreferrer" className="text-sm underline">
              Add a credential
            </Link>
          </div>
          <div className="space-y-2">
            <Label htmlFor="ai-system-prompt">System prompt (optional)</Label>
            <Textarea id="ai-system-prompt" aria-invalid={!!errors.systemPrompt} {...register("systemPrompt")} />
            {errors.systemPrompt && <p role="alert" className="text-sm text-destructive">{errors.systemPrompt.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="ai-user-prompt">User prompt</Label>
            <Textarea id="ai-user-prompt" rows={5} aria-invalid={!!errors.userPrompt} {...register("userPrompt")} />
            {errors.userPrompt && <p role="alert" className="text-sm text-destructive">{errors.userPrompt.message}</p>}
            <p className="text-sm text-muted-foreground">
              Both prompts accept workflow variables such as <code>{"{{json previous.httpResponse.data}}"}</code>.
            </p>
          </div>
          <DialogFooter><Button type="submit">Save</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
