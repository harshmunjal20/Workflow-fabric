"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useTRPC } from "@/trpc/client";
import { googleSheetsSchema, type GoogleSheetsValues } from "./schema";

export function GoogleSheetsDialog({ defaults, onClose, onSave }: {
  defaults: Partial<GoogleSheetsValues>;
  onClose: () => void;
  onSave: (values: GoogleSheetsValues) => void;
}) {
  const trpc = useTRPC();
  const credentials = useQuery(trpc.credentials.getByType.queryOptions({ type: "GOOGLE_SHEETS" }, {
    refetchOnWindowFocus: "always",
  }));
  const { register, watch, handleSubmit, formState: { errors } } = useForm<GoogleSheetsValues>({
    resolver: zodResolver(googleSheetsSchema),
    defaultValues: {
      credentialId: defaults.credentialId ?? "",
      spreadsheet: defaults.spreadsheet ?? "",
      range: defaults.range ?? "Sheet1!A1",
      row: defaults.row ?? "",
      variableName: defaults.variableName ?? "sheets",
    },
  });
  const selectedCredential = watch("credentialId");
  const variableName = watch("variableName") || "sheets";

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Google Sheets · Append Row</DialogTitle>
          <DialogDescription>Add a row to a spreadsheet shared with your service account.</DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={handleSubmit(onSave)}>
          <div className="space-y-2">
            <Label htmlFor="sheets-credential">Service account</Label>
            <select id="sheets-credential" className="h-9 w-full rounded-md border bg-background px-3 text-sm"
              {...register("credentialId")} value={selectedCredential} disabled={credentials.isPending || credentials.isError}>
              <option value="">Select a credential</option>
              {selectedCredential && !credentials.data?.some(({ id }) => id === selectedCredential) && (
                <option value={selectedCredential}>Selected credential unavailable</option>
              )}
              {credentials.data?.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
            </select>
            {errors.credentialId && <p role="alert" className="text-sm text-destructive">{errors.credentialId.message}</p>}
            {credentials.isError && <p role="alert" className="text-sm text-destructive">Could not load credentials.</p>}
            <Link href="/credentials/new?type=GOOGLE_SHEETS" target="_blank" rel="noopener noreferrer" className="text-sm underline">
              Add a Google Sheets credential
            </Link>
          </div>
          <div className="space-y-2">
            <Label htmlFor="sheets-spreadsheet">Spreadsheet URL or ID</Label>
            <Input id="sheets-spreadsheet" {...register("spreadsheet")} />
            {errors.spreadsheet && <p role="alert" className="text-sm text-destructive">{errors.spreadsheet.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="sheets-range">Table range</Label>
            <Input id="sheets-range" placeholder="Sheet1!A1" {...register("range")} />
            {errors.range && <p role="alert" className="text-sm text-destructive">{errors.range.message}</p>}
          </div>
          <div className="space-y-2">
            <Label htmlFor="sheets-row">Row values</Label>
            <Textarea id="sheets-row" rows={4} className="font-mono text-sm"
              placeholder={'["Payment", {{json mapped.amount}}, {{json mapped.customer}}]'} {...register("row")} />
            {errors.row && <p role="alert" className="text-sm text-destructive">{errors.row.message}</p>}
            <p className="text-sm text-muted-foreground">Enter one JSON array in column order. Use the JSON template helper to keep value types.</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="sheets-result">Output variable</Label>
            <Input id="sheets-result" {...register("variableName")} />
            {errors.variableName && <p role="alert" className="text-sm text-destructive">{errors.variableName.message}</p>}
            <p className="text-sm text-muted-foreground">Later nodes can read <code>{`{{${variableName}.updatedRange}}`}</code>.</p>
          </div>
          <DialogFooter><Button type="submit" disabled={credentials.isPending}>Save</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
