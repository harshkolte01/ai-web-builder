import { logger, task, wait, metadata } from "@trigger.dev/sdk/v3";
import { Sandbox } from "@e2b/code-interpreter";
import { getSandbox, getSandboxUrl, lastAssistantTextMessageContent, saveFragmentToDatabase, scanProjectStructure } from "@/trigger/utils";
import { PROMPT } from "@/prompt";
import { prisma } from "@/lib/db";
import { createProjectStateManager, ProjectState, DiffPatch } from "@/lib/project-state-manager";
import { createDiffEngine, generateFileDiffs } from "@/lib/diff-engine";
import { terminalTool, createOrUpdateFilesTool, readFilesTool, listDirectoryTool } from "./function";

interface DiffAgentState extends ProjectState {
  patches: DiffPatch[];
  originalRequest: string;
  isUpdate: boolean;
}

interface MetadataStream {
  stream: <T>(key: string, value: AsyncIterable<T> | ReadableStream<T>, signal?: AbortSignal) => Promise<AsyncIterable<T>>;
}

// Enhanced diff-based network function
const diffNetwork = async (
  name: string,
  maxIteration: number,
  router: (summary: string) => boolean,
  sandbox: Sandbox,
  initialRequest: string,
  projectStateManager: any,
  metadata?: MetadataStream
) => {
  // Load current project state
  const currentState = await projectStateManager.loadState();
  const diffEngine = createDiffEngine({
    preserveTheme: true,
    preserveGlobalStyles: true,
    contextLines: 3
  });

  const agentState: DiffAgentState = {
    ...currentState,
    patches: [],
    originalRequest: initialRequest,
    isUpdate: true
  };

  let iteration = 0;
  const messages: Array<{
    role: string;
    content: string | unknown[];
  }> = [
    {
      role: 'user',
      content: diffEngine.generateDiffPrompt(
        initialRequest,
        currentState.files,
        projectStateManager.getThemePreservationRules()
      )
    }
  ];
  
  let lastResponse = '';
  const toolResults: Array<{
    tool: string;
    command?: string;
    files?: string[];
    result: {
      success?: boolean;
      [key: string]: unknown;
    };
  }> = [];
  const modifiedFiles: Array<{path: string, content: string}> = [];
  let summary = '';

  while (iteration < maxIteration) {
    iteration++;
    logger.log(`Diff network iteration ${iteration}/${maxIteration}`, {
      name,
      currentFilesCount: Object.keys(agentState.files).length,
      patchesCount: agentState.patches.length
    });

    // Stream agent log for iteration start
    if (metadata) {
      const agentLogStream = new ReadableStream({
        start(controller) {
          controller.enqueue(JSON.stringify({
            iteration,
            phase: 'diff_iteration_start',
            message: `Starting diff-based iteration ${iteration}/${maxIteration}`,
            timestamp: new Date().toISOString(),
            details: {
              currentFilesCount: Object.keys(agentState.files).length,
              patchesCount: agentState.patches.length,
              isUpdate: agentState.isUpdate
            }
          }));
          controller.close();
        }
      });
      await metadata.stream("agent-logs", agentLogStream);
    }

    try {
      // Enhanced system prompt for diff-based updates
      const systemPromptWithDiffContext = `${PROMPT}

🔄 DIFF-BASED UPDATE MODE:
This is a targeted update to an existing project. You have access to the complete current implementation.

CURRENT PROJECT STATE:
- Files: ${Object.keys(agentState.files).length} files
- Dependencies: ${Object.keys(agentState.dependencies).length} packages
- Last Updated: ${agentState.metadata.lastUpdated}
- Version: ${agentState.metadata.version}

${projectStateManager.getThemePreservationRules()}

CRITICAL INSTRUCTIONS FOR DIFF-BASED UPDATES:
1. ALWAYS use readFiles tool first to examine current file contents
2. Make MINIMAL targeted changes - do not regenerate entire files
3. PRESERVE all existing functionality and styling
4. Only modify files that directly relate to the user's request
5. Use createOrUpdateFiles tool to apply only the changed files
6. Maintain hot reload compatibility by making incremental changes

AVAILABLE PROJECT FILES:
${Object.keys(agentState.files).slice(0, 30).join('\n')}
${Object.keys(agentState.files).length > 30 ? '... and more files available' : ''}

Current Request: ${initialRequest}

Remember: This is an UPDATE, not a complete rebuild. Focus on minimal, targeted changes.
`;

      // Log the request for debugging
      const requestBody = {
        model: 'claude-sonnet-4-20250514',
        max_tokens: 60000,
        system: systemPromptWithDiffContext,
        messages: messages,
        tools: [
          {
            name: terminalTool.name,
            description: terminalTool.description,
            input_schema: terminalTool.parameters
          },
          {
            name: createOrUpdateFilesTool.name,
            description: createOrUpdateFilesTool.description,
            input_schema: createOrUpdateFilesTool.parameters
          },
          {
            name: readFilesTool.name,
            description: readFilesTool.description,
            input_schema: readFilesTool.parameters
          },
          {
            name: listDirectoryTool.name,
            description: listDirectoryTool.description,
            input_schema: listDirectoryTool.parameters
          }
        ]
      };
      
      // Stream AI request
      if (metadata) {
        const aiRequestStream = new ReadableStream({
          start(controller) {
            controller.enqueue(`Consulting AI for diff-based update (iteration ${iteration}/${maxIteration})...\n`);
            controller.close();
          }
        });
        await metadata.stream("ai-response", aiRequestStream);
      }

      logger.log("Making diff-based AI API request", {
        messageCount: messages.length,
        model: requestBody.model,
        maxTokens: requestBody.max_tokens,
        isUpdate: true
      });

      // Make AI API call
      const response = await fetch(`${process.env.AI_BASE_URL}/v1/messages`, {
        method: 'POST',
        headers: {
          'x-api-key': process.env.AI_API_KEY || '',
          'Content-Type': 'application/json',
          'anthropic-version': '2023-06-01'
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorText = await response.text();
        logger.error("AI API request failed", {
          status: response.status,
          statusText: response.statusText,
          errorBody: errorText.substring(0, 500)
        });
        throw new Error(`AI API request failed: ${response.status} ${response.statusText} - ${errorText}`);
      }

      const aiResult = await response.json();
      const assistantMessage = {
        role: 'assistant',
        content: aiResult.content || []
      };
      
      messages.push(assistantMessage);
      
      // Extract text content from assistant response
      lastResponse = lastAssistantTextMessageContent([assistantMessage]);
      
      // Stream the AI response if metadata is available
      if (metadata && lastResponse) {
        const responseStream = new ReadableStream({
          start(controller) {
            controller.enqueue(`AI Diff Response: ${lastResponse.substring(0, 100)}...\n`);
            controller.close();
          }
        });
        await metadata.stream("ai-response", responseStream);
      }
      
      // Handle tool calls if present
      let hasToolCalls = false;
      const currentToolResults: Array<{
        tool: string;
        command?: string;
        files?: string[];
        result: {
          success?: boolean;
          [key: string]: unknown;
        };
      }> = [];
      
      if (aiResult.content) {
        const toolResults: Array<{
          type: string;
          tool_use_id: string;
          content: string;
        }> = [];
        
        for (const content of aiResult.content) {
          if (content.type === 'tool_use') {
            hasToolCalls = true;

            if (content.name === 'terminal') {
              logger.log("Executing terminal tool for diff update", { command: content.input.command });

              const terminalResult = await terminalTool.handler(sandbox, content.input.command);
              currentToolResults.push({
                tool: 'terminal',
                command: content.input.command,
                result: terminalResult
              });

              toolResults.push({
                type: 'tool_result',
                tool_use_id: content.id,
                content: JSON.stringify(terminalResult)
              });

            } else if (content.name === 'createOrUpdateFiles') {
              logger.log("Executing createOrUpdateFiles for diff update", { files: Object.keys(content.input.files) });

              const fileResult = await createOrUpdateFilesTool.handler(sandbox, content.input.files);
              currentToolResults.push({
                tool: 'createOrUpdateFiles',
                files: Object.keys(content.input.files),
                result: fileResult
              });

              // Generate diff patches for the changes
              const oldFiles = agentState.files;
              const newFiles = { ...oldFiles, ...content.input.files };
              const patches = generateFileDiffs(oldFiles, newFiles);
              agentState.patches.push(...patches);

              // Update agent state with new/modified files
              Object.entries(content.input.files).forEach(([path, fileContent]) => {
                agentState.files[path] = fileContent as string;
                logger.log("Updated diff agent state with file", { path, contentLength: (fileContent as string).length });
              });

              // Track modified files
              const fileEntries = Object.entries(content.input.files).map(([path, fileContent]) => ({
                path,
                content: fileContent as string
              }));
              modifiedFiles.push(...fileEntries);

              // Update project state manager
              projectStateManager.updateFiles(content.input.files);

              toolResults.push({
                type: 'tool_result',
                tool_use_id: content.id,
                content: JSON.stringify(fileResult)
              });

            } else if (content.name === 'readFiles') {
              logger.log("Executing readFiles for diff context", { files: Object.keys(content.input.files) });

              const readResult = await readFilesTool.handler(sandbox, content.input.files);
              currentToolResults.push({
                tool: 'readFiles',
                files: Object.keys(content.input.files),
                result: readResult
              });

              // Update agent state with read file contents (for context)
              if (readResult.results) {
                readResult.results.forEach((result: {
                  success: boolean;
                  path: string;
                  content?: string;
                }) => {
                  if (result.success && result.content) {
                    // Don't overwrite if we already have newer content
                    if (!agentState.files[result.path]) {
                      agentState.files[result.path] = result.content;
                    }
                  }
                });
              }

              toolResults.push({
                type: 'tool_result',
                tool_use_id: content.id,
                content: JSON.stringify(readResult)
              });

            } else if (content.name === 'listDirectory') {
              logger.log("Executing listDirectory for diff context", {
                path: content.input.path,
                recursive: content.input.recursive
              });

              const listResult = await listDirectoryTool.handler(
                sandbox,
                content.input.path,
                content.input.recursive,
                content.input.includeHidden
              );
              
              currentToolResults.push({
                tool: 'listDirectory',
                result: listResult
              });

              toolResults.push({
                type: 'tool_result',
                tool_use_id: content.id,
                content: JSON.stringify(listResult)
              });
            }
          }
        }
        
        // Add all tool results as a single user message
        if (toolResults.length > 0) {
          messages.push({
            role: 'user',
            content: toolResults
          });
        }
      }
      
      toolResults.push(...currentToolResults);
      
      // Update agent state summary with current progress
      agentState.metadata.lastUpdated = new Date();
      agentState.metadata.version = `${agentState.metadata.version.split('.').slice(0, 2).join('.')}.${Date.now()}`;
      summary = `Diff Update: ${initialRequest}\nIteration: ${iteration}\nFiles Modified: ${modifiedFiles.length}\nPatches Applied: ${agentState.patches.length}`;
      
      logger.log("Updated diff agent state", {
        filesCount: Object.keys(agentState.files).length,
        patchesCount: agentState.patches.length,
        modifiedFilesCount: modifiedFiles.length,
        iteration
      });
      
      // Check if we should break the cycle using router
      if (!hasToolCalls && router(summary)) {
        logger.log("Diff network cycle completed by router decision", { iteration, summary: summary.substring(0, 200) });
        break;
      }
      
      // If no tool calls and we haven't broken, we're likely done
      if (!hasToolCalls) {
        logger.log("Diff network cycle completed - no more tool calls", { iteration });
        break;
      }
      
    } catch (error) {
      logger.error("Error in diff network iteration", { iteration, error });
      break;
    }
  }

  return {
    success: true,
    response: lastResponse,
    toolResults,
    files: modifiedFiles.reduce((unique: Array<{path: string, content: string}>, file) => {
      const existingIndex = unique.findIndex(f => f.path === file.path);
      if (existingIndex >= 0) {
        unique[existingIndex] = file;
      } else {
        unique.push(file);
      }
      return unique;
    }, []),
    summary,
    agentState,
    patches: agentState.patches,
    iterations: iteration
  };
};

export const diffAgentTask = task({
  id: "diff-agent",
  description: "Diff-based update agent for incremental changes",
  maxDuration: 600,
  run: async (payload: {
    request: string;
    messageId?: string;
    projectId: string;
  }, { ctx }) => {
    logger.log("Starting diff agent task", {
      payload,
      ctx
    });

    // Start streaming to indicate AI is working
    if (metadata) {
      const textStream = new ReadableStream({
        start(controller) {
          controller.enqueue("AI is analyzing your request for targeted updates...\n");
          controller.close();
        }
      });
      await metadata.stream("ai-response", textStream);
    }

    let sandbox: Sandbox | null = null;

    try {
      // Create project state manager
      const projectStateManager = createProjectStateManager(payload.projectId);
      
      // Load current project state
      const currentState = await projectStateManager.loadState();
      logger.log("Loaded project state", {
        filesCount: Object.keys(currentState.files).length,
        version: currentState.metadata.version,
        lastUpdated: currentState.metadata.lastUpdated
      });

      // Stream sandbox creation or connection
      if (metadata) {
        const sandboxStream = new ReadableStream({
          start(controller) {
            controller.enqueue(currentState.metadata.sandboxId 
              ? "Connecting to existing development environment...\n"
              : "Creating development environment...\n");
            controller.close();
          }
        });
        await metadata.stream("ai-response", sandboxStream);
      }

      // Try to connect to existing sandbox or create new one
      if (currentState.metadata.sandboxId) {
        try {
          sandbox = await Sandbox.connect(currentState.metadata.sandboxId);
          logger.log("Connected to existing sandbox", { sandboxId: currentState.metadata.sandboxId });
        } catch (error) {
          logger.log("Failed to connect to existing sandbox, creating new one", { error });
          sandbox = await getSandbox(process.env.SANDBOX_ID);
        }
      } else {
        sandbox = await getSandbox(process.env.SANDBOX_ID);
      }

      const sandboxId = sandbox.sandboxId;
      logger.log("Using sandbox for diff updates", { sandboxId });

      // Update sandbox ID in state
      currentState.metadata.sandboxId = sandboxId;

      // Get sandbox URL
      const sandboxUrl = getSandboxUrl(sandbox, 3000);
      logger.log("Sandbox URL for diff updates", { sandboxUrl });

      // Stream ready status
      if (metadata) {
        const readyStream = new ReadableStream({
          start(controller) {
            controller.enqueue("Environment ready! Applying targeted updates...\n");
            controller.close();
          }
        });
        await metadata.stream("ai-response", readyStream);
      }

      // Router function for diff-based updates
      const router = (summary: string): boolean => {
        const completionKeywords = [
          'update completed',
          'changes applied',
          'modifications done',
          'successfully updated',
          'diff applied',
          'targeted update complete'
        ];
        
        const summaryLower = summary.toLowerCase();
        return completionKeywords.some(keyword => summaryLower.includes(keyword));
      };

      // Use diff network function
      const networkResult = await diffNetwork(
        "diff-agent",
        20, // Fewer iterations for targeted updates
        router,
        sandbox,
        payload.request,
        projectStateManager,
        metadata
      );

      // Stream completion status
      if (metadata) {
        const completionStream = new ReadableStream({
          start(controller) {
            controller.enqueue("Finalizing updates and saving changes...\n");
            controller.close();
          }
        });
        await metadata.stream("ai-response", completionStream);
      }

      await wait.for({ seconds: 1 });

      // Generate title from request
      const title = payload.request.length > 50
        ? payload.request.substring(0, 50).split('.')[0] + '...'
        : payload.request;

      // Validation for diff updates
      const hasValidChanges = networkResult.files && networkResult.files.length > 0;
      const hasPatches = networkResult.patches && networkResult.patches.length > 0;
      const isError = !networkResult.success || (!hasValidChanges && !hasPatches);

      logger.log("Diff update validation", {
        networkSuccess: networkResult.success,
        hasValidChanges,
        hasPatches,
        isError,
        changedFilesCount: networkResult.files?.length || 0,
        patchesCount: networkResult.patches?.length || 0
      });

      // Save results to database
      if (payload.messageId && !isError) {
        try {
          const originalMessage = await prisma.message.findUnique({
            where: { id: payload.messageId },
          });

          if (originalMessage) {
            // Create assistant response message
            const assistantResponse = await prisma.message.create({
              data: {
                content: networkResult.response || "I've successfully applied your requested updates to the project.",
                role: "ASSISTANT",
                type: "RESULT",
                projectID: originalMessage.projectID,
              },
            });

            // Save project state with patches
            await projectStateManager.saveState(assistantResponse.id, networkResult.patches);

            // Update project metadata
            await prisma.project.update({
              where: { id: payload.projectId },
              data: {
                updatedAt: new Date()
              }
            });

            logger.log("Diff update saved successfully", {
              messageId: payload.messageId,
              assistantMessageId: assistantResponse.id,
              patchesCount: networkResult.patches?.length || 0
            });

            // Stream completion
            if (metadata) {
              const finalStream = new ReadableStream({
                start(controller) {
                  controller.enqueue("✅ Updates applied successfully! Your project has been updated.\n");
                  controller.close();
                }
              });
              await metadata.stream("ai-response", finalStream);
            }
          }
        } catch (dbError) {
          logger.error("Failed to save diff update to database", { error: dbError, messageId: payload.messageId });
        }
      }

      return {
        success: !isError,
        message: isError ? "Diff update completed with errors" : "Diff update completed successfully",
        sandboxUrl: sandboxUrl,
        title: title,
        files: isError ? [] : networkResult.files,
        patches: isError ? [] : networkResult.patches,
        summary: networkResult.summary,
        sandboxId: sandboxId,
        codeResponse: networkResult.response,
        toolResults: networkResult.toolResults,
        iterations: networkResult.iterations,
        originalRequest: payload.request,
        timestamp: new Date().toISOString(),
        isError: isError,
        isDiffUpdate: true,
        validationDetails: {
          networkSuccess: networkResult.success,
          hasValidChanges,
          hasPatches
        }
      };

    } catch (error) {
      logger.error("Error in diff agent task", { error });
      
      return {
        success: false,
        message: "Failed to apply diff updates",
        error: error instanceof Error ? error.message : "Unknown error",
        sandboxUrl: sandbox ? getSandboxUrl(sandbox, 3000) : '',
        title: payload.request.substring(0, 50) + '...',
        files: [],
        patches: [],
        summary: `Failed to apply diff update: ${payload.request}`,
        originalRequest: payload.request,
        timestamp: new Date().toISOString(),
        isDiffUpdate: true,
      };
    }
  },
});