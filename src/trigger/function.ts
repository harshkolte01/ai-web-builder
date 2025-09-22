import { logger, task, wait } from "@trigger.dev/sdk/v3";
import { Sandbox } from "@e2b/code-interpreter";
import { getSandbox, getSandboxUrl, closeSandbox, lastAssistantTextMessageContent } from "@/trigger/utils";
import { PROMPT } from "@/prompt";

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
  agents: any[],
  maxIteration: number,
  router: (summary: string) => boolean,
  sandbox: Sandbox,
  initialRequest: string
) => {
  let iteration = 0;
  let messages: any[] = [
    {
      role: 'user',
      content: `Please help with this NextJS development request: ${initialRequest}. The sandbox is available at: ${getSandboxUrl(sandbox, 3000)}

If you need to run any terminal commands, create/update files, or read existing files, let me know and I'll execute them using the appropriate tools.`
    }
  ];
  
  let lastResponse = '';
  let toolResults: any[] = [];
  let allFiles: string[] = [];
  let summary = '';

  while (iteration < maxIteration) {
    iteration++;
    logger.log(`Network iteration ${iteration}/${maxIteration}`, { name });

    try {
      // Log the request for debugging
      const requestBody = {
        model: 'claude-sonnet-4-20250514',
        max_tokens: 60000,
        system: PROMPT,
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
      
      // Handle tool calls if present
      let hasToolCalls = false;
      const currentToolResults: any[] = [];
      
      if (aiResult.content) {
        const toolResults: any[] = [];
        
        for (const content of aiResult.content) {
          if (content.type === 'tool_use') {
            hasToolCalls = true;
            
            if (content.name === 'terminal') {
              logger.log("Executing terminal tool", { command: content.input.command });
              
              const terminalResult = await terminalTool.handler(sandbox, content.input.command);
              currentToolResults.push({
                tool: 'terminal',
                command: content.input.command,
                result: terminalResult
              });

              // Add proper tool result format
              toolResults.push({
                type: 'tool_result',
                tool_use_id: content.id,
                content: JSON.stringify(terminalResult)
              });

            } else if (content.name === 'createOrUpdateFiles') {
              logger.log("Executing createOrUpdateFiles tool", { files: Object.keys(content.input.files) });
              
              const fileResult = await createOrUpdateFilesTool.handler(sandbox, content.input.files);
              currentToolResults.push({
                tool: 'createOrUpdateFiles',
                files: Object.keys(content.input.files),
                result: fileResult
              });

              // Track all files created/updated
              allFiles.push(...Object.keys(content.input.files));

              // Add proper tool result format
              toolResults.push({
                type: 'tool_result',
                tool_use_id: content.id,
                content: JSON.stringify(fileResult)
              });

            } else if (content.name === 'readFiles') {
              logger.log("Executing readFiles tool", { files: Object.keys(content.input.files) });
              
              const readResult = await readFilesTool.handler(sandbox, content.input.files);
              currentToolResults.push({
                tool: 'readFiles',
                files: Object.keys(content.input.files),
                result: readResult
              });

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
      
      // Create summary from last assistant message and task
      summary = `Task: ${initialRequest}\nLast Response: ${lastResponse}`;
      
      // Check if we should break the cycle using router
      if (!hasToolCalls && router(summary)) {
        logger.log("Network cycle completed by router decision", { iteration, summary: summary.substring(0, 200) });
        break;
      }
      
      // If no tool calls and we haven't broken, we're likely done
      if (!hasToolCalls) {
        logger.log("Network cycle completed - no more tool calls", { iteration });
        break;
      }
      
    } catch (error) {
      logger.error("Error in network iteration", { iteration, error });
      break;
    }
  }

  return {
    success: true,
    response: lastResponse,
    toolResults,
    files: [...new Set(allFiles)], // Remove duplicates
    summary,
    iterations: iteration
  };
};

export const codeAgentTask = task({
  id: "code-agent",
  description: "Expert Coding agent",
  maxDuration: 300,
  run: async (payload: { request: string }, { ctx }) => {
    logger.log("Starting code agent task with network lifecycle", { payload, ctx });

    let sandbox: Sandbox | null = null;

    try {
      // Create sandbox with metho-nextjs-test template
      logger.log("Creating sandbox with template ID: b4ril8mqx98ej3qisxh6");
      sandbox = await getSandbox("b4ril8mqx98ej3qisxh6");
      
      const sandboxId = sandbox.sandboxId;
      logger.log("Sandbox created successfully", { sandboxId });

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
        payload.request
      );

      await wait.for({ seconds: 2 });

      // Generate title from request (first 50 chars or until first sentence)
      const title = payload.request.length > 50
        ? payload.request.substring(0, 50).split('.')[0] + '...'
        : payload.request;

      return {
        success: networkResult.success,
        message: "Code agent task completed with network lifecycle",
        sandboxUrl: sandboxUrl,
        title: title,
        files: networkResult.files,
        summary: networkResult.summary,
        sandboxId: sandboxId,
        codeResponse: networkResult.response,
        toolResults: networkResult.toolResults,
        iterations: networkResult.iterations,
        originalRequest: payload.request,
        timestamp: new Date().toISOString(),
      };

    } catch (error) {
      logger.error("Error in code agent task", { error });
      
      return {
        success: false,
        message: "Failed to complete code agent task",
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
          sandbox = await getSandbox("b4ril8mqx98ej3qisxh6");
        }
      } else {
        // Create new sandbox
        sandbox = await getSandbox("b4ril8mqx98ej3qisxh6");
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
          sandbox = await getSandbox("b4ril8mqx98ej3qisxh6");
        }
      } else {
        // Create new sandbox
        sandbox = await getSandbox("b4ril8mqx98ej3qisxh6");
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
          sandbox = await getSandbox("b4ril8mqx98ej3qisxh6");
        }
      } else {
        // Create new sandbox
        sandbox = await getSandbox("b4ril8mqx98ej3qisxh6");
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
