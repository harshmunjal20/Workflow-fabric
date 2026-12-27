"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { loopSchema, MAX_LOOP_ITEMS, type LoopValues } from "./schema";

export function LoopDialog({ defaults, onClose, onSave }: {
  defaults: Partial<LoopValues>;
  onClose: () => void;
  onSave: (values: LoopValues) => void;
}) {
  const { register, handleSubmit, formState: { errors } } = useForm<LoopValues>({
    resolver: zodResolver(loopSchema),
    defaultValues: { field: defaults.field ?? "", variableName: defaults.variableName ?? "loopResults" },
  });

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Loop / For Each</DialogTitle>
          <DialogDescription>
            Each Item runs once per array entry. Done runs once after the loop. Connect the two outputs to separate paths.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={handleSubmit(onSave)}>
          <div className="space-y-2">
            <Label htmlFor="loop-field">Array field path</Label>
            <Input id="loop-field" placeholder="orders.items" {...register("field")} aria-invalid={!!errors.field} />
            {errors.field && <p role="alert" className="text-sm text-destructive">{errors.field.message}</p>}
            <p className="text-sm text-muted-foreground">
              Up to {MAX_LOOP_ITEMS} items. Use <code>{"{{loop.item}}"}</code> for the current item or{" "}
              <code>{"{{loop.index}}"}</code> for its zero-based index.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="loop-variable">Results variable</Label>
            <Input id="loop-variable" placeholder="loopResults" {...register("variableName")} aria-invalid={!!errors.variableName} />
            {errors.variableName && <p role="alert" className="text-sm text-destructive">{errors.variableName.message}</p>}
            <p className="text-sm text-muted-foreground">
              A Done step can read the count with <code>{"{{loopResults.count}}"}</code> when using the default name.
            </p>
          </div>
          <DialogFooter><Button type="submit">Save</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
