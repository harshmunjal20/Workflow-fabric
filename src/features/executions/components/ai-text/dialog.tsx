"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type z from "zod";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { aiTextNodeSchema } from "./schema";

export type AiTextFormValues = z.infer<typeof aiTextNodeSchema>;

export function AiTextDialog({
  label, model, defaults, onClose, onSave,
}: {
  label: string;
  model: string;
  defaults: Partial<AiTextFormValues>;
  onClose: () => void;
  onSave: (values: AiTextFormValues) => void;
}) {
  const { register, watch, handleSubmit, formState: { errors } } = useForm<AiTextFormValues>({
    resolver: zodResolver(aiTextNodeSchema),
    defaultValues: {
      variableName: defaults.variableName ?? "",
      systemPrompt: defaults.systemPrompt ?? "",
      userPrompt: defaults.userPrompt ?? "",
    },
  });
  const variableName = watch("variableName") || "summary";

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
            <Label htmlFor="ai-system-prompt">System prompt (optional)</Label>
            <Textarea id="ai-system-prompt" {...register("systemPrompt")} />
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
