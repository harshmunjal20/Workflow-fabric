import { NonRetriableError } from "inngest";
import type { CredentialType } from "@/generated/prisma/enums";
import prisma from "@/lib/db";
import { decryptCredential } from "./encryption";

export async function resolveCredential(
  identity: { id: string; userId: string; type: CredentialType },
  label: string,
) {
  const credential = await prisma.credential.findUnique({
    where: identity,
    select: { encryptedValue: true },
  });
  if (!credential) {
    throw new NonRetriableError(`${label} node: The selected credential is unavailable.`);
  }
  try {
    return decryptCredential(credential.encryptedValue, identity);
  } catch {
    throw new NonRetriableError(`${label} node: Could not open the selected credential.`);
  }
}
