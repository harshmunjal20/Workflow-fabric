import { CredentialForm } from "@/features/credentials/components/credential-form";
import { credentialFormSchema } from "@/features/credentials/schema";
import { requireAuth } from "@/lib/auth-utils";

export default async function NewCredentialPage({ searchParams }: {
  searchParams: Promise<{ type?: string }>;
}) {
  await requireAuth();
  const { type } = await searchParams;
  const parsed = credentialFormSchema.shape.type.safeParse(type);
  return <CredentialForm defaultType={parsed.success ? parsed.data : undefined} />;
}
