import { CredentialForm } from "@/features/credentials/components/credential-form";
import { requireAuth } from "@/lib/auth-utils";

export default async function NewCredentialPage() {
  await requireAuth();
  return <CredentialForm />;
}
