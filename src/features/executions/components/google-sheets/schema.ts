import z from "zod";

export function spreadsheetId(value: string) {
  if (/^[\w-]+$/.test(value)) return value;
  try {
    const url = new URL(value);
    if (url.origin !== "https://docs.google.com") return undefined;
    return url.pathname.match(/^\/spreadsheets\/d\/([\w-]+)(?:\/|$)/)?.[1];
  } catch {
    return undefined;
  }
}

export const googleSheetsSchema = z.object({
  credentialId: z.string().min(1, "Select a Google Sheets credential."),
  spreadsheet: z.string().trim().refine((value) => !!spreadsheetId(value), "Enter a spreadsheet URL or ID."),
  range: z.string().trim().min(1, "Enter a range, such as Sheet1!A1.").max(250),
  row: z.string().trim().min(1, "Enter a JSON array of cell values."),
  variableName: z.string().trim().regex(/^[A-Za-z_$][A-Za-z0-9_$]*$/, "Enter a variable name such as sheets."),
});

export type GoogleSheetsValues = z.infer<typeof googleSheetsSchema>;
