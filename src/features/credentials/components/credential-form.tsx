"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { TRPCClientError } from "@trpc/client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import type z from "zod";
import { ErrorView, LoadingView } from "@/components/entity-components";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CredentialType } from "@/generated/prisma/enums";
import { useUpgradeModal } from "@/hooks/use-upgrade-modal";
import { useTRPC } from "@/trpc/client";
import { credentialProviders, isWebhookCredential } from "../providers";
import { credentialFormSchema } from "../schema";

export function CredentialView({ id }: { id: string }) {
  const trpc = useTRPC();
  const credential = useQuery(trpc.credentials.getOne.queryOptions({ id }));
  if (credential.isPending) return <LoadingView message="Loading credential…" />;
  if (credential.isError) return <ErrorView message="Could not load the credential." />;
  return <CredentialForm key={id} credential={credential.data} />;
}

type FormValues = z.infer<typeof credentialFormSchema>;
type ExistingCredential = { id: string; name: string; type: CredentialType };

export function CredentialForm({ credential, defaultType = CredentialType.OPENAI }: {
  credential?: ExistingCredential;
  defaultType?: CredentialType;
}) {
  const trpc = useTRPC();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { handleError, modal } = useUpgradeModal();
  const create = useMutation(trpc.credentials.create.mutationOptions({ gcTime: 0 }));
  const update = useMutation(trpc.credentials.update.mutationOptions({ gcTime: 0 }));
  const { register, watch, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm<FormValues>({
    resolver: zodResolver(credentialFormSchema),
    defaultValues: { name: credential?.name ?? "", type: credential?.type ?? defaultType, value: "" },
  });
  const type = watch("type");
  const secretLabel = type === "GOOGLE_SHEETS" ? "Service account JSON key" : isWebhookCredential(type) ? "Webhook URL" : "API key";

  async function save(values: FormValues) {
    if (!credential && !values.value) {
      setError("value", { message: `Enter a ${secretLabel.toLowerCase()}.` });
      return;
    }
    try {
      const result = credential
        ? await update.mutateAsync({ id: credential.id, name: values.name, value: values.value })
        : await create.mutateAsync(values);
      reset({ name: result.name, type: result.type, value: "" });
      create.reset();
      update.reset();
      await queryClient.invalidateQueries(trpc.credentials.pathFilter());
      toast.success(credential ? "Credential updated" : "Credential created");
      if (!credential) router.push(`/credentials/${result.id}`);
    } catch (error) {
      create.reset();
      update.reset();
      if (error instanceof TRPCClientError && error.data?.code === "BAD_REQUEST") {
        setError("value", { message: error.message });
      } else if (!handleError(error)) toast.error("Could not save the credential.");
    }
  }

  return (
    <div className="mx-auto w-full max-w-screen-md p-4 md:px-10 md:py-6">
      {modal}
      <Card>
        <CardHeader><CardTitle>{credential ? "Edit credential" : "New credential"}</CardTitle></CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={handleSubmit(save)}>
            <div className="space-y-2">
              <Label htmlFor="credential-name">Name</Label>
              <Input id="credential-name" {...register("name")} aria-invalid={!!errors.name} />
              {errors.name && <p role="alert" className="text-sm text-destructive">{errors.name.message}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="credential-provider">Provider</Label>
              {credential ? (
                <>
                  <Input id="credential-provider" value={credentialProviders[credential.type].label} readOnly />
                  <input type="hidden" {...register("type")} />
                </>
              ) : (
                <select id="credential-provider" className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                  {...register("type")}>
                  {Object.values(CredentialType).map((type) => (
                    <option key={type} value={type}>{credentialProviders[type].label}</option>
                  ))}
                </select>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="credential-value">{credential ? `Replacement ${secretLabel.toLowerCase()}` : secretLabel}</Label>
              <Input id="credential-value" type="password" autoComplete="new-password"
                {...register("value")} aria-invalid={!!errors.value} />
              {type === "GOOGLE_SHEETS" && <p className="text-sm text-muted-foreground">
                Paste the downloaded service account JSON and share the spreadsheet with its email as an editor.
              </p>}
              {credential && <p className="text-sm text-muted-foreground">Leave blank to keep the current value.</p>}
              {errors.value && <p role="alert" className="text-sm text-destructive">{errors.value.message}</p>}
            </div>
            <div className="flex gap-2">
              <Button type="submit" disabled={isSubmitting}>Save</Button>
              <Button variant="outline" asChild><Link href="/credentials">Cancel</Link></Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
