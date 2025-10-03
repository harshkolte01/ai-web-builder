import { baseProcedure, protectedProcedure, createTRPCRouter } from "@/trpc/init";
import { z } from "zod";
import { prisma } from "@/lib/db";
// Using string literals instead of Prisma enums to avoid import issues
type MessageRole = "USER" | "ASSISTANT";
type MessageType = "RESULT" | "ERROR";
import { tasks } from "@trigger.dev/sdk/v3";

export const messageRouter = createTRPCRouter({
    getMany: protectedProcedure
        .input(
            z.object({
                projectId: z.string().min(1, "Project ID is required"),
            })
        )
        .query(async ({ input, ctx }) => {
            // First verify the project belongs to the user
            const project = await prisma.project.findUnique({
                where: {
                    id: input.projectId,
                    userId: ctx.userId, // Ensure user can only access their own project's messages
                }
            });

            if (!project) {
                throw new Error("Project not found or access denied");
            }

            const messages = await prisma.message.findMany({
                where: {
                    projectID: input.projectId,
                },
                orderBy: { updatedAt: 'asc' },
                include: {
                    fragment: true,
                },
            });
            return {
                data: messages,
                fragment: true,
            };
        }),
    create: protectedProcedure
        .input(
            z.object({
                value: z.string()
                    .min(1, {message: "Message is Required."})
                    .max(10000, {message: "Message is too long. Maximum 10,000 characters allowed."}),
                role: z.enum(["USER", "ASSISTANT"]).default("USER"),
                type: z.enum(["RESULT", "ERROR"]).default("RESULT"),
                projectId: z.string(),
            }),
        )
        .mutation(async ({ input, ctx }) => {
            // Verify project exists and belongs to the user
            const project = await prisma.project.findUnique({
                where: {
                    id: input.projectId,
                    userId: ctx.userId, // Ensure user can only create messages in their own projects
                }
            });

            if (!project) {
                throw new Error("Project not found or access denied");
            }

            const createdMessage = await prisma.message.create({
                data: {
                    content: input.value,
                    role: input.role,
                    type: input.type,
                    projectID: input.projectId,
                },
            });
            
            // Trigger the code agent task for web creation
            try {
                const handle = await tasks.trigger("code-agent", {
                    request: input.value,
                    messageId: createdMessage.id
                });
                
                console.log("Triggered code agent task:", handle.id);
                
                return {
                    ...createdMessage,
                    taskHandle: handle.id
                };
            } catch (error) {
                console.error("Failed to trigger code agent task:", error);
                // Return the message even if trigger fails
                return createdMessage;
            }
        })
});