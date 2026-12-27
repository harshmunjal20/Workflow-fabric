"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { setFieldsSchema, type SetFieldsValues } from "./schema";

export function SetFieldsDialog({ defaults, onClose, onSave }: {
  defaults: Partial<SetFieldsValues>;
  onClose: () => void;
  onSave: (values: SetFieldsValues) => void;
}) {
  const { register, handleSubmit, watch, formState: { errors } } = useForm<SetFieldsValues>({
    resolver: zodResolver(setFieldsSchema),
    defaultValues: { variableName: defaults.variableName ?? "mapped", template: defaults.template ?? "" },
  });
  const variableName = watch("variableName") || "mapped";

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Set Fields</DialogTitle>
          <DialogDescription>Build an object for the next steps using values from earlier nodes.</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={handleSubmit(onSave)}>
          <div className="space-y-2">
            <Label htmlFor="set-fields-variable">Output variable</Label>
            <Input id="set-fields-variable" {...register("variableName")} aria-invalid={!!errors.variableName} />
            {errors.variableName && <p role="alert" className="text-sm text-destructive">{errors.variableName.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="set-fields-template">JSON object template</Label>
            <Textarea id="set-fields-template" rows={7} className="font-mono text-sm"
              placeholder={'{\n  "amount": {{json stripe.raw.amount}},\n  "source": "Stripe"\n}'}
              {...register("template")} aria-invalid={!!errors.template} />
            {errors.template && <p role="alert" className="text-sm text-destructive">{errors.template.message}</p>}
            <p className="text-sm text-muted-foreground">
              Use <code>{"{{json stripe.raw.amount}}"}</code> without quotes to keep the original value type.
              Later nodes can read it as <code>{`{{${variableName}.amount}}`}</code>.
            </p>
          </div>
          <DialogFooter><Button type="submit">Save</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
