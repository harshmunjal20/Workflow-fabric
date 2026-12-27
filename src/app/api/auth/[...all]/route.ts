import { auth } from "@/lib/auth"; // path to your auth file
import { toNextJsHandler } from "better-auth/next-js";

const handlers = toNextJsHandler(auth);
export const GET = handlers.GET;

export async function POST(request: Request) {
  const response = await handlers.POST(request);
  if (response.ok || !response.headers.get("content-type")?.includes("application/json")) {
    return response;
  }

  const body = await response.clone().json().catch(() => null);
  if (typeof body?.message !== "string" || !body.message.startsWith("Polar customer creation failed.")) {
    return response;
  }

  const conflict = body.message.includes("Customer external ID cannot be updated.");
  const message = conflict
    ? "This email is already linked to another billing account. Try signing in with your existing account."
    : "We couldn’t set up billing for this account. Please try again later.";
  const headers = new Headers(response.headers);
  headers.delete("content-length");
  return Response.json({ code: conflict ? "BILLING_ACCOUNT_CONFLICT" : "BILLING_SETUP_FAILED", message }, {
    status: conflict ? 409 : response.status,
    headers,
  });
}
