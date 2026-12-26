import z from "zod";

export const aiTextNodeSchema = z.object({
  variableName: z.string().trim().regex(
    /^[A-Za-z_$][A-Za-z0-9_$]*$/,
    "Enter a valid variable name, such as summary.",
  ),
  systemPrompt: z.string().optional(),
  credentialId: z.string().optional(),
  userPrompt: z.string().trim().min(1, "Enter a prompt."),
});
