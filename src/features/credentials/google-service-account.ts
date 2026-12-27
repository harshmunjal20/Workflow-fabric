import z from "zod";

const serviceAccount = z.object({
  type: z.literal("service_account"),
  client_email: z.string().email(),
  private_key: z.string().trim().startsWith("-----BEGIN PRIVATE KEY-----").endsWith("-----END PRIVATE KEY-----"),
});

export function parseGoogleServiceAccount(value: string) {
  try {
    const result = serviceAccount.safeParse(JSON.parse(value));
    return result.success ? result.data : undefined;
  } catch {
    return undefined;
  }
}
