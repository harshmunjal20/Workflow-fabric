import type { WorkflowContext } from "../types";

export function getContextField(context: WorkflowContext, field: string): unknown {
  let value: unknown = context;
  for (const key of field.split(".")) {
    if (value === null || typeof value !== "object" || !Object.hasOwn(value, key)) return undefined;
    value = (value as Record<string, unknown>)[key];
  }
  return value;
}
