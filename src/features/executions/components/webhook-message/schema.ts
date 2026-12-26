import z from "zod";

export const webhookMessageSchema = z.object({
  credentialId: z.string().min(1, "Select a webhook credential."),
  variableName: z.string().trim().regex(
    /^[A-Za-z_$][A-Za-z0-9_$]*$/, "Enter a valid variable name, such as notification.",
  ),
  content: z.string().min(1, "Enter a message."),
  username: z.string().optional(),
});

export type WebhookMessageValues = z.infer<typeof webhookMessageSchema>;
