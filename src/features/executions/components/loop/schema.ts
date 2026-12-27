import z from "zod";

export const MAX_LOOP_ITEMS = 25;

export const loopSchema = z.object({
  field: z.string().trim().max(200).regex(
    /^[A-Za-z_$][\w$-]*(?:\.[\w$-]+)*$/, "Enter an array field path, such as orders.items.",
  ),
  variableName: z.string().trim().regex(
    /^[A-Za-z_$][A-Za-z0-9_$]*$/, "Enter a valid output variable name, such as loopResults.",
  ).refine((name) => name !== "loop", "The name loop is reserved for the current item."),
});

export type LoopValues = z.infer<typeof loopSchema>;
