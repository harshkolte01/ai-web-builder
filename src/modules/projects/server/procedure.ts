import {  protectedProcedure, createTRPCRouter } from "@/trpc/init";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { $Enums } from "@prisma/client";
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
                    role: input.role as $Enums.MessageRole,
                    type: input.type as $Enums.MessageType,
                    projectID: createdProject.id,
                },
            });
            
            // Trigger the code agent task for web creation
            try {
                const handle = await tasks.trigger("code-agent", {
                    request: input.message,
                    messageId: createdMessage.id,
                    projectId: createdProject.id,
                    existingFiles: [] // New project has no existing files
                });
                
                console.log("Triggered code agent task for new project:", {
                    taskId: handle.id,
                    projectId: createdProject.id
                });
                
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
            // Verify project exists and belongs to the user, and get existing files
            const project = await prisma.project.findUnique({
                where: {
                    id: input.projectId,
                    userId: ctx.userId, // Ensure user can only add messages to their own projects
                },
                include: {
                    messages: {
                        include: { fragment: true },
                        orderBy: { createdAt: 'desc' },
                        take: 1 // Get latest message with fragment
                    }
                }
            });

            if (!project) {
                throw new Error("Project not found or access denied");
            }

            // Create the message
            const createdMessage = await prisma.message.create({
                data: {
                    content: input.message,
                    role: input.role as $Enums.MessageRole,
                    type: input.type as $Enums.MessageType,
                    projectID: input.projectId,
                },
            });
            
            // Extract existing files from latest fragment with better error handling
            const latestFragment = project.messages[0]?.fragment;
            let existingFiles: Array<{path: string, content: string}> = [];
            
            if (latestFragment?.files) {
                try {
                    // Handle different possible file structures
                    const filesData = latestFragment.files;
                    
                    if (Array.isArray(filesData)) {
                        // Direct array of files
                        existingFiles = filesData
                            .filter((f): f is {path: string, content: string} =>
                                f !== null &&
                                typeof f === 'object' &&
                                'path' in f &&
                                'content' in f &&
                                typeof f.path === 'string' &&
                                typeof f.content === 'string'
                            );
                    } else if (typeof filesData === 'object' && filesData !== null) {
                        // Check for nested structure
                        if ('files' in filesData && Array.isArray(filesData.files)) {
                            existingFiles = filesData.files
                                .filter((f): f is {path: string, content: string} =>
                                    f !== null &&
                                    typeof f === 'object' &&
                                    'path' in f &&
                                    'content' in f &&
                                    typeof f.path === 'string' &&
                                    typeof f.content === 'string'
                                );
                        } else if ('data' in filesData && Array.isArray(filesData.data)) {
                            existingFiles = filesData.data
                                .filter((f): f is {path: string, content: string} =>
                                    f !== null &&
                                    typeof f === 'object' &&
                                    'path' in f &&
                                    'content' in f &&
                                    typeof f.path === 'string' &&
                                    typeof f.content === 'string'
                                );
                        }
                    }
                } catch (error) {
                    console.error("Error extracting existing files:", error);
                    existingFiles = [];
                }
            }
            
            console.log("Found existing project files for addMessage:", {
                projectId: input.projectId,
                existingFilesCount: existingFiles.length,
                hasFragment: !!latestFragment,
                fragmentStructure: latestFragment?.files ? Object.keys(latestFragment.files) : 'none',
                isSmartUpdate: input.message.startsWith('[SMART_UPDATE]')
            });
            
            // Trigger the code agent task for web creation with project context
            try {
                const handle = await tasks.trigger("code-agent", {
                    request: input.message,
                    messageId: createdMessage.id,
                    projectId: input.projectId,
                    existingFiles: existingFiles
                });
                
                console.log("Triggered code agent task with context for addMessage:", {
                    taskId: handle.id,
                    projectId: input.projectId,
                    existingFilesCount: existingFiles.length
                });
                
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