import { createId } from "@paralleldrive/cuid2";
import { TRPCError } from "@trpc/server";
import z from "zod";
import { PAGINATION } from "@/config/constants";
import prisma from "@/lib/db";
import { createTRPCRouter, premiumProcedure, protectedProcedure } from "@/trpc/init";
import { parseMessageWebhookUrl } from "@/features/executions/lib/message-webhook-url";
import { credentialFormSchema } from "../schema";
import { parseGoogleServiceAccount } from "../google-service-account";
import { encryptCredential } from "./encryption";

const metadata = { id: true, name: true, type: true, createdAt: true, updatedAt: true } as const;
const byId = z.object({ id: z.string().min(1) });

function validateCredential(type: z.infer<typeof credentialFormSchema>["type"], value: string) {
  if (type === "GOOGLE_SHEETS" && !parseGoogleServiceAccount(value)) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Paste a valid Google service account JSON key." });
  }
  if ((type === "DISCORD" || type === "SLACK") && !parseMessageWebhookUrl(type, value)) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Enter a valid HTTPS webhook URL for this provider." });
  }
}

export const credentialsRouter = createTRPCRouter({
  create: premiumProcedure
    .input(credentialFormSchema.extend({ value: credentialFormSchema.shape.value.min(1, "Enter a credential value.") }))
    .mutation(({ ctx, input }) => {
      validateCredential(input.type, input.value);
      const identity = { id: createId(), userId: ctx.auth.user.id, type: input.type };
      return prisma.credential.create({
        data: { ...identity, name: input.name, encryptedValue: encryptCredential(input.value, identity) },
        select: metadata,
      });
    }),
  update: protectedProcedure
    .input(credentialFormSchema.omit({ type: true }).merge(byId))
    .mutation(async ({ ctx, input }) => {
      const where = { id: input.id, userId: ctx.auth.user.id };
      const data: { name: string; encryptedValue?: string } = { name: input.name };
      if (input.value) {
        const { type } = await prisma.credential.findUniqueOrThrow({ where, select: { type: true } });
        validateCredential(type, input.value);
        data.encryptedValue = encryptCredential(input.value, { ...where, type });
      }
      return prisma.credential.update({ where, data, select: metadata });
    }),
  remove: protectedProcedure
    .input(byId)
    .mutation(({ ctx, input }) => prisma.credential.delete({
      where: { id: input.id, userId: ctx.auth.user.id },
      select: metadata,
    })),
  getOne: protectedProcedure
    .input(byId)
    .query(({ ctx, input }) => prisma.credential.findUniqueOrThrow({
      where: { id: input.id, userId: ctx.auth.user.id },
      select: metadata,
    })),
  getMany: protectedProcedure
    .input(z.object({
      page: z.number().int().positive().default(PAGINATION.DEFAULT_PAGE),
      pageSize: z.number().int().min(PAGINATION.MIN_PAGE_SIZE).max(PAGINATION.MAX_PAGE_SIZE)
        .default(PAGINATION.DEFAULT_PAGE_SIZE),
      search: z.string().trim().max(100).default(""),
    }))
    .query(async ({ ctx, input }) => {
      const { pageSize, search } = input;
      const where = { userId: ctx.auth.user.id, name: { contains: search, mode: "insensitive" as const } };
      const count = await prisma.credential.count({ where });
      const totalPages = Math.max(4, Math.ceil(count / pageSize));
      const page = Math.min(input.page, totalPages);
      const items = await prisma.credential.findMany({
        where, select: metadata, orderBy: [{ updatedAt: "desc" }, { id: "asc" }],
        skip: (page - 1) * pageSize, take: pageSize,
      });
      return { items, page, totalPages };
    }),
  getByType: protectedProcedure
    .input(credentialFormSchema.pick({ type: true }))
    .query(({ ctx, input }) => prisma.credential.findMany({
      where: { userId: ctx.auth.user.id, type: input.type },
      select: { id: true, name: true },
      orderBy: [{ name: "asc" }, { id: "asc" }],
    })),
});
