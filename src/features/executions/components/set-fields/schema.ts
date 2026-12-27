import z from "zod";

export const setFieldsSchema = z.object({
  variableName: z.string().trim().regex(
    /^[A-Za-z_$][A-Za-z0-9_$]*$/, "Enter a valid variable name, such as mapped.",
  ),
  template: z.string().trim().min(1, "Enter a JSON object template."),
});

export type SetFieldsValues = z.infer<typeof setFieldsSchema>;
