import { JWT } from "google-auth-library";
import { NonRetriableError } from "inngest";
import z from "zod";
import { parseGoogleServiceAccount } from "@/features/credentials/google-service-account";
import { resolveCredential } from "@/features/credentials/server/resolve";
import { renderWorkflowTemplate } from "../../lib/workflow-templates";
import type { NodeExecutor } from "../../types";
import { googleSheetsSchema, spreadsheetId } from "./schema";

const rowSchema = z.array(z.union([z.string(), z.number().finite(), z.boolean(), z.null()])).min(1);
const appendResult = z.object({
  updates: z.object({ updatedRange: z.string(), updatedRows: z.number() }),
});

export const googleSheetsExecutor: NodeExecutor = ({ data, nodeId, userId, context, step }) =>
  step.run(`google-sheets-append-${nodeId}`, async () => {
    const parsed = googleSheetsSchema.safeParse(data);
    if (!parsed.success) {
      throw new NonRetriableError(`Google Sheets: ${parsed.error.issues[0].message}`);
    }
    const { credentialId, spreadsheet, range, row, variableName } = parsed.data;
    let rendered: unknown;
    try {
      rendered = JSON.parse(renderWorkflowTemplate(row, context));
    } catch {
      throw new NonRetriableError("Google Sheets: The row template must render as valid JSON.");
    }
    const cells = rowSchema.safeParse(rendered);
    if (!cells.success) {
      throw new NonRetriableError("Google Sheets: Enter a non-empty array of text, numbers, booleans, or nulls.");
    }

    const secret = await resolveCredential({ id: credentialId, userId, type: "GOOGLE_SHEETS" }, "Google Sheets");
    const serviceAccount = parseGoogleServiceAccount(secret);
    if (!serviceAccount) throw new NonRetriableError("Google Sheets: The service account credential is invalid.");

    const auth = new JWT({
      email: serviceAccount.client_email,
      key: serviceAccount.private_key,
      scopes: ["https://www.googleapis.com/auth/spreadsheets"],
    });
    let headers: Headers;
    try {
      headers = new Headers(await auth.getRequestHeaders());
    } catch {
      throw new NonRetriableError("Google Sheets: Could not authenticate the service account.");
    }
    headers.set("Content-Type", "application/json");
    const id = spreadsheetId(spreadsheet);
    const url = `https://sheets.googleapis.com/v4/spreadsheets/${id}/values/${encodeURIComponent(range)}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`;
    let response: Response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers,
        body: JSON.stringify({ majorDimension: "ROWS", values: [cells.data.map((cell) => cell ?? "")] }),
        signal: AbortSignal.timeout(10_000),
      });
    } catch {
      // Sheets append has no idempotency key. An unknown outcome must not be retried automatically.
      throw new NonRetriableError("Google Sheets: Append could not be confirmed. Check the sheet before retrying.");
    }
    if (!response.ok) {
      throw new NonRetriableError(`Google Sheets: Append returned HTTP ${response.status}. Check the sheet, range, and service account access before retrying.`);
    }
    const result = appendResult.safeParse(await response.json().catch(() => null));
    if (!result.success) {
      throw new NonRetriableError("Google Sheets: Append succeeded, but Google returned no row details.");
    }
    return { ...context, [variableName]: result.data.updates };
  });
