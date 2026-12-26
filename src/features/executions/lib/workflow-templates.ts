import Handlebars from "handlebars";
import type { WorkflowContext } from "../types";

const templates = Handlebars.create();
templates.registerHelper("json", (value: unknown) => JSON.stringify(value ?? null, null, 2));

export function renderWorkflowTemplate(template: string, context: WorkflowContext) {
  return templates.compile(template, { noEscape: true })(context);
}
