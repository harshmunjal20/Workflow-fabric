import z from "zod";
import { TRPCError } from "@trpc/server";
import { ExecutionStatus } from "@/generated/prisma/enums";
import { inngest } from "@/inngest/client";
import { PAGINATION } from "@/config/constants";
import prisma from "@/lib/db";
import { createTRPCRouter, protectedProcedure } from "@/trpc/init";

const workflow = { select: { id: true, name: true } } as const;

export const executionsRouter = createTRPCRouter({
  cancel: protectedProcedure
    .input(z.object({ id: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      const where = { id: input.id, workflow: { userId: ctx.auth.user.id } };
      const { count } = await prisma.execution.updateMany({
        where: { ...where, status: ExecutionStatus.RUNNING },
        data: { status: ExecutionStatus.CANCELLED, completedAt: new Date() },
      });
      const execution = await prisma.execution.findFirst({
        where, select: { status: true, inngestEventId: true },
      });
      if (!execution) throw new TRPCError({ code: "NOT_FOUND", message: "Execution unavailable." });
      if (count) {
        try {
          await inngest.send({
            name: "workflows/cancel",
            data: { eventId: execution.inngestEventId },
          });
        } catch {
          // The durable database guard still stops the next invocation.
          console.warn("Could not notify Inngest of cancellation", input.id);
        }
      }
      return { status: execution.status };
    }),
  getOne: protectedProcedure
    .input(z.object({ id: z.string().min(1) }))
    .query(({ ctx, input }) => prisma.execution.findUniqueOrThrow({
      where: { id: input.id, workflow: { userId: ctx.auth.user.id } },
      include: { workflow },
    })),
  getMany: protectedProcedure
    .input(z.object({
      page: z.number().int().positive().default(PAGINATION.DEFAULT_PAGE),
      pageSize: z.number().int().min(PAGINATION.MIN_PAGE_SIZE).max(PAGINATION.MAX_PAGE_SIZE)
        .default(PAGINATION.DEFAULT_PAGE_SIZE),
    }))
    .query(async ({ ctx, input }) => {
      const where = { workflow: { userId: ctx.auth.user.id } };
      const count = await prisma.execution.count({ where });
      const totalPages = Math.max(1, Math.ceil(count / input.pageSize));
      const page = Math.min(input.page, totalPages);
      const items = await prisma.execution.findMany({
        where,
        orderBy: [{ startedAt: "desc" }, { id: "desc" }],
        skip: (page - 1) * input.pageSize,
        take: input.pageSize,
        select: { id: true, status: true, startedAt: true, completedAt: true, workflow },
      });
      return { items, page, totalPages };
    }),
});
