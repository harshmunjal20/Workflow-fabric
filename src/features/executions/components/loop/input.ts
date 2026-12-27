import { NonRetriableError } from "inngest";
import { getContextField } from "../../lib/context-field";
import type { WorkflowContext } from "../../types";
import { loopSchema, MAX_LOOP_ITEMS } from "./schema";

export function getLoopInput(data: Record<string, unknown>, context: WorkflowContext) {
  const config = loopSchema.safeParse(data);
  if (!config.success) throw new NonRetriableError(`Loop: ${config.error.issues[0].message}`);

  const { field, variableName } = config.data;
  const items = getContextField(context, field);
  if (!Array.isArray(items)) throw new NonRetriableError(`Loop: “${field}” must contain an array.`);
  if (items.length > MAX_LOOP_ITEMS) {
    throw new NonRetriableError(`Loop supports up to ${MAX_LOOP_ITEMS} items per run.`);
  }
  return { items: items as unknown[], variableName };
}
