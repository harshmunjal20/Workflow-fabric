import { NonRetriableError } from "inngest";
import type { NodeExecutor } from "@/features/executions/types";

export const httpRequestExecutor: NodeExecutor = async ({ data, nodeId, context, step }) => {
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

  return step.run(`http-request-${nodeId}`, async () => {
    const requestBody = ["POST", "PUT", "PATCH"].includes(method) && typeof body === "string"
      ? body
      : undefined;
    const response = await fetch(endpoint, {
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
