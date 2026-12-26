import Handlebars from "handlebars";
import { NonRetriableError } from "inngest";
import type { NodeExecutor } from "@/features/executions/types";

const templates = Handlebars.create();
templates.registerHelper("json", (value: unknown) =>
  JSON.stringify(value ?? null, null, 2),
);

export const httpRequestExecutor: NodeExecutor = async ({ data, nodeId, context, step }) => {
  return step.run(`http-request-${nodeId}`, async () => {
    const { endpoint, method = "GET", body, variableName } = data;
    if (typeof endpoint !== "string" || !endpoint) {
      throw new NonRetriableError("HTTP Request node: No endpoint configured");
    }
    if (typeof method !== "string" || !["GET", "POST", "PUT", "PATCH", "DELETE"].includes(method)) {
      throw new NonRetriableError("HTTP Request node: Unsupported method");
    }
    if (variableName !== undefined && (
      typeof variableName !== "string" || !/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(variableName)
    )) {
      throw new NonRetriableError("HTTP Request node: Invalid variable name");
    }

    let resolvedEndpoint: string;
    let requestBody: string | undefined;
    try {
      resolvedEndpoint = templates.compile(endpoint, { noEscape: true })(context);
      const url = new URL(resolvedEndpoint);
      if (url.protocol !== "http:" && url.protocol !== "https:") {
        throw new Error("Endpoint must use HTTP or HTTPS");
      }
      if (["POST", "PUT", "PATCH"].includes(method)) {
        const bodyTemplate = typeof body === "string" && body.trim() ? body : "{}";
        requestBody = templates.compile(bodyTemplate, { noEscape: true })(context);
        JSON.parse(requestBody);
      }
    } catch (error) {
      throw new NonRetriableError(
        "HTTP Request node: Check the endpoint template and make sure the rendered body is valid JSON",
        { cause: error },
      );
    }

    const response = await fetch(resolvedEndpoint, {
      method,
      body: requestBody,
      headers: requestBody === undefined ? undefined : { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      throw new Error(`HTTP Request node: Received HTTP ${response.status}`);
    }

    const contentType = response.headers.get("content-type");
    const responseData = contentType?.includes("application/json")
      ? await response.json()
      : await response.text();

    const responsePayload = {
      httpResponse: {
        status: response.status,
        statusText: response.statusText,
        data: responseData,
      },
    };

    return variableName === undefined
      ? { ...context, ...responsePayload }
      : { ...context, [variableName]: responsePayload };
  });
};
