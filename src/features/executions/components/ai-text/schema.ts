import Handlebars from "handlebars";
import z from "zod";

function validatePrompt(prompt: string, ctx: z.RefinementCtx) {
  try {
    Handlebars.parse(prompt);
  } catch (error) {
    const line = error instanceof Error ? /line (\d+)/i.exec(error.message)?.[1] : undefined;
    ctx.addIssue({
      code: "custom",
      message: `Invalid prompt template${line ? " on line " + line : ""}. Check the braces around variables, for example {{json previous.httpResponse.data}}.`,
    });
  }
}

export const aiTextNodeSchema = z.object({
  variableName: z.string().trim().regex(
    /^[A-Za-z_$][A-Za-z0-9_$]*$/,
    "Enter a valid variable name, such as summary.",
  ),
  systemPrompt: z.string().superRefine(validatePrompt).optional(),
  credentialId: z.string().optional(),
  userPrompt: z.string().trim().min(1, "Enter a prompt.").superRefine(validatePrompt),
});
