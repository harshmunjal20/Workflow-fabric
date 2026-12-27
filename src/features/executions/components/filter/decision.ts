import { NonRetriableError } from "inngest";
import type { WorkflowContext } from "../../types";
import { getContextField } from "../../lib/context-field";
import { filterOperatorLabels, filterSchema, parseFilterValue } from "./schema";

export function evaluateCondition(data: Record<string, unknown>, context: WorkflowContext, label: string): string | null {
  const parsed = filterSchema.safeParse(data);
  if (!parsed.success) {
    throw new NonRetriableError(`${label}: ${parsed.error.issues[0].message}`);
  }
  const { field, operator, value } = parsed.data;
  const actual = getContextField(context, field);
  if (actual === undefined) return `“${field}” was missing.`;
  const expected = parseFilterValue(value);
  let passes: boolean;
  switch (operator) {
    case "exists": passes = true; break;
    case "equals": passes = Object.is(actual, expected); break;
    case "notEquals": passes = !Object.is(actual, expected); break;
    case "greaterThan": passes = typeof actual === "number" && typeof expected === "number" && actual > expected; break;
    case "lessThan": passes = typeof actual === "number" && typeof expected === "number" && actual < expected; break;
    case "contains": passes = typeof actual === "string" && typeof expected === "string" && actual.includes(expected); break;
  }
  return passes ? null : `“${field}” did not match the “${filterOperatorLabels[operator]}” condition.`;
}

export function evaluateFilter(data: Record<string, unknown>, context: WorkflowContext) {
  const reason = evaluateCondition(data, context, "Filter");
  return reason ? `Filter stopped the workflow because ${reason}` : null;
}
