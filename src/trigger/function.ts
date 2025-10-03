import { logger, task, wait, metadata } from "@trigger.dev/sdk/v3";
import { Sandbox } from "@e2b/code-interpreter";
import { getSandbox, getSandboxUrl, lastAssistantTextMessageContent, saveFragmentToDatabase } from "@/trigger/utils";
import { PROMPT } from "@/prompt";
import { prisma } from "@/lib/db";

interface AgentState {
  summary: string;
  files: {[path: string]: string};
}

interface MetadataStream {
  stream: <T>(key: string, value: AsyncIterable<T> | ReadableStream<T>, signal?: AbortSignal) => Promise<AsyncIterable<T>>;
}

// Terminal tool definition for the code agent
export const terminalTool = {
  name: "terminal",
  description: "Use the terminal to run commands",
  parameters: {
    type: "object",
    properties: {
      command: {
        type: "string",
        description: "The command to execute in the terminal"
      }
    },
    required: ["command"]
  },
  handler: async (sandbox: Sandbox, command: string) => {
    let bufferStdout = '';
    let bufferStderr = '';

    try {
      logger.log("Executing terminal command", { command });
      
      // Execute command in the sandbox
      const result = await sandbox.commands.run(command);
      
      // Get stdout and stderr from the result
      bufferStdout = result.stdout || '';
      bufferStderr = result.stderr || '';
      
      logger.log("Terminal command completed", { 
        command, 
        stdout: bufferStdout.substring(0, 500), // Log first 500 chars
        stderr: bufferStderr.substring(0, 500),
        exitCode: result.exitCode
      });
      
      return {
        success: result.exitCode === 0,
        stdout: bufferStdout,
        stderr: bufferStderr,
        exitCode: result.exitCode,
        command
      };
      
    } catch (error) {
      console.error(`Command failed\nstdout: ${bufferStdout}\nstderr: ${bufferStderr}`);
      
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
        stdout: bufferStdout,
        stderr: bufferStderr,
        command
      };
    }
  }
};

// Create or Update Files tool definition for the code agent
export const createOrUpdateFilesTool = {
  name: "createOrUpdateFiles",
  description: "Create or update files in sandbox",
  parameters: {
    type: "object",
    properties: {
      files: {
        type: "object",
        description: "Object where keys are file paths and values are file contents",
        additionalProperties: {
          type: "string"
        }
      }
    },
    required: ["files"]
  },
  handler: async (sandbox: Sandbox, files: Record<string, string>) => {
    const results: Array<{
      path: string;
      success: boolean;
      error?: string;
    }> = [];

    try {
      logger.log("Creating/updating files", { fileCount: Object.keys(files).length });
      
      // Process each file
      for (const [filePath, content] of Object.entries(files)) {
        try {
          // Write file to sandbox
          await sandbox.files.write(filePath, content);
          
          results.push({
            path: filePath,
            success: true
          });
          
          logger.log("File created/updated successfully", { filePath });
          
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "Unknown error";
          results.push({
            path: filePath,
            success: false,
            error: errorMessage
          });
          
          console.error(`Failed to create/update file: ${filePath}\nError: ${errorMessage}`);
        }
      }
      
      const successCount = results.filter(r => r.success).length;
      const failureCount = results.filter(r => !r.success).length;
      
      logger.log("File operations completed", { 
        total: results.length,
        successful: successCount,
        failed: failureCount
      });
      
      return {
        success: failureCount === 0,
        results,
        summary: {
          total: results.length,
          successful: successCount,
          failed: failureCount
        }
      };
      
    } catch (error) {
      console.error(`File operations failed: ${error instanceof Error ? error.message : "Unknown error"}`);
      
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
        results
      };
    }
  }
};

// Read Files tool definition for the code agent
export const readFilesTool = {
  name: "readFiles",
  description: "Read files from sandbox",
  parameters: {
    type: "object",
    properties: {
      files: {
        type: "object",
        description: "Object where keys are file paths and values are boolean (true to read the file)",
        additionalProperties: {
          type: "boolean"
        }
      }
    },
    required: ["files"]
  },
  handler: async (sandbox: Sandbox, files: Record<string, boolean>) => {
    const results: Array<{
      path: string;
      success: boolean;
      content?: string;
      error?: string;
    }> = [];

    try {
      logger.log("Reading files", { fileCount: Object.keys(files).length });
      
      // Process each file
      for (const [filePath, shouldRead] of Object.entries(files)) {
        if (!shouldRead) {
          results.push({
            path: filePath,
            success: false,
            error: "File reading skipped (value was false)"
          });
          continue;
        }

        try {
          // Read file from sandbox
          const content = await sandbox.files.read(filePath);
          
          results.push({
            path: filePath,
            success: true,
            content: content
          });
          
          logger.log("File read successfully", { filePath, contentLength: content.length });
          
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : "Unknown error";
          results.push({
            path: filePath,
            success: false,
            error: errorMessage
          });
          
          console.error(`Failed to read file: ${filePath}\nError: ${errorMessage}`);
        }
      }
      
      const successCount = results.filter(r => r.success).length;
      const failureCount = results.filter(r => !r.success).length;
      
      logger.log("File read operations completed", {
        total: results.length,
        successful: successCount,
        failed: failureCount
      });
      
      return {
        success: failureCount === 0,
        results,
        summary: {
          total: results.length,
          successful: successCount,
          failed: failureCount
        }
      };
      
    } catch (error) {
      console.error(`File read operations failed: ${error instanceof Error ? error.message : "Unknown error"}`);
      
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
        results
      };
    }
  }
};

// Network function for managing agent lifecycle with max iterations
const network = async (
  name: string,
  agents: unknown[],
  maxIteration: number,
  router: (summary: string) => boolean,
  sandbox: Sandbox,
  initialRequest: string,
  initialState?: AgentState,
  metadata?: MetadataStream
) => {
  const agentState: AgentState = initialState || {
    summary: `Task: ${initialRequest}`,
    files: {}
  };
  let iteration = 0;
  const messages: Array<{
    role: string;
    content: string | unknown[];
  }> = [
    {
      role: 'user',
      content: `Please help with this NextJS development request: ${initialRequest}. The sandbox is available at: ${getSandboxUrl(sandbox, 3000)}

If you need to run any terminal commands, create/update files, or read existing files, let me know and I'll execute them using the appropriate tools.`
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
  const allFiles: Array<{path: string, content: string}> = [];
  let summary = '';

  while (iteration < maxIteration) {
    iteration++;
    logger.log(`Network iteration ${iteration}/${maxIteration}`, {
      name,
      agentStateFiles: Object.keys(agentState.files).length,
      agentStateSummary: agentState.summary.substring(0, 100) + '...'
    });

    // Stream agent log for iteration start
    if (metadata) {
      const agentLogStream = new ReadableStream({
        start(controller) {
          controller.enqueue(JSON.stringify({
            iteration,
            phase: 'iteration_start',
            message: `Starting iteration ${iteration}/${maxIteration}`,
            timestamp: new Date().toISOString(),
            details: {
              agentStateFiles: Object.keys(agentState.files).length,
              agentStateSummary: agentState.summary.substring(0, 100) + '...'
            }
          }));
          controller.close();
        }
      });
      await metadata.stream("agent-logs", agentLogStream);
    }

    try {
      // Update system prompt with current agent state context
      const systemPromptWithState = `${PROMPT}

Current Agent State:
- Summary: ${agentState.summary}
- Files in state: ${Object.keys(agentState.files).length > 0 ? Object.keys(agentState.files).join(', ') : 'None'}
- Current file contents tracked: ${Object.keys(agentState.files).length} files`;

      // Log the request for debugging
      const requestBody = {
        model: 'claude-sonnet-4-20250514',
        max_tokens: 60000,
        system: systemPromptWithState,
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
          }
        ]
      };
      
      // Stream AI request
      if (metadata) {
        console.log(`Streaming AI request for iteration ${iteration}/${maxIteration}`);
        const aiRequestStream = new ReadableStream({
          start(controller) {
            controller.enqueue(`Consulting AI assistant (iteration ${iteration}/${maxIteration})...\n`);
            controller.close();
          }
        });
        await metadata.stream("ai-response", aiRequestStream);

        // Stream agent log for AI request
        const agentLogStream = new ReadableStream({
          start(controller) {
            controller.enqueue(JSON.stringify({
              iteration,
              phase: 'ai_request',
              message: `Making AI API request with ${messages.length} messages`,
              timestamp: new Date().toISOString(),
              details: {
                messageCount: messages.length,
                model: requestBody.model,
                maxTokens: requestBody.max_tokens,
                toolsAvailable: requestBody.tools.length
              }
            }));
            controller.close();
          }
        });
        await metadata.stream("agent-logs", agentLogStream);
      }

      logger.log("Making AI API request", {
        messageCount: messages.length,
        model: requestBody.model,
        maxTokens: requestBody.max_tokens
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
        console.log("Streaming AI response:", lastResponse.substring(0, 100) + "...");
        const responseStream = new ReadableStream({
          start(controller) {
            controller.enqueue(`AI Response: ${lastResponse.substring(0, 100)}...\n`);
            controller.close();
          }
        });
        await metadata.stream("ai-response", responseStream);

        // Stream agent log for AI response
        const agentLogStream = new ReadableStream({
          start(controller) {
            controller.enqueue(JSON.stringify({
              iteration,
              phase: 'ai_response_received',
              message: `Received AI response (${lastResponse.length} characters)`,
              timestamp: new Date().toISOString(),
              details: {
                responseLength: lastResponse.length,
                hasToolCalls: aiResult.content?.some((c: { type: string }) => c.type === 'tool_use') || false
              }
            }));
            controller.close();
          }
        });
        await metadata.stream("agent-logs", agentLogStream);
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
              logger.log("Executing terminal tool", { command: content.input.command });

              // Stream tool execution start
              if (metadata) {
                const toolData = {
                  id: content.id,
                  type: 'terminal',
                  status: 'running',
                  command: content.input.command,
                  timestamp: new Date().toISOString()
                };
                console.log("Streaming tool execution start:", toolData);
                const toolStartStream = new ReadableStream({
                  start(controller) {
                    controller.enqueue(JSON.stringify(toolData));
                    controller.close();
                  }
                });
                await metadata.stream("tool-execution", toolStartStream);
              }

              const terminalResult = await terminalTool.handler(sandbox, content.input.command);
              currentToolResults.push({
                tool: 'terminal',
                command: content.input.command,
                result: terminalResult
              });

              // Stream tool execution result
              if (metadata) {
                const resultData = {
                  id: content.id,
                  type: 'terminal',
                  status: terminalResult.success ? 'completed' : 'failed',
                  command: content.input.command,
                  result: {
                    success: terminalResult.success,
                    exitCode: terminalResult.exitCode,
                    stdout: terminalResult.stdout?.substring(0, 200),
                    stderr: terminalResult.stderr?.substring(0, 200)
                  },
                  timestamp: new Date().toISOString()
                };
                console.log("Streaming tool execution result:", resultData);
                const toolResultStream = new ReadableStream({
                  start(controller) {
                    controller.enqueue(JSON.stringify(resultData));
                    controller.close();
                  }
                });
                await metadata.stream("tool-execution", toolResultStream);
              }

              // Add proper tool result format
              toolResults.push({
                type: 'tool_result',
                tool_use_id: content.id,
                content: JSON.stringify(terminalResult)
              });

            } else if (content.name === 'createOrUpdateFiles') {
              logger.log("Executing createOrUpdateFiles tool", { files: Object.keys(content.input.files) });

              // Stream tool execution start
              if (metadata) {
                const toolData = {
                  id: content.id,
                  type: 'createOrUpdateFiles',
                  status: 'running',
                  files: Object.keys(content.input.files),
                  timestamp: new Date().toISOString()
                };
                console.log("Streaming createOrUpdateFiles start:", toolData);
                const toolStartStream = new ReadableStream({
                  start(controller) {
                    controller.enqueue(JSON.stringify(toolData));
                    controller.close();
                  }
                });
                await metadata.stream("tool-execution", toolStartStream);
              }

              const fileResult = await createOrUpdateFilesTool.handler(sandbox, content.input.files);
              currentToolResults.push({
                tool: 'createOrUpdateFiles',
                files: Object.keys(content.input.files),
                result: fileResult
              });

              // Update agent state with new/modified files
              Object.entries(content.input.files).forEach(([path, fileContent]) => {
                agentState.files[path] = fileContent as string;
                logger.log("Updated agent state with file", { path, contentLength: (fileContent as string).length });
              });

              // Track all files created/updated
              const fileEntries = Object.entries(content.input.files).map(([path, fileContent]) => ({
                    path,
                    content: fileContent as string
                  }));
                  allFiles.push(...fileEntries);

              // Stream tool execution result
              if (metadata) {
                const toolResultStream = new ReadableStream({
                  start(controller) {
                    controller.enqueue(JSON.stringify({
                      id: content.id,
                      type: 'createOrUpdateFiles',
                      status: fileResult.success ? 'completed' : 'failed',
                      files: Object.keys(content.input.files),
                      result: {
                        success: fileResult.success,
                        totalFiles: fileResult.summary?.total || 0,
                        successfulFiles: fileResult.summary?.successful || 0,
                        failedFiles: fileResult.summary?.failed || 0
                      },
                      timestamp: new Date().toISOString()
                    }));
                    controller.close();
                  }
                });
                await metadata.stream("tool-execution", toolResultStream);
              }

              // Add proper tool result format
              toolResults.push({
                type: 'tool_result',
                tool_use_id: content.id,
                content: JSON.stringify(fileResult)
              });

            } else if (content.name === 'readFiles') {
              logger.log("Executing readFiles tool", { files: Object.keys(content.input.files) });

              // Stream tool execution start
              if (metadata) {
                const toolData = {
                  id: content.id,
                  type: 'readFiles',
                  status: 'running',
                  files: Object.keys(content.input.files),
                  timestamp: new Date().toISOString()
                };
                console.log("Streaming readFiles start:", toolData);
                const toolStartStream = new ReadableStream({
                  start(controller) {
                    controller.enqueue(JSON.stringify(toolData));
                    controller.close();
                  }
                });
                await metadata.stream("tool-execution", toolStartStream);
              }

              const readResult = await readFilesTool.handler(sandbox, content.input.files);
              currentToolResults.push({
                tool: 'readFiles',
                files: Object.keys(content.input.files),
                result: readResult
              });

              // Update agent state with read file contents
              if (readResult.results) {
                readResult.results.forEach((result: {
                  success: boolean;
                  path: string;
                  content?: string;
                }) => {
                  if (result.success && result.content) {
                    agentState.files[result.path] = result.content;
                    logger.log("Updated agent state with read file", { path: result.path, contentLength: result.content.length });
                  }
                });
              }

              // Stream tool execution result
              if (metadata) {
                const toolResultStream = new ReadableStream({
                  start(controller) {
                    controller.enqueue(JSON.stringify({
                      id: content.id,
                      type: 'readFiles',
                      status: readResult.success ? 'completed' : 'failed',
                      files: Object.keys(content.input.files),
                      result: {
                        success: readResult.success,
                        totalFiles: readResult.summary?.total || 0,
                        successfulFiles: readResult.summary?.successful || 0,
                        failedFiles: readResult.summary?.failed || 0
                      },
                      timestamp: new Date().toISOString()
                    }));
                    controller.close();
                  }
                });
                await metadata.stream("tool-execution", toolResultStream);
              }

              // Add proper tool result format
              toolResults.push({
                type: 'tool_result',
                tool_use_id: content.id,
                content: JSON.stringify(readResult)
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
      agentState.summary = `Task: ${initialRequest}\nIteration: ${iteration}\nLast Response: ${lastResponse}\nFiles Tracked: ${Object.keys(agentState.files).length}`;
      summary = agentState.summary;
      
      logger.log("Updated agent state", {
        filesCount: Object.keys(agentState.files).length,
        summaryLength: agentState.summary.length,
        iteration
      });

      // Stream agent log for state update
      if (metadata) {
        const agentLogStream = new ReadableStream({
          start(controller) {
            controller.enqueue(JSON.stringify({
              iteration,
              phase: 'state_update',
              message: `Updated agent state - tracking ${Object.keys(agentState.files).length} files`,
              timestamp: new Date().toISOString(),
              details: {
                filesCount: Object.keys(agentState.files).length,
                summaryLength: agentState.summary.length,
                toolResultsCount: currentToolResults.length
              }
            }));
            controller.close();
          }
        });
        await metadata.stream("agent-logs", agentLogStream);
      }
      
      // Check if we should break the cycle using router
      if (!hasToolCalls && router(summary)) {
        logger.log("Network cycle completed by router decision", { iteration, summary: summary.substring(0, 200) });
        
        // Stream agent log for completion
        if (metadata) {
          const agentLogStream = new ReadableStream({
            start(controller) {
              controller.enqueue(JSON.stringify({
                iteration,
                phase: 'completion',
                message: `Network cycle completed by router decision`,
                timestamp: new Date().toISOString(),
                details: {
                  reason: 'router_decision',
                  summary: summary.substring(0, 200)
                }
              }));
              controller.close();
            }
          });
          await metadata.stream("agent-logs", agentLogStream);
        }
        break;
      }
      
      // If no tool calls and we haven't broken, we're likely done
      if (!hasToolCalls) {
        logger.log("Network cycle completed - no more tool calls", { iteration });
        
        // Stream agent log for completion
        if (metadata) {
          const agentLogStream = new ReadableStream({
            start(controller) {
              controller.enqueue(JSON.stringify({
                iteration,
                phase: 'completion',
                message: `Network cycle completed - no more tool calls`,
                timestamp: new Date().toISOString(),
                details: {
                  reason: 'no_tool_calls',
                  finalIteration: iteration
                }
              }));
              controller.close();
            }
          });
          await metadata.stream("agent-logs", agentLogStream);
        }
        break;
      }
      
    } catch (error) {
      logger.error("Error in network iteration", { iteration, error });
      break;
    }
  }

  // Final agent state update
  agentState.summary = `Task: ${initialRequest}\nCompleted in ${iteration} iterations\nFinal Response: ${lastResponse}\nFiles Created/Modified: ${Object.keys(agentState.files).length}`;
  
  logger.log("Final agent state", {
    filesInState: Object.keys(agentState.files).length,
    finalSummaryLength: agentState.summary.length,
    totalIterations: iteration
  });

  return {
    success: true,
    response: lastResponse,
    toolResults,
    files: allFiles.reduce((unique: Array<{path: string, content: string}>, file) => {
      // Check if file with same path already exists
      const existingIndex = unique.findIndex(f => f.path === file.path);
      if (existingIndex >= 0) {
        // Update existing file with latest content
        unique[existingIndex] = file;
      } else {
        // Add new file
        unique.push(file);
      }
      return unique;
    }, []), // Remove duplicates and keep latest content
    summary: agentState.summary,
    agentState, // Include final agent state
    iterations: iteration
  };
};

export const codeAgentTask = task({
  id: "code-agent",
  description: "Expert Coding agent",
  maxDuration: 600,
  run: async (payload: { request: string; messageId?: string }, { ctx }) => {
    logger.log("Starting code agent task with network lifecycle", { payload, ctx });

    // Start streaming to indicate AI is working
    if (metadata) {
      console.log("Starting initial streaming");
      const textStream = new ReadableStream({
        start(controller) {
          controller.enqueue("AI is analyzing your request...\n");
          controller.close();
        }
      });
      await metadata.stream("ai-response", textStream);
    }

    let sandbox: Sandbox | null = null;

    try {
      // Stream sandbox creation
      if (metadata) {
        console.log("Streaming sandbox creation");
        const sandboxStream = new ReadableStream({
          start(controller) {
            controller.enqueue("Creating development environment...\n");
            controller.close();
          }
        });
        await metadata.stream("ai-response", sandboxStream);
      }

      // Create sandbox with metho-nextjs-test template
      logger.log("Creating sandbox: ");
      sandbox = await getSandbox(process.env.SANDBOX_ID);

      const sandboxId = sandbox.sandboxId;
      logger.log("Sandbox created successfully", { sandboxId });

      // Stream sandbox ready
      if (metadata) {
        const sandboxReadyStream = new ReadableStream({
          start(controller) {
            controller.enqueue("Development environment ready! Starting AI analysis...\n");
            controller.close();
          }
        });
        await metadata.stream("ai-response", sandboxReadyStream);
      }

      // Get sandbox URL
      const sandboxUrl = getSandboxUrl(sandbox, 3000);
      logger.log("Sandbox URL generated", { sandboxUrl });

      // Router function to determine if we should break the cycle
      const router = (summary: string): boolean => {
        // Break if summary indicates completion or contains specific completion keywords
        const completionKeywords = [
          'completed successfully',
          'task is complete',
          'finished',
          'done',
          'ready',
          'working correctly',
          'successfully implemented'
        ];
        
        const summaryLower = summary.toLowerCase();
        return completionKeywords.some(keyword => summaryLower.includes(keyword));
      };

      // Use network function to manage the agent lifecycle
      const networkResult = await network(
        "code-agent",
        [], // agents array (not used in current implementation)
        50, // maxIteration
        router,
        sandbox,
        payload.request,
        undefined, // initialState - could be passed from payload in future
        metadata // pass metadata for streaming
      );

      // Stream completion status
      if (metadata) {
        console.log("Streaming completion status");
        const completionStream = new ReadableStream({
          start(controller) {
            controller.enqueue("Processing final results and saving to database...\n");
            controller.close();
          }
        });
        await metadata.stream("ai-response", completionStream);
      }

      await wait.for({ seconds: 2 });

      // Generate title from request (first 50 chars or until first sentence)
      const title = payload.request.length > 50
        ? payload.request.substring(0, 50).split('.')[0] + '...'
        : payload.request;

      // Comprehensive validation check for result quality
      const hasValidFiles = networkResult.files &&
                           Object.keys(networkResult.files).length > 0 &&
                           networkResult.files.some(file => file.content && file.content.trim().length > 0);
      
      const hasToolFailures = networkResult.toolResults &&
                             networkResult.toolResults.some(tool => !tool.result?.success);
      
      const isError = !networkResult.success ||
                     !hasValidFiles ||
                     hasToolFailures ||
                     !networkResult.response ||
                     networkResult.response.trim().length === 0;

      logger.log("Result validation", {
        networkSuccess: networkResult.success,
        hasValidFiles,
        hasToolFailures,
        hasResponse: !!networkResult.response,
        isError,
        fileCount: networkResult.files?.length || 0
      });

      // Handle error cases - create error message in database
      if (payload.messageId && isError) {
        try {
          // First, get the original message to find the project ID
          const originalMessage = await prisma.message.findUnique({
            where: { id: payload.messageId },
            select: { projectID: true }
          });

          if (originalMessage) {
            const errorMessage = await prisma.message.create({
              data: {
                content: "There is some problem. Please enter the prompt again",
                role: "ASSISTANT",
                type: "ERROR",
                projectID: originalMessage.projectID,
              },
            });
            logger.log("Error message saved to database", { messageId: payload.messageId, errorMessageId: errorMessage.id });
          } else {
            logger.error("Original message not found, cannot create error message", { messageId: payload.messageId });
          }
        } catch (dbError) {
          logger.error("Failed to save error message to database", { error: dbError, messageId: payload.messageId });
        }
      }

      // Save fragment to database only if result is valid and messageId is provided
      if (payload.messageId && !isError) {
        try {
          // First, get the original message to find the project
          const originalMessage = await prisma.message.findUnique({
            where: { id: payload.messageId },
          });

          if (originalMessage) {
            // Create assistant response message
            const assistantResponse = await prisma.message.create({
              data: {
                content: networkResult.response || networkResult.summary || "I've completed your request and generated the website components.",
                role: "ASSISTANT",
                type: "RESULT",
                projectID: originalMessage.projectID,
              },
            });
            logger.log("Assistant response saved to database", { 
              messageId: payload.messageId, 
              assistantMessageId: assistantResponse.id 
            });

            // Stream fragment saving
            if (metadata) {
              const fragmentStream = new ReadableStream({
                start(controller) {
                  controller.enqueue("Saving generated files and creating preview...\n");
                  controller.close();
                }
              });
              await metadata.stream("ai-response", fragmentStream);
            }

            // Save fragment to the ASSISTANT message, not the user message
            await saveFragmentToDatabase({
              messageId: assistantResponse.id, // Link fragment to assistant message
              sandboxUrl: sandboxUrl,
              title: title,
              files: networkResult.files,
              agentState: networkResult.agentState // Include agent state in database save
            });
            logger.log("Fragment saved to database successfully", {
              messageId: payload.messageId,
              assistantMessageId: assistantResponse.id,
              agentStateIncluded: !!networkResult.agentState,
              filesInAgentState: networkResult.agentState ? Object.keys(networkResult.agentState.files).length : 0
            });

            // Stream completion
            if (metadata) {
              const finalStream = new ReadableStream({
                start(controller) {
                  controller.enqueue("✅ Task completed successfully! Your website is ready.\n");
                  controller.close();
                }
              });
              await metadata.stream("ai-response", finalStream);
            }
          }
        } catch (dbError) {
          logger.error("Failed to save fragment to database", { error: dbError, messageId: payload.messageId });
          // Don't fail the entire task if database save fails
        }
      }

      return {
        success: !isError,
        message: isError ? "Code agent task completed with errors" : "Code agent task completed successfully",
        sandboxUrl: sandboxUrl,
        title: title,
        files: isError ? [] : networkResult.files,
        summary: networkResult.summary,
        sandboxId: sandboxId,
        codeResponse: networkResult.response,
        toolResults: networkResult.toolResults,
        iterations: networkResult.iterations,
        originalRequest: payload.request,
        timestamp: new Date().toISOString(),
        isError: isError,
        validationDetails: {
          networkSuccess: networkResult.success,
          hasValidFiles,
          hasToolFailures,
          hasResponse: !!networkResult.response
        }
      };

    } catch (error) {
      logger.error("Error in code agent task", { error });
      
      // Handle critical errors by creating error message in database
      if (payload.messageId) {
        try {
          const originalMessage = await prisma.message.findUnique({
            where: { id: payload.messageId },
            select: { projectID: true }
          });

          if (originalMessage) {
            await prisma.message.create({
              data: {
                content: "There is some problem. Please enter the prompt again",
                role: "ASSISTANT",
                type: "ERROR",
                projectID: originalMessage.projectID,
              },
            });
            logger.log("Critical error message saved to database", { messageId: payload.messageId });
          }
        } catch (dbError) {
          logger.error("Failed to save critical error message to database", { error: dbError, messageId: payload.messageId });
        }
      }
      
      return {
        success: false,
        message: "There is some problem. Please enter the prompt again",
        error: error instanceof Error ? error.message : "Unknown error",
        sandboxUrl: sandbox ? getSandboxUrl(sandbox, 3000) : '',
        title: payload.request.substring(0, 50) + '...',
        files: [],
        summary: `Failed to complete task: ${payload.request}`,
        originalRequest: payload.request,
        timestamp: new Date().toISOString(),
      };
    } finally {
      // Sandbox cleanup removed - keeping sandbox alive for user access
      logger.log("Task completed, sandbox remains active for user access");
    }
  },
});

// Standalone terminal task for executing commands in sandbox
export const terminalTask = task({
  id: "terminal-command",
  maxDuration: 60,
  run: async (payload: { command: string; sandboxId?: string }, { ctx }) => {
    logger.log("Starting terminal command task", { payload, ctx });

    let sandbox: Sandbox | null = null;

    try {
      // Get existing sandbox or create new one
      if (payload.sandboxId) {
        // Try to connect to existing sandbox
        try {
          sandbox = await Sandbox.connect(payload.sandboxId);
          logger.log("Connected to existing sandbox", { sandboxId: payload.sandboxId });
        } catch (error) {
          logger.log("Failed to connect, creating new sandbox", { error });
          sandbox = await getSandbox(process.env.SANDBOX_ID);
        }
      } else {
        // Create new sandbox
        sandbox = await getSandbox(process.env.SANDBOX_ID);
      }

      if (!sandbox) {
        throw new Error("Failed to create or connect to sandbox");
      }

      const sandboxId = sandbox.sandboxId;
      logger.log("Using sandbox", { sandboxId });

      // Execute the terminal command
      const result = await terminalTool.handler(sandbox, payload.command);

      logger.log("Terminal command execution completed", { 
        command: payload.command,
        success: result.success,
        exitCode: result.exitCode
      });

      return {
        success: result.success,
        message: result.success ? "Terminal command executed successfully" : "Terminal command failed",
        sandboxId: sandboxId,
        command: payload.command,
        stdout: result.stdout,
        stderr: result.stderr,
        exitCode: result.exitCode,
        error: result.error,
        timestamp: new Date().toISOString(),
      };

    } catch (error) {
      logger.error("Error in terminal command task", { error });
      
      return {
        success: false,
        message: "Failed to execute terminal command",
        error: error instanceof Error ? error.message : "Unknown error",
        command: payload.command,
        timestamp: new Date().toISOString(),
      };
    }
    // Note: Sandbox is kept alive for potential reuse
  },
});

// Standalone createOrUpdateFiles task for file operations in sandbox
export const createOrUpdateFilesTask = task({
  id: "create-update-files",
  maxDuration: 60,
  run: async (payload: { files: Record<string, string>; sandboxId?: string }, { ctx }) => {
    logger.log("Starting create/update files task", { payload, ctx });

    let sandbox: Sandbox | null = null;

    try {
      // Get existing sandbox or create new one
      if (payload.sandboxId) {
        // Try to connect to existing sandbox
        try {
          sandbox = await Sandbox.connect(payload.sandboxId);
          logger.log("Connected to existing sandbox", { sandboxId: payload.sandboxId });
        } catch (error) {
          logger.log("Failed to connect, creating new sandbox", { error });
          sandbox = await getSandbox(process.env.SANDBOX_ID);
        }
      } else {
        // Create new sandbox
        sandbox = await getSandbox(process.env.SANDBOX_ID);
      }

      if (!sandbox) {
        throw new Error("Failed to create or connect to sandbox");
      }

      const sandboxId = sandbox.sandboxId;
      logger.log("Using sandbox", { sandboxId });

      // Execute the file operations
      const result = await createOrUpdateFilesTool.handler(sandbox, payload.files);

      logger.log("File operations completed", { 
        fileCount: Object.keys(payload.files).length,
        success: result.success,
        successful: result.summary?.successful,
        failed: result.summary?.failed
      });

      return {
        success: result.success,
        message: result.success ? "Files created/updated successfully" : "Some file operations failed",
        sandboxId: sandboxId,
        files: Object.keys(payload.files),
        results: result.results,
        summary: result.summary,
        error: result.error,
        timestamp: new Date().toISOString(),
      };

    } catch (error) {
      logger.error("Error in create/update files task", { error });
      
      return {
        success: false,
        message: "Failed to create/update files",
        error: error instanceof Error ? error.message : "Unknown error",
        files: Object.keys(payload.files),
        timestamp: new Date().toISOString(),
      };
    }
    // Note: Sandbox is kept alive for potential reuse
  },
});

// Standalone readFiles task for reading files from sandbox
export const readFilesTask = task({
  id: "read-files",
  maxDuration: 60,
  run: async (payload: { files: Record<string, boolean>; sandboxId?: string }, { ctx }) => {
    logger.log("Starting read files task", { payload, ctx });

    let sandbox: Sandbox | null = null;

    try {
      // Get existing sandbox or create new one
      if (payload.sandboxId) {
        // Try to connect to existing sandbox
        try {
          sandbox = await Sandbox.connect(payload.sandboxId);
          logger.log("Connected to existing sandbox", { sandboxId: payload.sandboxId });
        } catch (error) {
          logger.log("Failed to connect, creating new sandbox", { error });
          sandbox = await getSandbox(process.env.SANDBOX_ID);
        }
      } else {
        // Create new sandbox
        sandbox = await getSandbox(process.env.SANDBOX_ID);
      }

      if (!sandbox) {
        throw new Error("Failed to create or connect to sandbox");
      }

      const sandboxId = sandbox.sandboxId;
      logger.log("Using sandbox", { sandboxId });

      // Execute the file read operations
      const result = await readFilesTool.handler(sandbox, payload.files);

      logger.log("File read operations completed", {
        fileCount: Object.keys(payload.files).length,
        success: result.success,
        successful: result.summary?.successful,
        failed: result.summary?.failed
      });

      return {
        success: result.success,
        message: result.success ? "Files read successfully" : "Some file read operations failed",
        sandboxId: sandboxId,
        files: Object.keys(payload.files),
        results: result.results,
        summary: result.summary,
        error: result.error,
        timestamp: new Date().toISOString(),
      };

    } catch (error) {
      logger.error("Error in read files task", { error });
      
      return {
        success: false,
        message: "Failed to read files",
        error: error instanceof Error ? error.message : "Unknown error",
        files: Object.keys(payload.files),
        timestamp: new Date().toISOString(),
      };
    }
    // Note: Sandbox is kept alive for potential reuse
  },
});