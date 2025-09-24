import { baseProcedure, protectedProcedure, createTRPCRouter } from "@/trpc/init";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { MessageRole, MessageType } from "@/generated/prisma";
import { tasks } from "@trigger.dev/sdk/v3";

export const projectRouter = createTRPCRouter({
    getMany: protectedProcedure.query(async ({ ctx }) => {
        const projects = await prisma.project.findMany({
            where: {
                userId: ctx.userId, // Only get projects for the authenticated user
            },
            orderBy: { updatedAt: 'desc' },
            include: {
                messages: {
                    orderBy: { createdAt: 'asc' }
                }
            }
        });
        return projects;
    }),
    
    getById: protectedProcedure
        .input(z.object({
            id: z.string()
        }))
        .query(async ({ input, ctx }) => {
            const project = await prisma.project.findUnique({
                where: {
                    id: input.id,
                    userId: ctx.userId, // Ensure user can only access their own projects
                },
                include: {
                    messages: {
                        orderBy: { createdAt: 'asc' }
                    }
                }
            });
            
            if (!project) {
                throw new Error("Project not found or access denied");
            }
            
            return project;
        }),

    getOne: protectedProcedure
        .input(
            z.object({
                id: z.string().min(1, "Project ID is required"),
            })
        )
        .query(async ({ input, ctx }) => {
            const existingProject = await prisma.project.findUnique({
                where: {
                    id: input.id,
                    userId: ctx.userId, // Ensure user can only access their own projects
                },
            });

            if (!existingProject) {
                throw new Error("Project not found or access denied");
            }

            return existingProject;
        }),

    create: protectedProcedure
        .input(
            z.object({
                name: z.string().min(1, { message: "Project name is required." }),
                message: z.string()
                    .min(1, { message: "Message is required." })
                    .max(10000, { message: "Message is too long. Maximum 10,000 characters allowed." }),
                role: z.enum(["USER", "ASSISTANT"]).default("USER"),
                type: z.enum(["RESULT", "ERROR"]).default("RESULT"),
            }),
        )
        .mutation(async ({ input, ctx }) => {
            // Create project first
            const createdProject = await prisma.project.create({
                data: {
                    name: input.name,
                    userId: ctx.userId, // Associate project with authenticated user
                },
            });

            // Then create the message associated with the project
            const createdMessage = await prisma.message.create({
                data: {
                    content: input.message,
                    role: input.role as MessageRole,
                    type: input.type as MessageType,
                    projectID: createdProject.id,
                },
            });
            
            // Trigger the code agent task for web creation
            try {
                const handle = await tasks.trigger("code-agent", {
                    request: input.message,
                    messageId: createdMessage.id
                });
                
                console.log("Triggered code agent task:", handle.id);
                
                return {
                    project: createdProject,
                    message: createdMessage,
                    taskHandle: handle.id
                };
            } catch (error) {
                console.error("Failed to trigger code agent task:", error);
                // Return the project and message even if trigger fails
                return {
                    project: createdProject,
                    message: createdMessage,
                };
            }
        }),

    addMessage: protectedProcedure
        .input(
            z.object({
                projectId: z.string(),
                message: z.string()
                    .min(1, { message: "Message is required." })
                    .max(10000, { message: "Message is too long. Maximum 10,000 characters allowed." }),
                role: z.enum(["USER", "ASSISTANT"]).default("USER"),
                type: z.enum(["RESULT", "ERROR"]).default("RESULT"),
            }),
        )
        .mutation(async ({ input, ctx }) => {
            // Verify project exists and belongs to the user
            const project = await prisma.project.findUnique({
                where: {
                    id: input.projectId,
                    userId: ctx.userId, // Ensure user can only add messages to their own projects
                }
            });

            if (!project) {
                throw new Error("Project not found or access denied");
            }

            // Create the message
            const createdMessage = await prisma.message.create({
                data: {
                    content: input.message,
                    role: input.role as MessageRole,
                    type: input.type as MessageType,
                    projectID: input.projectId,
                },
            });
            
            // Trigger the code agent task for web creation
            try {
                const handle = await tasks.trigger("code-agent", {
                    request: input.message,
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
        }),

    delete: protectedProcedure
        .input(z.object({
            id: z.string()
        }))
        .mutation(async ({ input, ctx }) => {
            // Verify project exists and belongs to the user before deleting
            const project = await prisma.project.findUnique({
                where: {
                    id: input.id,
                    userId: ctx.userId,
                }
            });

            if (!project) {
                throw new Error("Project not found or access denied");
            }

            const deletedProject = await prisma.project.delete({
                where: { id: input.id }
            });
            return deletedProject;
        }),
});