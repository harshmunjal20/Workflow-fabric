import { NonRetriableError } from "inngest";
import { renderWorkflowTemplate } from "../../lib/workflow-templates";
import type { NodeExecutor } from "../../types";
import { setFieldsSchema } from "./schema";

export const setFieldsExecutor: NodeExecutor = ({ data, nodeId, context, step }) =>
  step.run(`set-fields-${nodeId}`, () => {
    const parsed = setFieldsSchema.safeParse(data);
    if (!parsed.success) {
      throw new NonRetriableError(`Set Fields: ${parsed.error.issues[0].message}`);
    }

    const { variableName, template } = parsed.data;
    let fields: unknown;
    try {
      fields = JSON.parse(renderWorkflowTemplate(template, context));
    } catch {
      throw new NonRetriableError("Set Fields: The template must render as valid JSON.");
    }
    if (fields === null || typeof fields !== "object" || Array.isArray(fields)) {
      throw new NonRetriableError("Set Fields: The template must render a JSON object.");
    }

    return { ...context, [variableName]: fields };
  });
