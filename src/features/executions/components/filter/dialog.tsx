"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { filterOperatorLabels, filterOperators, filterSchema, type FilterValues } from "./schema";

export function FilterDialog({ defaults, onClose, onSave, title = "Filter" }: {
  defaults: Partial<FilterValues>;
  onClose: () => void;
  onSave: (values: FilterValues) => void;
  title?: "Filter" | "If/Else";
}) {
  const { register, handleSubmit, watch, formState: { errors } } = useForm<FilterValues>({
    resolver: zodResolver(filterSchema),
    defaultValues: { field: defaults.field ?? "", operator: defaults.operator ?? "equals", value: defaults.value ?? "" },
  });
  const operator = watch("operator");

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {title === "If/Else"
              ? "Follow the True output when the condition matches, or the False output otherwise."
              : "Continue only if this condition passes. Otherwise, stop the run here."}
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={handleSubmit(onSave)}>
          <div className="space-y-2">
            <Label htmlFor="filter-field">Field path</Label>
            <Input id="filter-field" placeholder="mapped.amount" {...register("field")} aria-invalid={!!errors.field} />
            {errors.field && <p role="alert" className="text-sm text-destructive">{errors.field.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="filter-operator">Condition</Label>
            <select id="filter-operator" className="h-9 w-full rounded-md border bg-background px-3 text-sm"
              {...register("operator")}>
              {filterOperators.map((option) => <option key={option} value={option}>{filterOperatorLabels[option]}</option>)}
            </select>
          </div>
          {operator !== "exists" && (
            <div className="space-y-2">
              <Label htmlFor="filter-value">Compare with</Label>
              <Input id="filter-value" placeholder="5000" {...register("value")} aria-invalid={!!errors.value} />
              {errors.value && <p role="alert" className="text-sm text-destructive">{errors.value.message}</p>}
              <p className="text-sm text-muted-foreground">
                Numbers, booleans, and null keep their type. Use quotes to compare them as text.
              </p>
            </div>
          )}
          <DialogFooter><Button type="submit">Save</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
