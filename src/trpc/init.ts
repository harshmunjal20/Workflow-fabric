import { trialEndsAt } from "@/lib/trial";
import { initTRPC, TRPCError } from '@trpc/server';
import { cache } from 'react';
import { getRequestSession } from '@/lib/auth-utils';
import { billingEnabled, polarClient } from "@/lib/polar";
import superjson from 'superjson';

export const createTRPCContext = cache(async () => {
  let session: ReturnType<typeof getRequestSession> | undefined;
  return { getSession: () => (session ??= getRequestSession()) };
}); // why cache ? because the context is created once per request, caching it can improve performance by avoiding unnecessary re-computation of the context for each request.

// Avoid exporting the entire t-object
// since it's not very descriptive.
// For instance, the use of a t variable
// is common in i18n libraries.
const t = initTRPC.context<Awaited<ReturnType<typeof createTRPCContext>>>().create({
   // * @see https://trpc.io/docs/server/data-transformers

  transformer: superjson,
});

// Base router and procedure helpers
export const createTRPCRouter = t.router; 
export const createCallerFactory = t.createCallerFactory;
export const baseProcedure = t.procedure;

export const protectedProcedure = baseProcedure.use(async({ctx , next }) => {

  const session = await ctx.getSession();

  if (!session) {
    throw new TRPCError({
      code : "UNAUTHORIZED",
      message : "Unauthorized",
    });
  }

  return next({ctx : {...ctx, auth : session}}); // if above error is not thrown then the next middleware will be  called

  // If session exists → call next({ ctx }), which:

  // Passes control to the actual resolver.

  // Extends the context with auth: session, so inside any protected procedure you can access ctx.auth.user, ctx.auth.session, etc
}); 

// protectedProcedure extends baseProcedure , these are proper middlewares , next js middlewares are more like proxy than a middleware

export const premiumProcedure = protectedProcedure.use(
  async ({ ctx, next }) => {
    if (Date.now() < trialEndsAt(ctx.auth.user.createdAt)) return next();

    if (!billingEnabled) {
      throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Billing is not configured for this app." });
    }

    const customer = await polarClient.customers.getStateExternal({
      externalId : ctx.auth.user.id,
    }).catch(() => {
      throw new TRPCError({
        code: "SERVICE_UNAVAILABLE",
        message: "We couldn’t verify your subscription. Please try again later.",
      });
    });

    if (!customer.activeSubscriptions || customer.activeSubscriptions.length === 0) {
      throw new TRPCError({
        code : "FORBIDDEN",
        message : "Active subscription required"
      })
    }

    return next();
  }
);
