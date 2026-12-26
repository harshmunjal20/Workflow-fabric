import z from "zod";
import { CredentialType } from "@/generated/prisma/enums";

export const credentialFormSchema = z.object({
  name: z.string().trim().min(1, "Enter a name.").max(100),
  type: z.nativeEnum(CredentialType),
  value: z.string().trim().max(4096),
});
