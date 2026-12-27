import z from "zod";

export const filterOperators = ["exists", "equals", "notEquals", "greaterThan", "lessThan", "contains"] as const;
export const filterOperatorLabels = {
  exists: "exists",
  equals: "equals",
  notEquals: "does not equal",
  greaterThan: "is greater than",
  lessThan: "is less than",
  contains: "contains text",
} satisfies Record<(typeof filterOperators)[number], string>;

export function parseFilterValue(value: string) {
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return value;
  }
}

export const filterSchema = z.object({
  field: z.string().trim().max(200).regex(
    /^[A-Za-z_$][\w$-]*(?:\.[\w$-]+)*$/, "Enter a path such as mapped.amount.",
  ),
  operator: z.enum(filterOperators),
  value: z.string().trim().max(500),
}).superRefine(({ operator, value }, ctx) => {
  if (operator === "exists") return;
  const expected = parseFilterValue(value);
  if (operator === "greaterThan" || operator === "lessThan") {
    if (typeof expected === "number" && Number.isFinite(expected)) return;
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["value"], message: "Enter a number." });
    return;
  }
  if (!value || (operator === "contains" && typeof expected !== "string") ||
      (expected !== null && typeof expected === "object")) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["value"],
      message: operator === "contains" ? "Enter text. Use quotes around digits to compare them as text." : "Enter text, a number, true, false, or null.",
    });
  }
});

export type FilterValues = z.infer<typeof filterSchema>;
