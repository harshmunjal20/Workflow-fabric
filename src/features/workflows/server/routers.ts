import prisma from "@/lib/db";
import { googleSheetsSchema } from "@/features/executions/components/google-sheets/schema";
import { planLoopBodies } from "@/features/executions/lib/loop-graph";
import { generateSlug } from "random-word-slugs";
import { createTRPCRouter , premiumProcedure, protectedProcedure } from "@/trpc/init";
import z from "zod"; // zod is a library for validating data
import { PAGINATION } from "@/config/constants";
import { NodeType } from "@/generated/prisma/enums";
import { sendWorkflowExecution } from "@/inngest/send-workflow-execution";
import { TRPCError } from "@trpc/server";
import type {Node} from "@xyflow/react";
import type {Edge} from "@xyflow/react";

// ctx provides things like database connection and logged in users
export const workflowsRouter = createTRPCRouter({
   execute: protectedProcedure
      .input(z.object({
         id: z.string(),
         triggerTest: z.object({
            triggerId: z.string().min(1),
            responses: z.string().max(16000).transform((text, ctx) => {
               try {
                  return z.record(z.unknown()).parse(JSON.parse(text));
               } catch {
                  ctx.addIssue({ code: "custom", message: "Enter a valid JSON object." });
                  return z.NEVER;
               }
            }),
         }).optional(),
      }))
      .mutation(async ({ input, ctx }) => {
         const workflow = await prisma.workflow.findUniqueOrThrow({
            where: { id: input.id, userId: ctx.auth.user.id },
         });

         let initialData;
         if (input.triggerTest) {
            const nodes = await prisma.node.findMany({
               where: { workflowId: workflow.id, OR: [{ id: input.triggerTest.triggerId }, { type: NodeType.GOOGLE_SHEETS }, { type: NodeType.HTTP_REQUEST }] },
               select: { id: true, type: true, data: true },
            });
            const { triggerId, responses } = input.triggerTest;
            const trigger = nodes.find(node => node.id === triggerId);
            if (!trigger) {
               throw new TRPCError({ code: "BAD_REQUEST", message: "Save the workflow with this trigger before running it." });
            }
            if (nodes.some(node => node.type === NodeType.HTTP_REQUEST &&
               !z.object({ endpoint: z.string().trim().min(1) }).safeParse(node.data).success)) {
               throw new TRPCError({ code: "BAD_REQUEST", message: "Configure the HTTP Request endpoint and save the workflow first." });
            }
            if (nodes.some(node => node.type === NodeType.GOOGLE_SHEETS && !googleSheetsSchema.safeParse(node.data).success)) {
               throw new TRPCError({ code: "BAD_REQUEST", message: "Configure Google Sheets and save the workflow before testing." });
            }
            if (trigger.type === NodeType.GOOGLE_FORM_TRIGGER) {
               const submission = {
                  formId: "test-" + triggerId,
                  formTitle: "Test submission",
                  responseId: crypto.randomUUID(),
                  timestamp: new Date().toISOString(),
                  respondentEmail: "test@example.com",
                  responses,
               };
               initialData = { googleForm: { ...submission, raw: submission } };
            } else if (trigger.type === NodeType.STRIPE_TRIGGER) {
               initialData = { stripe: {
                  ...responses,
                  livemode: false,
                  eventId: "evt_test_" + crypto.randomUUID(),
                  timestamp: Math.floor(Date.now() / 1000),
               } };
            } else if (trigger.type === NodeType.WEBHOOK_TRIGGER) {
               initialData = { webhook: { body: responses } };
            } else if (trigger.type === NodeType.SCHEDULE_TRIGGER) {
               const schedule = z.object({ timeZone: z.string().min(1) }).safeParse(trigger.data);
               if (!schedule.success) {
                  throw new TRPCError({ code: "BAD_REQUEST", message: "Configure and save the Schedule Trigger first." });
               }
               initialData = { schedule: { scheduledAt: new Date().toISOString(), timeZone: schedule.data.timeZone } };
            } else {
               throw new TRPCError({ code: "BAD_REQUEST", message: "Save the workflow and refresh the editor." });
            }
         }

         try {
            await sendWorkflowExecution({ workflowId: workflow.id, initialData });
         } catch (cause) {
            throw new TRPCError({
               code: "SERVICE_UNAVAILABLE",
               message: process.env.INNGEST_EVENT_KEY || process.env.INNGEST_DEV
                  ? "Could not start the workflow. Please try again later."
                  : "Workflow execution is unavailable until an administrator connects Inngest.",
               cause,
            });
         }

         return workflow;
      }),
   create : premiumProcedure.mutation(({ ctx }) => {
      return prisma.workflow.create({
         data : {
            name : generateSlug(3), // 3 is the number of words
            userId : ctx.auth.user.id,
            // every time workflow will be created , these set of nodes will also be created
            nodes : {
               create : {
                  type : NodeType.INITIAL,
                  position : {x : 0, y : 0},
                  name : NodeType.INITIAL
               }
            }
         },
      });
   }),

   remove : protectedProcedure
      .input(z.object({id : z.string() })) // The mutation needs input to know which record to delete. this requires input to be an object with an id property whose value is a string
      .mutation(({ctx, input}) => {
         return prisma.workflow.delete({
            where : {
               id : input.id,
               userId : ctx.auth.user.id, // userId does not alone makes workflow unique
            }
         }); // deleting the user who actually created the workflow
   }), // used remove because delete is reserved keyword in javascript

   updateName : protectedProcedure
      .input(z.object({ id : z.string(), name : z.string().min(1) }))  // min 1 character
      .mutation(({ ctx , input }) => {
         return prisma.workflow.update({
            where : {
               id : input.id,
               userId : ctx.auth.user.id
            },
            data : {
               name : input.name
            }
         });
      }), //  the update name above is now secure and authenticated endpoint to update a workflow name

   update : protectedProcedure
      .input(z.object({ 
         id : z.string(),
         nodes : z.array(
            z.object({
               id : z.string(),
               type : z.string().nullish(), // means accepts string , null or undefined 
               position : z.object({
                  x : z.number(),
                  y : z.number()
               }),
               data : z.record(z.string() , z.any()).optional() // key : string , value : any
            })
         ),
         edges : z.array(
            z.object({
               source : z.string(),
               target : z.string(),
               sourceHandle : z.string().nullish(),
               targetHandle : z.string().nullish()
            })
         )
      }))  // min 1 character
      .mutation(async ({ ctx , input }) => {
         const { id, nodes, edges} = input;
         const branchIds = new Set(nodes.filter(({ type }) => type === NodeType.IF_ELSE).map(({ id }) => id));
         if (edges.some(({ source, sourceHandle }) => branchIds.has(source) &&
            sourceHandle !== "true" && sourceHandle !== "false")) {
            throw new TRPCError({ code: "BAD_REQUEST", message: "Connect If/Else nodes using their True or False output." });
         }

         const workflow = await prisma.workflow.findUniqueOrThrow({
            where : {
               id , userId : ctx.auth.user.id
            }
         })

         try {
            planLoopBodies(nodes, edges.map(({ source, target, sourceHandle }) => ({
               fromNodeId: source,
               toNodeId: target,
               fromOutput: sourceHandle,
            })));
         } catch (error) {
            throw new TRPCError({
               code: "BAD_REQUEST",
               message: error instanceof Error ? error.message : "Invalid loop connections.",
            });
         }

         // Trasaction to ensure consistency
         return await prisma.$transaction(async (tx) => {
            const credentialIds = nodes.flatMap(({ data }) =>
               typeof data?.credentialId === "string" && data.credentialId ? [data.credentialId] : []
            );
            const credentials = credentialIds.length ? await tx.credential.findMany({
               where: { id: { in: credentialIds }, userId: ctx.auth.user.id },
               select: { id: true, type: true },
            }) : [];
            const credentialTypes = new Map(credentials.map(({ id, type }) => [id, type]));
            for (const node of nodes) {
               const credentialId = node.data?.credentialId;
               if (credentialId && (typeof credentialId !== "string" || credentialTypes.get(credentialId) !== node.type)) {
                  throw new TRPCError({ code: "BAD_REQUEST", message: "Select an available credential for this node's provider." });
               }
            }

            // delete existing nodes and connections (cascade deletes connections)
            await tx.node.deleteMany({ // deleting nodes from db which has this workflowId, this will delete connections also on delete cascade
               where : {workflowId : id}
            });

            // create nodes that are compatible with our DB
            await tx.node.createMany({
               data : nodes.map((node) => ({
                  id : node.id,
                  workflowId : id,
                  name : node.type || "Unknown",
                  type : node.type as NodeType,
                  position : node.position,
                  credentialId: node.data?.credentialId || null,
                  data : node.data || {} // {} is an empty array
               }))
            })
            
            // Create connections that are compatible with our DB
            await tx.connection.createMany({
               data : edges.map((edge) => ({
                  workflowId : id,
                  fromNodeId : edge.source,
                  toNodeId : edge.target,
                  fromOutput : edge.sourceHandle || "main",
                  toInput : edge.targetHandle || "main" 
               }))
            })

            // update workflows updatedAt timestamp as transaction updates its relations but not itself
            await tx.workflow.update({
               where : {id},
               data : { updatedAt : new Date()}
            })

            return workflow;
         })
      }),

   getOne : protectedProcedure
      .input(z.object({ id : z.string() }))
      .query( async ({ ctx, input }) => {
         const workflow = await prisma.workflow.findUniqueOrThrow({
            where : {
               id : input.id,
               userId: ctx.auth.user.id
            },
            include : {
               nodes : true,
               connections : true
            } // without include prisma returns the workflow's own fields such as id, name and userId, but doesn't return the related nodes and connections array
         }) // findUnique is used bcoz it will either find this or throw an error
         
         // This code converts the nodes returned by Prisma into the shape React Flow expects.
         const nodes : Node[] = workflow.nodes.map((node) => ({
            id : node.id,
            type : node.type,
            position : node.position as {x : number, y : number},
            data : (node.data as Record<string, unknown>) || {}
         })); // .map() goes through each database node and creates a new object

         // This code converts the connections(edges) returned by prisma into the shape React Flow expects.
         const edges : Edge[] = workflow.connections.map((connection) => ({
            id : connection.id,
            source : connection.fromNodeId,
            target : connection.toNodeId,
            sourceHandle : connection.fromOutput, // foTi -> from output to input
            targetHandle : connection.toInput
         }));

         return {
            id : workflow.id,
            name : workflow.name,
            nodes,
            edges
         }
      }),  // Without include, Prisma returns the workflow’s own fields, such as id, name, and userId, but doesn’t return the related nodes array.
   
   getMany : protectedProcedure
      .input(
         z.object({
            page : z.number().default(PAGINATION.DEFAULT_PAGE), // what page we are on this getMany procedure
            pageSize : z
               .number()
               .min(PAGINATION.MIN_PAGE_SIZE)
               .max(PAGINATION.MAX_PAGE_SIZE)
               .default(PAGINATION.DEFAULT_PAGE_SIZE),
            search : z.string().default("")
         }) // validate input
      )
      .query(async ({ctx , input}) => {
         const {page, pageSize, search} = input;
         const [items, totalCount] = await Promise.all([
            prisma.workflow.findMany({
               // means skip the first 5 then take the next 5
               skip : (page - 1) * pageSize,
               take : pageSize, // no of records to return (take this many records :)
               where : {
                  userId : ctx.auth.user.id,
                  name : {
                     contains : search,
                     mode : "insensitive"
                  }
               },
               orderBy : {
                  updatedAt : "desc", // sorts result by most recently updated first
               }
            }), // fetch the page of items
            prisma.workflow.count({
               where : {
                  userId : ctx.auth.user.id,
                  name : {
                     contains : search,
                     mode : "insensitive"
                  }
               }
            }) // count total no of workflows for user
         ])

         const totalPages = Math.ceil(totalCount / pageSize);
         const hasNextPage = page < totalPages;
         const hasPreviousPage = page > 1;
         
         return {
            items : items,
            page,
            pageSize,
            totalCount,
            totalPages,
            hasNextPage,
            hasPreviousPage
         }
      }),
});
