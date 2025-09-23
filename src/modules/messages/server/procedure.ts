import { baseProcedure, createTRPCRouter } from "@/trpc/init";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { MessageRole, MessageType } from "@/generated/prisma";
import { tasks } from "@trigger.dev/sdk/v3";

export const messageRouter = createTRPCRouter({
    getMany: baseProcedure.query(async () => {
        const messages = await prisma.message.findMany({
            orderBy: { updatedAt: 'asc' },
        });
        return messages;
    }),
    create: baseProcedure
        .input(
            z.object({
                value: z.string().min(1, {message: "Message is Required."}),
                role: z.enum(["USER", "ASSISTANT"]).default("USER"),
                type: z.enum(["RESULT", "ERROR"]).default("RESULT"),
            }),
        )
        .mutation(async ({ input }) => {
            const createdMessage = await prisma.message.create({
                data: {
                    content: input.value,
                    role: input.role as MessageRole,
                    type: input.type as MessageType,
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