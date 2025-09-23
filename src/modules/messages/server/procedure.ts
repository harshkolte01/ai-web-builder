import { baseProcedure, createTRPCRouter } from "@/trpc/init";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { MessageRole, MessageType } from "@/generated/prisma";
import { tasks } from "@trigger.dev/sdk/v3";

export const messageRouter = createTRPCRouter({
    getMany: baseProcedure
        .input(
            z.object({
                projectId: z.string().min(1, "Project ID is required"),
            })
        )
        .query(async ({ input }) => {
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
    create: baseProcedure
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
        .mutation(async ({ input }) => {
            // Verify project exists
            const project = await prisma.project.findUnique({
                where: { id: input.projectId }
            });

            if (!project) {
                throw new Error("Project not found");
            }

            const createdMessage = await prisma.message.create({
                data: {
                    content: input.value,
                    role: input.role as MessageRole,
                    type: input.type as MessageType,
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